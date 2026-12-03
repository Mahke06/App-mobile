import { computed, onUnmounted, ref } from 'vue';
import { suivre } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { messageErreur } from '../services/auth';

const HORS_LIGNE = 'Tu es hors ligne. Vérifie ta connexion puis réessaie.';

// État partagé entre les pages : les onglets restent montés, donc un seul jeu
// d'écouteurs Firestore doit vivre tant qu'au moins une page consomme le fil.
const posts = ref<Entree[]>([]), comments = ref<Entree[]>([]), hearts = ref<Entree[]>([]);
const loaded = ref(false), loadError = ref('');
let stops: Array<() => void> = [];
let consommateurs = 0;

function arreter() {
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
  stops = [
    // Le fil est déjà trié côté serveur : plus de `.reverse()` côté client.
    suivre('posts', rows => { posts.value = rows; loaded.value = true; loadError.value = ''; }, fail, 'desc'),
    suivre('comments', rows => { comments.value = rows; }, fail),
    suivre('reactions', rows => { hearts.value = rows; }, fail),
  ];
}

function retry() {
  loaded.value = false;
  demarrer(true);
}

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
    feed,
    loaded,
    loadError,
    retry,
    reactionsDuPost: (postId: string) => reactionsParPost.value.get(postId) ?? VIDE,
    commentairesDuPost: (postId: string) => commentairesParPost.value.get(postId) ?? VIDE,
    nbCommentaires: (postId: string) => commentairesParPost.value.get(postId)?.length ?? 0,
  };
}
