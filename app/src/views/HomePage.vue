<template>
  <WallLayout title="Moodwall">
    <template #actions>
      <ion-button size="small" router-link="/publier">＋ Publier</ion-button>
    </template>

    <div v-if="loadError" class="state" role="alert">
      <ion-icon :icon="cloudOfflineOutline" aria-hidden="true" />
      <h2>Connexion interrompue</h2>
      <p>{{ loadError }}</p>
      <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </div>

    <template v-else-if="!loaded">
      <ion-card v-for="n in 3" :key="n" class="skeleton" aria-hidden="true">
        <ion-card-content>
          <ion-skeleton-text :animated="true" style="width: 32%" />
          <ion-skeleton-text :animated="true" style="width: 92%; height: 24px" />
          <ion-skeleton-text :animated="true" />
          <ion-skeleton-text :animated="true" style="width: 64%" />
        </ion-card-content>
      </ion-card>
    </template>

    <div v-else-if="!feed.length" class="state">
      <ion-icon :icon="albumsOutline" aria-hidden="true" />
      <h2>Le fil est vide</h2>
      <p>Partage la première publication de Moodwall.</p>
      <ion-button router-link="/publier">Écrire une publication</ion-button>
    </div>

    <PostCard v-for="p in feed" :key="p.id" :post="p"
      :hearts="hearts.filter(h => h.post_id === p.id)" :count="comments.filter(c => c.post_id === p.id).length" />
  </WallLayout>
</template>

<script setup lang="ts">
import { IonButton, IonCard, IonCardContent, IonIcon, IonSkeletonText } from '@ionic/vue';
import { albumsOutline, cloudOfflineOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import { useWall } from '../composables/useWall';
import { useFeedback } from '../composables/useFeedback';
import { assurerProfil, messageErreur } from '../services/auth';
import { auth } from '../services/firebase';

const { feed, loaded, loadError, comments, hearts, retry } = useWall();
const { toast } = useFeedback();

if (auth.currentUser) {
  assurerProfil(auth.currentUser).catch((e) => { void toast(messageErreur(e), 'danger'); });
}
</script>

<style scoped>
.state { padding: 48px 16px; text-align: center; color: var(--mw-text-muted); }
.state ion-icon { font-size: 2.4rem; color: var(--mw-primary); }
.state h2 { margin: 12px 0 4px; color: var(--mw-text); font-size: 1.25rem; }
.state p { margin: 0 0 18px; line-height: 1.5; }
ion-button { min-height: 44px; }
.skeleton { margin: 14px 0; border-radius: var(--mw-radius); box-shadow: none; }
.skeleton ion-skeleton-text { margin: 8px 0; border-radius: 6px; }
</style>
