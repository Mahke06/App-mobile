import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
let environment;
before(async () => {
  environment = await initializeTestEnvironment({
    projectId: 'demo-moodwall',
    firestore: { rules: readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8') },
  });
});
beforeEach(async () => { await environment.clearFirestore(); });
after(async () => { await environment?.cleanup(); });
const userDb = () => environment.authenticatedContext('alice', { email: 'alice@example.com' }).firestore();
const dates = () => ({ created_at: serverTimestamp(), updated_at: serverTimestamp() });
async function profile(db = userDb()) {
  await setDoc(doc(db, 'users/alice'), { username: 'Alice', email: 'alice@example.com', ...dates() });
  return db;
}
async function post() {
  const db = await profile();
  await setDoc(doc(db, 'posts/p1'), { user_id: 'alice', title: 'Titre', content: 'Contenu', ...dates() });
  return db;
}
test('un profil ne peut être créé et lu que par son propriétaire', async () => {
  const db = await profile();
  await assertSucceeds(getDoc(doc(db, 'users/alice')));
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(getDoc(doc(bob, 'users/alice')));
  await assertFails(setDoc(doc(bob, 'users/alice'), { username: 'Bob', email: 'bob@example.com', ...dates() }));
});
test('un e-mail falsifié ou un hash de mot de passe sont refusés', async () => {
  const db = userDb();
  await assertFails(setDoc(doc(db, 'users/alice'), { username: 'Alice', email: 'autre@example.com', ...dates() }));
  await assertFails(setDoc(doc(db, 'users/alice'), { username: 'Alice', email: 'alice@example.com', password_hash: 'secret', ...dates() }));
});
test('les publications exigent un auteur authentifié et un contenu valide', async () => {
  const db = await post();
  await assertFails(updateDoc(doc(db, 'posts/p1'), { user_id: 'bob', updated_at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'posts/p1'), { title: '', updated_at: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db, 'posts/p1'), { title: 'Autre titre', updated_at: serverTimestamp() }));
  await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(), 'posts/p1')));
});
test('les références absentes et les dates arbitraires sont refusées', async () => {
  const db = await profile();
  await assertFails(setDoc(doc(db, 'comments/c1'), { user_id: 'alice', post_id: 'absent', content: 'Bonjour', ...dates() }));
  await assertFails(setDoc(doc(db, 'reactions/p1_alice'), { user_id: 'alice', post_id: 'absent', created_at: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'posts/p1'), { user_id: 'alice', title: 'Titre', content: 'Contenu', created_at: new Date(0), updated_at: new Date(0) }));
});
test('commentaires et réactions acceptent les références valides', async () => {
  const db = await post();
  await assertSucceeds(setDoc(doc(db, 'comments/c1'), { user_id: 'alice', post_id: 'p1', content: 'Bonjour', ...dates() }));
  await assertSucceeds(setDoc(doc(db, 'reactions/p1_alice'), { user_id: 'alice', post_id: 'p1', created_at: serverTimestamp() }));
});
test('seul l’auteur retire son post et aucun nouveau commentaire ne peut y être ajouté', async () => {
  const db = await post();
  const bob = environment.authenticatedContext('bob').firestore();
  const retrait = { supprime: true, title: 'Supprimé', content: 'Supprimé', updated_at: serverTimestamp() };
  await assertFails(updateDoc(doc(bob, 'posts/p1'), retrait));
  await assertSucceeds(updateDoc(doc(db, 'posts/p1'), retrait));
  await assertFails(setDoc(doc(db, 'comments/c2'), { user_id: 'alice', post_id: 'p1', content: 'Test', ...dates() }));
});
test('chaque membre a un seul emplacement pour son cœur', async () => {
  const db = await post();
  const coeur = { user_id: 'alice', post_id: 'p1', created_at: serverTimestamp() };
  await assertSucceeds(setDoc(doc(db, 'reactions/p1_alice'), coeur));
  await assertFails(setDoc(doc(db, 'reactions/doublon'), coeur));
});
test('le renommage propage l’auteur aux publications et commentaires existants', async () => {
  const db = await post();
  await setDoc(doc(db, 'comments/c1'), { user_id: 'alice', post_id: 'p1', content: 'Bonjour', auteur: 'Alice', ...dates() });

  // Un pseudo différent du profil courant est refusé.
  await assertFails(updateDoc(doc(db, 'posts/p1'), { auteur: 'Ancien' }));

  // Après mise à jour du profil, la cascade est autorisée sur les deux collections.
  await assertSucceeds(updateDoc(doc(db, 'users/alice'), { username: 'Alicia', updated_at: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db, 'posts/p1'), { auteur: 'Alicia' }));
  await assertSucceeds(updateDoc(doc(db, 'comments/c1'), { auteur: 'Alicia' }));

  // Un tiers ne peut pas renommer l’auteur.
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'posts/p1'), { auteur: 'Bob' }));
});

test('humeur et hashtags facultatifs, validés et modifiables par l’auteur', async () => {
  const db = await profile();
  const ref = doc(db, 'posts/labels');
  await assertSucceeds(setDoc(ref, { user_id: 'alice', title: 'Balade', content: 'Mon récit',
    mood: 'Calme', hashtags: ['été', 'balade'], ...dates() }));
  const update = fields => updateDoc(ref, { ...fields, updated_at: serverTimestamp() });
  await assertSucceeds(update({ mood: 'Joie', hashtags: [] }));
  await assertFails(update({ mood: 'Inconnu' }));
  for (const hashtags of [['espace interdit'], ['a', 'a'], ['a','b','c','d','e','f'], [42]]) {
    await assertFails(update({ hashtags }));
  }
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'posts/labels'), { mood: 'Stress', updated_at: serverTimestamp() }));
});
