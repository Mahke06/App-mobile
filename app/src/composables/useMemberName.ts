import { computed, ref, watch } from 'vue';
import { utilisateurConnecte } from '../services/auth';

// Les onglets Ionic restent montés : partager le nom évite un ancien pseudo
// dans les en-têtes après un retour depuis les paramètres.
const currentName = ref('');
watch(() => utilisateurConnecte.value?.uid, () => { currentName.value = ''; }, { flush: 'sync' });

export function useMemberName() {
  return { name: computed({
    get: () => currentName.value || utilisateurConnecte.value?.displayName || '',
    set: (value: string) => { currentName.value = value; },
  }) };
}
