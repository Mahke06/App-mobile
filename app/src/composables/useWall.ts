import { computed,onUnmounted,ref } from 'vue';
import { suivre,type Entree } from '../services/moodwall';
import { messageErreur } from '../services/auth';

export function useAction() {
  const busy = ref(false), error = ref('');
  async function run(action: () => Promise<unknown>) {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    try { await action(); }
    catch (e) { error.value = messageErreur(e); }
    finally { busy.value = false; }
  }
  return { busy,error,run };
}
export function useWall() {
  const posts = ref<Entree[]>([]), comments = ref<Entree[]>([]), hearts = ref<Entree[]>([]);
  const loaded = ref(false), loadError = ref('');
  function fail(e: Error) { loadError.value = messageErreur(e); }
  const stops = [
    suivre('posts', rows => { posts.value = rows; loaded.value = true; }, fail),
    suivre('comments', rows => { comments.value = rows; }, fail),
    suivre('reactions', rows => { hearts.value = rows; }, fail),
  ];
  onUnmounted(() => stops.forEach(stop => stop()));
  const feed = computed(() => posts.value.filter(p => !p.supprime).reverse());
  return { feed,comments,hearts,loaded,loadError };
}
