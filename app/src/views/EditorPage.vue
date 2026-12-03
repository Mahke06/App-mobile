<template>
  <WallLayout :title="id ? 'Modifier' : 'Écrire'" :back="id ? '/publication/' + id : undefined">
    <div v-if="error && !ready" class="state" role="alert">
      <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
      <h2>Chargement impossible</h2>
      <p>{{ error }}</p>
      <ion-button fill="outline" @click="charger"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </div>

    <ion-card v-else-if="ready" class="editor">
      <ion-card-content>
        <form @submit.prevent="save">
          <ion-input v-model="title" fill="outline" label="Titre" label-placement="floating"
            required :maxlength="255" :counter="true" :disabled="busy" />
          <ion-textarea v-model="content" fill="outline" label="Message" label-placement="floating"
            :rows="8" auto-grow required :maxlength="100000" :counter="true" :disabled="busy" class="message" />
          <ion-button expand="block" type="submit" :disabled="busy">
            {{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}
          </ion-button>
        </form>
      </ion-card-content>
    </ion-card>

    <ion-card v-else class="editor" aria-hidden="true">
      <ion-card-content>
        <ion-skeleton-text :animated="true" style="width: 30%; height: 18px" />
        <ion-skeleton-text :animated="true" style="height: 46px; margin-top: 14px" />
        <ion-skeleton-text :animated="true" style="height: 140px; margin-top: 22px" />
      </ion-card-content>
    </ion-card>

    <ion-button v-if="id && ready" class="delete" expand="block" fill="outline" color="danger" :disabled="busy" @click="supprimer">
      Supprimer la publication
    </ion-button>
  </WallLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonCard, IonCardContent, IonIcon, IonInput, IonSkeletonText, IonTextarea,
  onIonViewWillEnter } from '@ionic/vue';
import { alertCircleOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { auth } from '../services/firebase';
import { lirePost, creerPost, modifierPost, retirerPost } from '../services/moodwall';

const { id } = defineProps<{ id?: string }>();
const router = useRouter();
const { busy, error, run } = useAction();
const { toast, confirmer } = useFeedback();
const title = ref(''), content = ref(''), ready = ref(!id);

function charger() {
  if (!id) {
    title.value = '';
    content.value = '';
    ready.value = true;
    return;
  }

  ready.value = false;
  void run(async () => {
    const p = await lirePost(id);
    if (!p || p.supprime || p.user_id !== auth.currentUser?.uid) throw new Error('Cette publication ne peut pas être modifiée.');
    title.value = p.title || '';
    content.value = p.content || '';
    ready.value = true;
  });
}

onIonViewWillEnter(charger);

function save() {
  void run(async () => {
    const t = title.value.trim(), c = content.value.trim();
    if (!t || !c) throw new Error('Renseigne un titre et un message contenant du texte.');
    let target = id;
    if (target) await modifierPost(target, t, c);
    else target = (await creerPost(t, c)).id;
    void toast(target === id ? 'Publication enregistrée.' : 'Publication publiée.', 'success');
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
.state { padding: 48px 16px; text-align: center; color: var(--mw-text-muted); }
.state ion-icon { font-size: 2.4rem; color: var(--mw-danger); }
.state h2 { margin: 12px 0 4px; color: var(--mw-text); font-size: 1.2rem; }
.state p { margin: 0 0 18px; line-height: 1.5; }
.state ion-button { min-height: 44px; }
.delete { margin-top: 24px; min-height: 44px; }
</style>
