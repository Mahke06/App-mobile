import { readonly, shallowRef } from 'vue';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged,
  signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut,
  updateProfile, sendPasswordResetEmail, type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, configurationManquante } from './firebase';

const utilisateur = shallowRef<User | null>(null);
onAuthStateChanged(auth, user => { utilisateur.value = user; });
export const utilisateurConnecte = readonly(utilisateur);
export const sessionPrete = auth.authStateReady();

function verifierConfiguration() {
  if (configurationManquante) throw new Error('Configuration Firebase manquante dans app/.env.local.');
}

export async function assurerProfil(user: Pick<User, 'uid' | 'displayName' | 'email'>, username?: string) {
  const reference = doc(db, 'users', user.uid);
  if (!(await getDoc(reference)).exists()) {
    await setDoc(reference, {
      username: (username || user.displayName || user.email?.split('@')[0] || 'Utilisateur').slice(0, 50),
      email: user.email || '', created_at: serverTimestamp(), updated_at: serverTimestamp(),
    });
  }
}

export async function connexion(email: string, password: string) {
  verifierConfiguration();
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function reinitialiserMotDePasse(email: string) {
  verifierConfiguration();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function inscription(username: string, email: string, password: string) {
  verifierConfiguration();
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(result.user, { displayName: username.trim() });
  return result.user;
}

export async function connexionGoogle() {
  verifierConfiguration();
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();
    const token = result.credential?.idToken;
    if (!token) throw new Error('Google n’a pas retourné de jeton de connexion.');
    return (await signInWithCredential(auth, GoogleAuthProvider.credential(token, result.credential?.accessToken))).user;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return (await signInWithPopup(auth, provider)).user;
}

export async function deconnexion() {
  if (Capacitor.isNativePlatform()) await FirebaseAuthentication.signOut();
  await signOut(auth);
}

export function messageErreur(error: unknown): string {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    'auth/configuration-not-found': 'Firebase Authentication n’est pas configuré. Ouvre Authentication dans le projet s5-appli et active le mode de connexion.',
    'auth/invalid-credential': 'Adresse e-mail ou mot de passe incorrect.',
    'auth/email-already-in-use': 'Un compte utilise déjà cette adresse e-mail. Connecte-toi.',
    'auth/invalid-email': 'Adresse e-mail invalide.',
    'auth/weak-password': 'Le mot de passe ne respecte pas la politique Firebase.',
    'auth/operation-not-allowed': 'Active ce mode de connexion dans Firebase Authentication.',
    'auth/unauthorized-domain': 'Ce domaine doit être autorisé dans Firebase Authentication.',
    'auth/popup-closed-by-user': 'La fenêtre Google a été fermée.',
    'auth/cancelled-popup-request': 'La connexion Google a été interrompue.',
    'auth/popup-blocked': 'Autorise les fenêtres de connexion Google dans ton navigateur.',
    'auth/network-request-failed': 'Connexion impossible. Vérifie ta connexion Internet.',
    'auth/too-many-requests': 'Trop de tentatives. Réessaie plus tard.',
    'permission-denied': 'Accès Firestore refusé. Vérifie que les règles Moodwall sont déployées.',
    'unavailable': 'Firestore est indisponible. Réessaie avec une connexion Internet.',
  };
  if (code) return messages[code] || `Erreur Firebase (${code}).`;
  return error instanceof Error ? error.message : 'Une erreur est survenue. Réessaie.';
}
