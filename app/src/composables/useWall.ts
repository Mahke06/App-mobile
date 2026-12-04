import { computed, onUnmounted, ref, watch } from 'vue';
import { suivre } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { messageErreur, utilisateurConnecte } from '../services/auth';
import { collection, getDocsFromServer, orderBy, query } from 'firebase/firestore';
import { db } from '../services/firebase';

const HORS_LIGNE = 'Tu es hors ligne. Vérifie ta connexion puis réessaie.';

// État partagé entre les pages : les onglets restent montés, donc un seul jeu
// d'écouteurs Firestore doit vivre tant qu'au moins une page consomme le fil.
const posts = ref<Entree[]>([]), comments = ref<Entree[]>([]), hearts = ref<Entree[]>([]);
const loaded = ref(false), loadError = ref('');
const refreshing = ref(false);
let pendingRefresh: Promise<void> | undefined;
let stops: Array<() => void> = [];
let consommateurs = 0;
let generation = 0;

function arreter() {
  generation++;
  pendingRefresh = undefined;
  refreshing.value = false;
  stops.forEach(unsubscribe => unsubscribe());
  stops = [];
}

function fail(e: Error) {
  loadError.value = navigator.onLine ? messageErreur(e) : HORS_LIGNE;
}

function demarrer(forcer = false) {
  if (stops.length && !forcer) return;
  arreter();
  loadError.value = navigator.onLine ? '' : HORS_LIGNE;
  const currentGeneration = generation;
  const received = new Set<string>();
  const receive = (name: string, callback: (rows: Entree[]) => void) => (rows: Entree[]) => {
    if (currentGeneration !== generation) return;
    callback(rows);
    received.add(name);
    if (received.size === 3) loaded.value = true;
  };
  const onError = (error: Error) => { if (currentGeneration === generation) fail(error); };
  stops = [
    suivre('posts', receive('posts', rows => { posts.value = rows; }), onError, 'desc'),
    suivre('comments', receive('comments', rows => { comments.value = rows; }), onError),
    suivre('reactions', receive('reactions', rows => { hearts.value = rows; }), onError),
  ];
}

function retry() {
  loaded.value = false;
  demarrer(true);
}

// Une actualisation attend la réponse serveur ; les abonnements restent actifs.
function refresh(): Promise<void> {
  if (pendingRefresh) return pendingRefresh;
  const currentGeneration = generation;
  refreshing.value = true;
  pendingRefresh = fetchLatest().finally(() => {
    if (currentGeneration === generation) {
      refreshing.value = false;
      pendingRefresh = undefined;
    }
  });
  return pendingRefresh;
}

async function fetchLatest() {
  const currentGeneration = generation;
  if (!navigator.onLine) { loadError.value = HORS_LIGNE; return; }
  try {
    const results = await Promise.all([
      getDocsFromServer(query(collection(db, 'posts'), orderBy('created_at', 'desc'))),
      getDocsFromServer(query(collection(db, 'comments'), orderBy('created_at', 'asc'))),
      getDocsFromServer(query(collection(db, 'reactions'), orderBy('created_at', 'asc'))),
    ]);
    if (currentGeneration !== generation) return;
    const rows = results.map(result => result.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Entree));
    [posts.value, comments.value, hearts.value] = rows;
    loaded.value = true;
    loadError.value = '';
  } catch (error) {
    if (currentGeneration === generation) fail(error as Error);
  }
}

// Évite de conserver le fil de la session précédente après un changement de compte.
watch(() => utilisateurConnecte.value?.uid, uid => {
  generation++;
  arreter();
  posts.value = []; comments.value = []; hearts.value = [];
  loaded.value = false; loadError.value = '';
  if (uid && consommateurs) demarrer();
}, { flush: 'sync' });

function horsLigne() { loadError.value = HORS_LIGNE; }
function enLigne() { demarrer(true); }

const feed = computed(() => posts.value.filter(p => !p.supprime));

// Index calculés une seule fois par mise à jour des sources, au lieu de
// filtrer tout le tableau pour chaque carte à chaque rendu.
const reactionsParPost = computed(() => {
  const index = new Map<string, Entree[]>();
  for (const reaction of hearts.value) {
    if (!reaction.post_id) continue;
    const liste = index.get(reaction.post_id);
    if (liste) liste.push(reaction); else index.set(reaction.post_id, [reaction]);
  }
  return index;
});

const commentairesParPost = computed(() => {
  const index = new Map<string, Entree[]>();
  for (const commentaire of comments.value) {
    if (!commentaire.post_id) continue;
    const liste = index.get(commentaire.post_id);
    if (liste) liste.push(commentaire); else index.set(commentaire.post_id, [commentaire]);
  }
  return index;
});

const VIDE: Entree[] = [];

export function useWall() {
  consommateurs++;
  demarrer();
  if (consommateurs === 1) {
    window.addEventListener('offline', horsLigne);
    window.addEventListener('online', enLigne);
  }

  onUnmounted(() => {
    consommateurs--;
    if (consommateurs > 0) return;
    arreter();
    window.removeEventListener('offline', horsLigne);
    window.removeEventListener('online', enLigne);
  });

  return {
    members: computed(() => [...new Map([...posts.value, ...comments.value]
      .filter(entry => entry.auteur).map(entry => [entry.user_id, { user_id: entry.user_id, name: entry.auteur! }])).values()]),
    feed,
    loaded,
    loadError,
    retry,
    refresh, refreshing,
    reactionsDuPost: (postId: string) => reactionsParPost.value.get(postId) ?? VIDE,
    commentairesDuPost: (postId: string) => commentairesParPost.value.get(postId) ?? VIDE,
    nbCommentaires: (postId: string) => commentairesParPost.value.get(postId)?.length ?? 0,
  };
}
