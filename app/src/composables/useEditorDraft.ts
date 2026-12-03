import { ref } from 'vue';

// Brouillon de l'onglet « Écrire » : il survit au démontage de la page lors
// d'un changement d'onglet. Il n'est vidé qu'après une publication réussie.
const titre = ref('');
const contenu = ref('');

export function useEditorDraft() {
  return { titre, contenu };
}
