<template>
  <WallLayout title="Mon espace">
    <template #actions><ion-button router-link="/parametres" aria-label="Paramètres"><ion-icon slot="icon-only" :icon="settingsOutline" /></ion-button></template>
    <section class="identity">
      <div class="cover" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="identity-body">
        <MemberAvatar class="monogram" :name="name" large />
        <p class="eyebrow">MON ESPACE</p>
        <h1>{{ name || 'Mon profil' }}</h1>
        <p v-if="bio" class="bio">{{ bio }}</p>
        <p v-else class="bio">Tes mots, tes moments, ton petit coin de Moodwall.</p>
        <div class="profile-stats">
          <span><b>{{ mine.length }}</b> publication{{ mine.length > 1 ? 's' : '' }}</span>
          <span><b>{{ receivedHearts }}</b> cœur{{ receivedHearts > 1 ? 's' : '' }} reçu{{ receivedHearts > 1 ? 's' : '' }}</span>
        </div>
        <ion-button fill="outline" router-link="/parametres">Personnaliser mon profil<ion-icon slot="end" :icon="arrowForwardOutline" /></ion-button>
      </div>
    </section>
    <ion-segment :value="section" @ionChange="changeSection" aria-label="Contenu du profil">
      <ion-segment-button value="posts"><ion-label>Publications</ion-label></ion-segment-button>
      <ion-segment-button value="favoris"><ion-label>Favoris</ion-label></ion-segment-button>
    </ion-segment>
    <div class="section-head"><h2>{{ section === 'favoris' ? 'Mes favoris' : 'Mes publications' }}</h2><span class="count-pill">{{ displayed.length }}</span></div>
    <p v-if="section === 'favoris'" class="local-note">Enregistrés sur cet appareil, pour ton compte.</p>
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline" :message="loadError"><ion-button fill="outline" @click="retry">Réessayer</ion-button></WallState>
    <WallSkeleton v-else-if="!loaded" />
    <WallState v-else-if="!displayed.length" :icon="section === 'favoris' ? bookmarkOutline : createOutline"
      :title="section === 'favoris' ? 'Garde tes coups de cœur' : 'Ta première publication'"
      :message="section === 'favoris' ? 'Touche le signet d’une publication pour la retrouver ici.' : 'Partage un moment, une idée ou une petite victoire.'">
      <ion-button :router-link="section === 'favoris' ? '/accueil' : '/publier'">{{ section === 'favoris' ? 'Explorer le fil' : 'Écrire une publication' }}</ion-button>
    </WallState>
    <template v-else>
      <PostCard v-for="p in displayed.slice(0, limit)" :key="p.id" :post="p" :hearts="reactionsDuPost(p.id)" :count="nbCommentaires(p.id)" />
      <ion-button v-if="displayed.length > limit" expand="block" fill="outline" @click="limit += 12">Voir plus</ion-button>
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonButton, IonIcon, IonLabel, IonSegment, IonSegmentButton, onIonViewWillEnter } from '@ionic/vue';
import { arrowForwardOutline, bookmarkOutline, cloudOfflineOutline, createOutline, settingsOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import PostCard from '../components/PostCard.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import { useWall } from '../composables/useWall';
import { useMemberName } from '../composables/useMemberName';
import { useLocalAccount } from '../composables/useLocalAccount';
import { useAction } from '../composables/useAction';
import { utilisateurConnecte } from '../services/auth';
import { monNom } from '../services/moodwall';

const route = useRoute(), router = useRouter();
const { feed, loaded, loadError, retry, reactionsDuPost, nbCommentaires } = useWall();
const { bookmarks, bio } = useLocalAccount();
const { run } = useAction();
const { name } = useMemberName();
const limit = ref(12);
const section = computed(() => route.query.section === 'favoris' ? 'favoris' : 'posts');
const mine = computed(() => feed.value.filter(post => post.user_id === utilisateurConnecte.value?.uid));
const receivedHearts = computed(() => mine.value.reduce((total, post) => total + reactionsDuPost(post.id).length, 0));
const displayed = computed(() => section.value === 'favoris' ? feed.value.filter(post => bookmarks.value.includes(post.id)) : mine.value);
watch(section, () => { limit.value = 12; });
onIonViewWillEnter(() => {
  if (route.query.section === 'compte') { void router.replace('/parametres'); return; }
  const uid = utilisateurConnecte.value?.uid;
  void run(async () => {
    const value = await monNom();
    if (utilisateurConnecte.value?.uid === uid) name.value = value;
  });
});
function changeSection(event: CustomEvent) {
  void router.replace(event.detail.value === 'favoris' ? '/profil?section=favoris' : '/profil');
}
</script>

<style scoped>
.identity { margin: 8px 0 24px; overflow: hidden; border: 1px solid var(--mw-border); border-radius: 24px; background: var(--mw-surface); box-shadow: var(--mw-shadow); }
.cover { position: relative; height: 108px; overflow: hidden; background: var(--mw-primary); }
.cover i { position: absolute; top: -150px; right: -6%; width: 65%; height: 230px; border: 24px solid var(--mw-cover-1); border-radius: 50%; transform: rotate(-24deg); }
.cover i:nth-child(2) { top: -108px; right: 17%; border-color: var(--mw-cover-2); }
.cover i:nth-child(3) { top: -88px; right: -17%; border-color: var(--mw-cover-3); }
.identity-body { position: relative; padding: 42px 20px 20px; }
.monogram { position: absolute; top: -36px; left: 20px; }
.identity-body h1 { margin: 8px 0; font-size: 1.7rem; letter-spacing: -0.04em; overflow-wrap: anywhere; }
.bio { margin: 0; color: var(--mw-text-muted); line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.profile-stats { display: flex; flex-wrap: wrap; gap: 20px; margin: 20px 0; font-size: 0.85rem; color: var(--mw-text-muted); }
.profile-stats b { color: var(--mw-text); font-size: 1.1rem; }
.identity-body ion-button { margin: 0; }
ion-segment { margin-bottom: 24px; padding: 4px; border-radius: 14px; --background: var(--mw-surface-muted); }
ion-segment-button { min-height: 44px; }
.section-head { display: flex; align-items: center; gap: 10px; }
.section-head h2 { font-size: 1.1rem; margin: 0; }
.local-note { color: var(--mw-text-muted); font-size: 0.85rem; line-height: 1.5; }
</style>
