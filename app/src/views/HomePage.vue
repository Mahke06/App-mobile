<template>
  <WallLayout title="Moodwall">
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline"
      title="Connexion interrompue" :message="loadError">
      <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </WallState>

    <WallSkeleton v-else-if="!loaded" :count="3" />

    <WallState v-else-if="!feed.length" :icon="albumsOutline"
      title="Le fil est vide" message="Partage la première publication de Moodwall.">
      <ion-button router-link="/publier">Écrire une publication</ion-button>
    </WallState>

    <PostCard v-for="p in feed" :key="p.id" :post="p"
      :hearts="reactionsDuPost(p.id)" :count="nbCommentaires(p.id)" />
  </WallLayout>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';
import { albumsOutline, cloudOfflineOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import PostCard from '../components/PostCard.vue';
import { useWall } from '../composables/useWall';
import { useFeedback } from '../composables/useFeedback';
import { assurerProfil, messageErreur } from '../services/auth';
import { auth } from '../services/firebase';

const { feed, loaded, loadError, retry, reactionsDuPost, nbCommentaires } = useWall();
const { toast } = useFeedback();

if (auth.currentUser) {
  assurerProfil(auth.currentUser).catch((e) => { void toast(messageErreur(e), 'danger'); });
}
</script>
