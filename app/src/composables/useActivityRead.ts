import { ref, watch } from 'vue';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { utilisateurConnecte } from '../services/auth';

type ReadState = { activityReadAt: number; readActivities: string[]; hiddenActivities: string[] };
const state = ref<ReadState>({ activityReadAt: 0, readActivities: [], hiddenActivities: [] });
const ready = ref(false);
let currentKey = '';
let generation = 0;
let saving = Promise.resolve();

function parse(value: string | null): ReadState {
  try {
    const stored = JSON.parse(value || '{}');
    return {
      activityReadAt: Number.isFinite(stored?.activityReadAt) ? stored.activityReadAt : 0,
      hiddenActivities: Array.isArray(stored?.hiddenActivities)
        ? stored.hiddenActivities.filter((id: unknown) => typeof id === 'string') : [],
      readActivities: Array.isArray(stored?.readActivities)
        ? stored.readActivities.filter((id: unknown) => typeof id === 'string') : [],
    };
  } catch { return { activityReadAt: 0, readActivities: [], hiddenActivities: [] }; }
}

watch(() => utilisateurConnecte.value?.uid, async uid => {
  const session = ++generation;
  ready.value = false;
  currentKey = '';
  state.value = { activityReadAt: 0, readActivities: [], hiddenActivities: [] };
  if (!uid) return;
  const key = 'moodwall:activity:' + uid;
  let legacy: ReadState = { activityReadAt: 0, readActivities: [], hiddenActivities: [] };
  let stored = legacy;
  try {
    legacy = parse(localStorage.getItem('moodwall:account:' + uid));
    stored = parse(localStorage.getItem(key));
  } catch { /* La mémoire reste disponible si le navigateur bloque le stockage. */ }
  if (Capacitor.isNativePlatform()) {
    try {
      // Attendre aussi une éventuelle écriture lancée avant la déconnexion.
      await saving;
      const native = parse((await Preferences.get({ key })).value);
      stored = {
        activityReadAt: Math.max(stored.activityReadAt, native.activityReadAt),
        readActivities: [...new Set([...stored.readActivities, ...native.readActivities])],
        hiddenActivities: [...new Set([...stored.hiddenActivities, ...native.hiddenActivities])],
      };
    } catch { /* Repli sur la copie du stockage Web. */ }
  }
  if (session !== generation) return;
  state.value = {
    activityReadAt: Math.max(legacy.activityReadAt, stored.activityReadAt),
    readActivities: [...new Set([...legacy.readActivities, ...stored.readActivities])],
    hiddenActivities: [...new Set([...legacy.hiddenActivities, ...stored.hiddenActivities])],
  };
  currentKey = key;
  ready.value = true;
  persist();
}, { immediate: true, flush: 'sync' });

function persist() {
  if (!currentKey || !ready.value) return;
  const key = currentKey, value = JSON.stringify(state.value);
  try { localStorage.setItem(key, value); } catch { /* Copie native conservée. */ }
  if (Capacitor.isNativePlatform()) {
    saving = saving.then(() => Preferences.set({ key, value })).catch(() => {
      // La copie Web permet de réessayer la sauvegarde à la prochaine connexion.
    });
  }
}

export function useActivityRead() {
  return {
    readStateReady: ready,
    isActivityHidden: (id: string) => state.value.hiddenActivities.includes(id),
    hideActivity(id: string) {
      if (!ready.value || state.value.hiddenActivities.includes(id)) return;
      state.value.hiddenActivities.push(id);
      persist();
    },
    isActivityUnread: (id: string, time: number) => ready.value
      && time > state.value.activityReadAt && !state.value.readActivities.includes(id),
    markActivityRead(id: string) {
      if (!ready.value || state.value.readActivities.includes(id)) return;
      state.value.readActivities.push(id);
      persist();
    },
    markAllActivityRead(time: number) {
      if (!ready.value) return;
      state.value.activityReadAt = Math.max(state.value.activityReadAt, time);
      state.value.readActivities = [];
      persist();
    },
  };
}
