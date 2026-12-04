import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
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

test('avatar du profil et copie sur les publications et commentaires', async () => {
  const db = await post();
  const avatar = 'data:image/jpeg;base64,/9j/2Q==';
  await assertSucceeds(updateDoc(doc(db, 'users/alice'), { avatar, updated_at: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db, 'posts/p1'), { avatar, auteur: 'Alice' }));
  await assertSucceeds(setDoc(doc(db, 'comments/avatar'), {
    user_id: 'alice', auteur: 'Alice', avatar, post_id: 'p1', content: 'Bonjour', ...dates(),
  }));
  await assertFails(updateDoc(doc(db, 'users/alice'), { avatar: 'https://example.org/avatar.jpg', updated_at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'users/alice'), { avatar: 'data:image/jpeg;base64,' + 'A'.repeat(30000), updated_at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'posts/p1'), { avatar: 'data:image/jpeg;base64,AAAA' }));
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'users/alice'), { avatar, updated_at: serverTimestamp() }));
  await assertFails(getDoc(doc(bob, 'users/alice')));
});

test('mentions de commentaires limitées et protégées', async () => {
  const db = await post();
  const ref = doc(db, 'comments/mention');
  const mention = { user_id: 'alice', name: 'Alice' };
  await assertSucceeds(setDoc(ref, { user_id: 'alice', post_id: 'p1', content: 'Bonjour @Alice', mentions: [mention], ...dates() }));
  await assertFails(updateDoc(ref, { mentions: [{ user_id: 'absent', name: 'Absent' }], updated_at: serverTimestamp() }));
  await assertFails(updateDoc(ref, { mentions: Array(6).fill(mention), updated_at: serverTimestamp() }));
  await assertSucceeds(updateDoc(ref, { content: 'Bonjour', mentions: [], updated_at: serverTimestamp() }));
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'comments/mention'), { mentions: [mention], updated_at: serverTimestamp() }));
});


test('bio publique enregistrée avec le profil sans exposer l’e-mail', async () => {
  const db = await profile();
  const bio = 'Une petite bio';
  const batch = writeBatch(db);
  batch.update(doc(db, 'users/alice'), { bio, updated_at: serverTimestamp() });
  batch.set(doc(db, 'publicProfiles/alice'), { username: 'Alice', bio, updated_at: serverTimestamp() });
  await assertSucceeds(batch.commit());
  const bob = environment.authenticatedContext('bob').firestore();
  await assertSucceeds(getDoc(doc(bob, 'publicProfiles/alice')));
  await assertFails(getDoc(doc(bob, 'users/alice')));
  await assertFails(updateDoc(doc(bob, 'publicProfiles/alice'), { bio: 'Autre', updated_at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'users/alice'), { bio: 'a'.repeat(161), updated_at: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'publicProfiles/alice'), { email: 'alice@example.com', updated_at: serverTimestamp() }));
  const remove = writeBatch(db);
  remove.update(doc(db, 'users/alice'), { bio: '', updated_at: serverTimestamp() });
  remove.set(doc(db, 'publicProfiles/alice'), { username: 'Alice', bio: '', updated_at: serverTimestamp() });
  await assertSucceeds(remove.commit());
});

test('identification de personnes dans une publication', async () => {
  const db = await post();
  const ref = doc(db, 'posts/p1');
  const person = { user_id: 'alice', name: 'Alice' };
  await assertSucceeds(updateDoc(ref, { taggedPeople: [person], updated_at: serverTimestamp() }));
  await assertFails(updateDoc(ref, { taggedPeople: Array(6).fill(person), updated_at: serverTimestamp() }));
  await assertFails(updateDoc(ref, { taggedPeople: [{ user_id: 'absent', name: 'Absent' }], updated_at: serverTimestamp() }));
  await assertFails(updateDoc(ref, { taggedPeople: ['alice'], updated_at: serverTimestamp() }));
  const bob = environment.authenticatedContext('bob').firestore();
  await assertFails(updateDoc(doc(bob, 'posts/p1'), { taggedPeople: [], updated_at: serverTimestamp() }));
  await assertSucceeds(updateDoc(ref, { taggedPeople: [], updated_at: serverTimestamp() }));
});
