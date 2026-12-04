<template>
  <WallLayout :title="id ? 'Modifier' : 'Écrire'" :back="id ? '/publication/' + id : undefined">
    <section class="page-intro"><p class="eyebrow">{{ id ? 'PEAUFINER TES MOTS' : 'UN MOMENT À PARTAGER' }}</p><h1>{{ id ? 'Chaque mot compte.' : 'Fais une place à ton histoire.' }}</h1></section>
    <WallState v-if="error && !ready" role="alert" tone="danger" :icon="alertCircleOutline"
      title="Chargement impossible" :message="error">
      <ion-button fill="outline" @click="charger"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </WallState>

    <ion-card v-else-if="ready" class="editor">
      <ion-card-content>
        <div class="editor-author"><MemberAvatar :name="author" /><div><b>{{ author }}</b><span>Visible par la communauté</span></div></div>
        <div class="editor-switch"><ion-button :fill="preview ? 'clear' : 'solid'" size="small" @click="preview = false">Écrire</ion-button><ion-button :fill="preview ? 'solid' : 'clear'" size="small" @click="preview = true">Aperçu</ion-button></div>
        <div v-if="preview" class="preview"><p class="eyebrow">APERÇU DE TA PUBLICATION</p><h2>{{ title.trim() || 'Le titre de ton histoire' }}</h2><p>{{ content.trim() || 'Ton message apparaîtra ici…' }}</p><ion-button expand="block" :disabled="busy || !title.trim() || !content.trim()" @click="save">{{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}</ion-button></div>
        <form v-else @submit.prevent="save">
          <ion-input v-model="title" fill="outline" label="Titre" label-placement="floating"
            required :maxlength="255" :counter="true" :disabled="busy" />
          <ion-textarea v-model="content" fill="outline" label="Message" label-placement="floating"
            :rows="8" auto-grow required :maxlength="5000" :counter="true" :disabled="busy" class="message" />
          <ion-button expand="block" type="submit" :disabled="busy || !title.trim() || !content.trim()">
            {{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}
          </ion-button>
        </form>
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
import MemberAvatar from '../components/MemberAvatar.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import { useAction } from '../composables/useAction';
import { useEditorDraft } from '../composables/useEditorDraft';
import { useMemberName } from '../composables/useMemberName';
import { useFeedback } from '../composables/useFeedback';
import { auth } from '../services/firebase';
import { lirePost, creerPost, modifierPost, retirerPost, monNom } from '../services/moodwall';

const { id } = defineProps<{ id?: string }>();
const router = useRouter();
const { busy, error, run } = useAction();
const { toast, confirmer } = useFeedback();
const draft = useEditorDraft();
const { persistent } = draft;
const preview = ref(false);
const { name: author } = useMemberName();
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

function charger() {
  // Onglet « Écrire » : on conserve le brouillon entre deux passages.
  // Seul le mode modification recharge depuis Firestore.
  if (!id) return;

  ready.value = false;
  void run(async () => {
    const p = await lirePost(id);
    if (!p || p.supprime || p.user_id !== auth.currentUser?.uid) throw new Error('Cette publication ne peut pas être modifiée.');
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
  void run(async () => {
    const t = title.value.trim(), c = content.value.trim();
    if (!t || !c) throw new Error('Renseigne un titre et un message contenant du texte.');
    let target = id;
    if (target) await modifierPost(target, t, c);
    else target = (await creerPost(t, c)).id;
    // On ne vide le brouillon qu'après une publication réussie.
    if (!id) { draft.titre.value = ''; draft.contenu.value = ''; }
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
