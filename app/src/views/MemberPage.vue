<template>
  <WallLayout :refresh="refresh" title="Profil du membre" back="/accueil">
    <section v-if="loaded" class="member-header"><MemberAvatar :name="name" large /><p class="eyebrow">DANS LA COMMUNAUTÉ</p><h1>{{ name }}</h1><p>{{ posts.length }} publication{{ posts.length > 1 ? 's' : '' }} sur Moodwall</p></section>
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline" :message="loadError"><ion-button @click="retry">Réessayer</ion-button></WallState>
    <WallSkeleton v-else-if="!loaded || refreshing" />
    <WallState v-else-if="!posts.length" :icon="personOutline" title="Aucune publication disponible" message="Les publications de ce membre apparaîtront ici." />
    <template v-else><PostCard v-for="p in posts.slice(0, limit)" :key="p.id" :post="p" :hearts="reactionsDuPost(p.id)" :count="nbCommentaires(p.id)" /><ion-button v-if="posts.length > limit" expand="block" fill="outline" @click="limit += 12">Voir plus</ion-button></template>
  </WallLayout>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonButton } from '@ionic/vue';
import { cloudOfflineOutline, personOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import PostCard from '../components/PostCard.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import { useWall } from '../composables/useWall';
const props = defineProps<{ id: string }>();
const { feed, loaded, loadError, retry, refresh, refreshing, reactionsDuPost, nbCommentaires } = useWall();
const posts = computed(() => feed.value.filter(post => post.user_id === props.id));
const name = computed(() => posts.value[0]?.auteur || 'Membre');
const limit = ref(12);
watch(() => props.id, () => { limit.value = 12; });
</script>
<style scoped>
.member-header { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 32px 20px; background: var(--mw-surface); border: 1px solid var(--mw-border); border-radius: 24px; margin: 8px 0 24px; }
.member-header .eyebrow { margin-top: 20px; }
.member-header h1 { margin: 8px 0; font-size: 1.8rem; overflow-wrap: anywhere; max-width: 100%; }
.member-header > p:last-child { margin: 0; color: var(--mw-text-muted); }
</style>
