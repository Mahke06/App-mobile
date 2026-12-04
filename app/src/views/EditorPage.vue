<template>
  <WallLayout :title="id ? 'Modifier' : 'Écrire'" :back="id ? '/publication/' + id : '/accueil'">
    <section class="page-intro"><p class="eyebrow">{{ id ? 'PEAUFINER TES MOTS' : 'UN MOMENT À PARTAGER' }}</p><h1>{{ id ? 'Chaque mot compte.' : 'Fais une place à ton histoire.' }}</h1></section>
    <WallState v-if="error && !ready" role="alert" tone="danger" :icon="alertCircleOutline"
      title="Chargement impossible" :message="error">
      <ion-button fill="outline" @click="charger"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </WallState>

    <ion-card v-else-if="ready" class="editor">
      <ion-card-content>
        <div class="editor-author"><MemberAvatar :src="avatar" :name="author" /><div><b>{{ author }}</b><span>Visible par la communauté</span></div></div>
        <div class="editor-switch"><ion-button :fill="preview ? 'clear' : 'solid'" size="small" @click="preview = false">Écrire</ion-button><ion-button :fill="preview ? 'solid' : 'clear'" size="small" @click="preview = true">Aperçu</ion-button></div>
        <img v-if="cover" class="cover-preview" :src="cover" alt="Couverture du récit" />
        <div v-if="!preview" class="cover-picker">
          <input ref="picker" type="file" hidden accept="image/jpeg,image/png,image/webp" @change="pickCover" />
          <ion-button fill="outline" size="small" :disabled="busy || preparing" @click="picker?.click()">
            {{ preparing ? 'Préparation…' : cover ? 'Changer la photo' : 'Ajouter une photo' }}
          </ion-button>
          <ion-button v-if="cover" size="small" fill="clear" :disabled="busy || preparing" @click="cover = ''; coverError = ''">Retirer</ion-button>
        </div>
        <p v-if="coverError" class="inline-error" role="alert">{{ coverError }}</p>
        <div v-if="preview" class="preview"><p class="eyebrow">APERÇU DE TA PUBLICATION</p><h2>{{ title.trim() || 'Le titre de ton histoire' }}</h2><TaggedPeople :people="taggedPeople" /><p>{{ content.trim() || 'Ton message apparaîtra ici…' }}</p><StoryLabels :mood="mood" :tags="tags" /><ion-button expand="block" :disabled="busy || preparing || !!tagError || !title.trim() || !content.trim()" @click="save">{{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}</ion-button></div>
        <form v-else @submit.prevent="save">
          <ion-input v-model="title" fill="outline" label="Titre" label-placement="floating"
            required :maxlength="255" :counter="true" :disabled="busy" />
          <ion-textarea v-model="content" fill="outline" label="Message" label-placement="floating"
            :rows="8" auto-grow required :maxlength="5000" :counter="true" :disabled="busy" class="message" />
          <fieldset class="people-picker" :disabled="busy">
            <legend>Avec qui ?</legend>
            <div class="selected-people">
              <button v-for="person in taggedPeople" :key="person.user_id" type="button"
                :aria-label="'Retirer ' + person.name" @click="taggedPeople = taggedPeople.filter(item => item.user_id !== person.user_id)">
                {{ person.name }} ×
              </button>
            </div>
            <input v-model="peopleQuery" type="search" placeholder="Chercher un membre" aria-label="Personnes à identifier"
              :disabled="busy || taggedPeople.length >= 5" />
            <div v-if="peopleQuery.trim()" class="people-options">
              <button v-for="person in peopleOptions" :key="person.user_id" type="button" @click="tagPerson(person)">{{ person.name }}</button>
              <p v-if="!peopleOptions.length">Aucun membre trouvé.</p>
            </div>
          </fieldset>
          <label class="mood-field">Humeur
            <select v-model="mood" :disabled="busy">
              <option value="">Sans humeur</option>
              <option v-for="option in moods" :key="option">{{ option }}</option>
            </select>
          </label>
          <ion-input v-model="tagInput" fill="outline" label="Hashtags" label-placement="stacked"
            placeholder="#weekend #amis" :maxlength="200" :disabled="busy" />
          <ion-button expand="block" type="submit" :disabled="busy || preparing || !!tagError || !title.trim() || !content.trim()">
            {{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}
          </ion-button>
        </form>
        <p v-if="tagError" class="inline-error" role="alert">{{ tagError }}</p>
        <p v-if="error" class="inline-error" role="alert">{{ error }}</p>
      </ion-card-content>
    </ion-card>

    <WallSkeleton v-else />

    <ion-button v-if="id && ready" class="delete" expand="block" fill="outline" color="danger" :disabled="busy" @click="supprimer">
      Supprimer la publication
    </ion-button>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonCard, IonCardContent, IonIcon, IonInput, IonTextarea, onIonViewWillEnter } from '@ionic/vue';
import { alertCircleOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import TaggedPeople from '../components/TaggedPeople.vue';
import { useWall } from '../composables/useWall';
import type { Mention } from '../utils/mentions';
import StoryLabels from '../components/StoryLabels.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import { useAction } from '../composables/useAction';
import { useEditorDraft } from '../composables/useEditorDraft';
import { useMemberName } from '../composables/useMemberName';
import { useFeedback } from '../composables/useFeedback';
import { prepareCover } from '../utils/cover';
import { auth } from '../services/firebase';
import { lirePost, creerPost, modifierPost, retirerPost, monNom } from '../services/moodwall';

const { id } = defineProps<{ id?: string }>();
const router = useRouter();
const { busy, error, run } = useAction();
const { toast, confirmer } = useFeedback();
const draft = useEditorDraft();
const taggedPeople = id ? ref<Mention[]>([]) : draft.taggedPeople;
const peopleQuery = ref('');
const { members } = useWall();
const peopleOptions = computed(() => members.value.filter(person =>
  !taggedPeople.value.some(selected => selected.user_id === person.user_id)
  && person.name.toLocaleLowerCase('fr').includes(peopleQuery.value.trim().toLocaleLowerCase('fr'))).slice(0, 5));
function tagPerson(person: Mention) {
  if (taggedPeople.value.length >= 5 || taggedPeople.value.some(item => item.user_id === person.user_id)) return;
  taggedPeople.value = [...taggedPeople.value, person];
  peopleQuery.value = '';
}
const moods = ['Joie', 'Calme', 'Fierté', 'Surprise', 'Tristesse', 'Stress', 'Colère'];
const mood = id ? ref('') : draft.mood;
const tagInput = id ? ref('') : draft.tagInput;
const tags = computed(() => [...new Set(tagInput.value.normalize('NFC').toLowerCase()
  .split(/[\s,#]+/u).filter(Boolean))]);
const tagError = computed(() => {
  if (tags.value.length > 5) return 'Choisis cinq hashtags maximum.';
  if (tags.value.some(tag => !/^[\p{L}\p{N}_]{1,24}$/u.test(tag))) {
    return 'Chaque hashtag accepte 1 à 24 lettres, chiffres ou tirets bas.';
  }
  return '';
});
const editedCover = ref('');
const cover = computed({
  get: () => id ? editedCover.value : draft.cover.value,
  set: (value: string) => { if (id) editedCover.value = value; else draft.cover.value = value; },
});
const picker = ref<HTMLInputElement>();
const preparing = ref(false);
const coverError = ref('');
async function pickCover(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || preparing.value) return;
  const uid = auth.currentUser?.uid;
  preparing.value = true;
  coverError.value = '';
  try {
    const photo = await prepareCover(file);
    if (uid && uid === auth.currentUser?.uid) cover.value = photo;
  } catch (err) {
    coverError.value = err instanceof Error ? err.message : 'Image illisible.';
  } finally { preparing.value = false; }
}
const preview = ref(false);
const { name: author, avatar } = useMemberName();
const titreModifie = ref(''), contenuModifie = ref('');
// En création, le brouillon partagé survit aux changements d'onglet ;
// en modification, on garde les valeurs locales rechargées depuis Firestore.
const title = computed({
  get: () => (id ? titreModifie.value : draft.titre.value),
  set: (valeur: string) => { if (id) titreModifie.value = valeur; else draft.titre.value = valeur; },
});
const content = computed({
  get: () => (id ? contenuModifie.value : draft.contenu.value),
  set: (valeur: string) => { if (id) contenuModifie.value = valeur; else draft.contenu.value = valeur; },
});
const ready = ref(!id);

async function charger() {
  // Onglet « Écrire » : on conserve le brouillon entre deux passages.
  // Seul le mode modification recharge depuis Firestore.
  if (!id) return;

  ready.value = false;
  await run(async () => {
    const p = await lirePost(id);
    if (!p || p.supprime || p.user_id !== auth.currentUser?.uid) throw new Error('Cette publication ne peut pas être modifiée.');
    taggedPeople.value = p.taggedPeople || [];
    mood.value = p.mood || '';
    tagInput.value = (p.hashtags || []).map(tag => '#' + tag).join(' ');
    cover.value = p.cover || '';
    title.value = p.title || '';
    content.value = p.content || '';
    ready.value = true;
  });
}

onIonViewWillEnter(() => {
  preview.value = false;
  void monNom().then(name => { author.value = name; }).catch(() => { /* Le formulaire reste disponible. */ });
  if (id) charger();
});

function save() {
  if (preparing.value || tagError.value) return;
  void run(async () => {
    const t = title.value.trim(), c = content.value.trim();
    if (!t || !c) throw new Error('Renseigne un titre et un message contenant du texte.');
    const labels = { ...(taggedPeople.value.length ? { taggedPeople: taggedPeople.value } : {}), ...(mood.value && { mood: mood.value }), ...(tags.value.length ? { hashtags: tags.value } : {}) };
    let target = id;
    if (target) await modifierPost(target, t, c, cover.value, labels);
    else target = (await creerPost(t, c, cover.value, labels)).id;
    // On ne vide le brouillon qu'après une publication réussie.
    if (!id) { draft.titre.value = ''; draft.contenu.value = ''; draft.cover.value = ''; taggedPeople.value = []; mood.value = ''; tagInput.value = ''; }
    void toast(id ? 'Publication enregistrée.' : 'Publication publiée.', 'success');
    await router.replace('/publication/' + target);
  });
}

async function supprimer() {
  if (!id) return;
  if (!(await confirmer('Le contenu de cette publication sera définitivement remplacé par « Supprimé ».', 'Supprimer la publication ?'))) return;

  const ok = await run(async () => {
    await retirerPost(id);
    await router.replace('/accueil');
  });
  if (ok) void toast('Publication supprimée.', 'success');
}
</script>

<style scoped>
.people-picker { margin: 16px 0; padding: 0; border: 0; }
.people-picker legend { margin-bottom: 8px; font-size: .9rem; }
.people-picker input { width: 100%; padding: 10px; color: var(--mw-text); background: var(--mw-surface); border: 1px solid var(--mw-border); border-radius: 10px; font: inherit; }
.selected-people { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.selected-people button { padding: 8px; border-radius: 10px; color: var(--mw-primary-strong); background: var(--mw-primary-soft); }
.people-options button { display: block; width: 100%; min-height: 44px; padding: 8px; text-align: left; background: var(--mw-surface); color: var(--mw-text); }
.mood-field { display: flex; align-items: center; gap: 12px; margin: 16px 0; }
.mood-field select { padding: 8px; font: inherit; color: var(--mw-text); background: var(--mw-surface); border: 1px solid var(--mw-border); border-radius: 8px; }
.cover-preview { display: block; width: 100%; max-height: 280px; object-fit: contain; margin-bottom: 8px; }
.cover-picker { margin-bottom: 12px; }
.editor { margin: 8px 0 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: var(--mw-shadow); }
.editor ion-input { --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.editor .message { margin-top: 22px; --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.editor form ion-button { margin-top: 24px; min-height: 46px; }
.delete { margin-top: 24px; min-height: 44px; }
.editor-author { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.editor-author > div { display: grid; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.editor-author span { color: var(--mw-text-muted); font-size: 0.8rem; }
.editor-switch { display: flex; gap: 4px; margin: 0 0 24px; padding-bottom: 16px; border-bottom: 1px solid var(--mw-border); }
.preview h2 { font-size: 1.4rem; line-height: 1.4; overflow-wrap: anywhere; }
.preview > p:not(.eyebrow) { white-space: pre-wrap; line-height: 1.8; overflow-wrap: anywhere; }
.draft-note { color: var(--mw-text-muted); font-size: 0.8rem; margin: 20px 0 0; line-height: 1.6; }
</style>
