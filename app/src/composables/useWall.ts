import { computed, onUnmounted, ref } from 'vue';
import { suivre } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { messageErreur } from '../services/auth';

const HORS_LIGNE = 'Tu es hors ligne. Vérifie ta connexion puis réessaie.';

export function useWall() {
  const posts = ref<Entree[]>([]), comments = ref<Entree[]>([]), hearts = ref<Entree[]>([]);
  const loaded = ref(false), loadError = ref('');
  let stops: Array<() => void> = [];

  function stop() { stops.forEach(unsubscribe => unsubscribe()); stops = []; }

  function fail(e: Error) {
    loadError.value = navigator.onLine ? messageErreur(e) : HORS_LIGNE;
  }

  function start() {
    stop();
    loadError.value = navigator.onLine ? '' : HORS_LIGNE;
    stops = [
      suivre('posts', rows => { posts.value = rows; loaded.value = true; loadError.value = ''; }, fail),
      suivre('comments', rows => { comments.value = rows; }, fail),
      suivre('reactions', rows => { hearts.value = rows; }, fail),
    ];
  }

  function retry() {
    loaded.value = false;
    start();
  }

  const horsLigne = () => { loadError.value = HORS_LIGNE; };
  const enLigne = () => { retry(); };

  start();
  window.addEventListener('offline', horsLigne);
  window.addEventListener('online', enLigne);
  onUnmounted(() => {
    stop();
    window.removeEventListener('offline', horsLigne);
    window.removeEventListener('online', enLigne);
  });

  const feed = computed(() => posts.value.filter(p => !p.supprime).reverse());
  return { feed, comments, hearts, loaded, loadError, retry };
}
