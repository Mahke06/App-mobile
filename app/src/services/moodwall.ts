// Équivalent Firestore des écritures et de la vue définies dans db.sql.
// Le schéma est contrôlé par firestore/firestore.rules, pas par CREATE TABLE.
import { addDoc, collection, doc, getDoc, getDocs, getCountFromServer,
  query, serverTimestamp, where, deleteDoc, updateDoc, setDoc, onSnapshot, orderBy,
  deleteField, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { assurerProfil } from './auth';
import { activeMentions, type Mention } from '../utils/mentions';
import type { Entree } from '../types/moodwall';

async function uid() {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error('Connexion requise.');
  await assurerProfil(auth.currentUser);
  return auth.currentUser.uid;
}

export async function creerPost(title: string, content: string, cover = '', labels?: Pick<Entree, 'mood' | 'hashtags' | 'taggedPeople'>) {
  const userId = await uid();
  const avatar = (await getDoc(doc(db, 'users', userId))).data()?.avatar;
  return addDoc(collection(db, 'posts'), {
    user_id: userId, ...(avatar ? { avatar } : {}), auteur: await monNom(), title, content, ...labels, ...(cover ? { cover } : {}),
    created_at: serverTimestamp(), updated_at: serverTimestamp(),
  });
}

export async function creerCommentaire(postId: string, content: string, mentions: Mention[] = []) {
  const userId = await uid();
  const avatar = (await getDoc(doc(db, 'users', userId))).data()?.avatar;
  return addDoc(collection(db, 'comments'), {
    user_id: userId, ...(avatar ? { avatar } : {}), auteur: await monNom(), post_id: postId, content, ...(mentions.length ? { mentions: activeMentions(content, mentions) } : {}),
    created_at: serverTimestamp(), updated_at: serverTimestamp(),
  });
}

export async function creerReaction(postId: string) {
  const userId = await uid();
  return setDoc(doc(db, 'reactions', postId + '_' + userId), {
    user_id: userId, post_id: postId, created_at: serverTimestamp(),
  });
}

export async function reactionsDuPost(postId: string) {
  const post = await getDoc(doc(db, 'posts', postId));
  if (!post.exists()) throw new Error('Publication introuvable.');
  const count = await getCountFromServer(query(collection(db, 'reactions'), where('post_id', '==', postId)));
  return { post_id: post.id, post_title: post.data().title as string, reaction_count: count.data().count };
}

// Équivalent de la vue reaction_by_post, y compris les publications sans réaction.
export async function reactionByPost() {
  const posts = await getDocs(collection(db, 'posts'));
  return Promise.all(posts.docs.map(post => reactionsDuPost(post.id)));
}

export async function monNom(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Connexion requise.');
  const profil = await getDoc(doc(db, 'users', user.uid));
  return profil.data()?.username || user.displayName || 'Membre';
}

export function suivre(
  nom: 'posts' | 'comments' | 'reactions',
  recevoir: (docs: Entree[]) => void,
  erreur: (e: Error) => void,
  sens: 'asc' | 'desc' = 'asc',
) {
  return onSnapshot(query(collection(db, nom), orderBy('created_at', sens)), resultat => {
    recevoir(resultat.docs.map(d => ({ ...d.data(), id: d.id }) as Entree));
  }, erreur);
}

export function modifierPost(id: string, title: string, content: string, cover?: string, labels?: Pick<Entree, 'mood' | 'hashtags' | 'taggedPeople'>) {
  return updateDoc(doc(db, 'posts', id), { title, content, ...(labels && { mood: labels.mood || deleteField(), hashtags: labels.hashtags?.length ? labels.hashtags : deleteField(), taggedPeople: labels.taggedPeople?.length ? labels.taggedPeople : deleteField() }), ...(cover === undefined ? {} : { cover: cover || deleteField() }), updated_at: serverTimestamp() });
}

export function retirerPost(id: string) {
  return updateDoc(doc(db, 'posts', id), { supprime: true, taggedPeople: deleteField(), mood: deleteField(), hashtags: deleteField(), cover: deleteField(), title: 'Supprimé', content: 'Supprimé', updated_at: serverTimestamp() });
}

export function modifierCommentaire(id: string, content: string, mentions?: Mention[]) {
  return updateDoc(doc(db, 'comments', id), { content, ...(mentions === undefined ? {} : { mentions: activeMentions(content, mentions) }), updated_at: serverTimestamp() });
}

export function retirer(nom: 'comments' | 'reactions', id: string) {
  return deleteDoc(doc(db, nom, id));
}

// Firestore plafonne un lot à 500 écritures.
const LOT = 400;

// `auteur` est recopié sur chaque publication et commentaire : on doit donc le
// propager quand le pseudo change. On ne touche pas `updated_at` pour ne pas
// afficher « Modifié » sur des contenus dont le texte n'a pas changé.
async function propagerAuteur(nom: 'posts' | 'comments', id: string, username: string, avatar?: string) {
  const docs = await getDocs(query(collection(db, nom), where('user_id', '==', id)));
  const references = docs.docs.map(d => d.ref);

  const batchSize = avatar === undefined ? LOT : 100;
  for (let debut = 0; debut < references.length; debut += batchSize) {
    const lot = writeBatch(db);
    references.slice(debut, debut + batchSize).forEach(ref => lot.update(ref, { auteur: username, ...(avatar === undefined ? {} : { avatar: avatar || deleteField() }) }));
    await lot.commit();
  }

  return references.length;
}

export async function lirePost(id: string): Promise<Entree | null> {
  const snap = await getDoc(doc(db, 'posts', id));
  return snap.exists() ? { ...snap.data(), id } as Entree : null;
}

export async function enregistrerProfil(id: string, username: string, avatar: string, bio: string) {
  if (auth.currentUser?.uid !== id) throw new Error('Connexion requise.');
  const userRef = doc(db, 'users', id);
  const previous = (await getDoc(userRef)).data();
  const profile = { username, bio, ...(avatar ? { avatar } : {}), updated_at: serverTimestamp() };
  const batch = writeBatch(db);
  batch.update(userRef, { ...profile, avatar: avatar || deleteField() });
  batch.set(doc(db, 'publicProfiles', id), profile);
  await batch.commit();

  if (previous?.username !== username || (previous?.avatar || '') !== avatar) {
    await Promise.all([
      propagerAuteur('posts', id, username, avatar),
      propagerAuteur('comments', id, username, avatar),
    ]);
  }
}
