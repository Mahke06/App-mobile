<template>
  <WallLayout ref="pageLayout" compose hide-header :refresh="refresh">
    <div v-if="searchOpen" id="feed-search" class="compose-prompt search-row">
      <ion-icon :icon="searchOutline" aria-hidden="true" />
      <input v-focus v-model="search" type="search" placeholder="Rechercher dans le fil"
        aria-label="Rechercher par titre, texte ou auteur" />
    </div>
    <router-link v-else to="/publier" class="compose-prompt">
      <MemberAvatar :src="avatar" :name="name" class="compose-avatar" />
      <span>Partager un moment…</span>
    </router-link>
    <div class="feed-heading">
      <h2>{{ search.trim() ? 'Résultats de recherche' : 'Publications' }}</h2>
      <ion-button fill="clear" :disabled="refreshing || !loaded" @click="refresh" aria-label="Actualiser le fil"><ion-icon slot="icon-only" :icon="refreshOutline" /></ion-button>
    </div>
    <p v-if="search.trim() && loaded" class="result-count" role="status">{{ filtered.length }} résultat{{ filtered.length > 1 ? 's' : '' }}</p>
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline" title="Connexion interrompue" :message="loadError">
      <ion-button fill="outline" @click="retry">Réessayer</ion-button>
    </WallState>
    <WallSkeleton v-else-if="!loaded || refreshing" :count="3" />
    <WallState v-else-if="!feed.length" :icon="albumsOutline" title="Une histoire commence ici" message="Partage la première publication de Moodwall.">
      <ion-button router-link="/publier">Écrire une publication</ion-button>
    </WallState>
    <WallState v-else-if="!filtered.length" :icon="searchOutline" title="Aucune publication trouvée" message="Essaie un autre mot ou le nom d’un membre.">
      <ion-button fill="outline" @click="search = ''">Effacer la recherche</ion-button>
    </WallState>
    <template v-else>
      <PostCard v-for="p in filtered.slice(0, limit)" :key="p.id" :post="p" :hearts="reactionsDuPost(p.id)" :count="nbCommentaires(p.id)" />
      <ion-button v-if="filtered.length > limit" class="load-more" expand="block" fill="outline" @click="limit += 12">Voir plus de publications</ion-button>
      <p v-else class="end-of-feed">Tu as vu toutes les publications.</p>
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { useTabEntrance } from '../utils/pageTransitions';
import { computed, ref, watch } from 'vue';
import { IonButton, IonIcon } from '@ionic/vue';
import { albumsOutline, cloudOfflineOutline, refreshOutline, searchOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import PostCard from '../components/PostCard.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import { feedSearch as search, searchOpen } from '../composables/feedSearch';
import { useWall } from '../composables/useWall';
import { useMemberName } from '../composables/useMemberName';
import { useFeedback } from '../composables/useFeedback';
import { assurerProfil, messageErreur, utilisateurConnecte } from '../services/auth';
import { monNom } from '../services/moodwall';

const { feed, loaded, loadError, retry, refreshing, refresh, reactionsDuPost, nbCommentaires } = useWall();
const { toast } = useFeedback();
const { name, avatar } = useMemberName();
const { pageLayout, animateEntrance } = useTabEntrance();
watch(searchOpen, open => { if (open) void animateEntrance(); });
const vFocus = { mounted(input: HTMLInputElement) { input.focus(); } };
const limit = ref(12);
const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr');
const filtered = computed(() => {
  const query = normalize(search.value.trim());
  return query ? feed.value.filter(p => normalize(`${p.title || ''} ${p.content || ''} ${p.auteur || ''}`).includes(query)) : feed.value;
});
watch(search, () => { limit.value = 12; });
watch(() => utilisateurConnecte.value?.uid, async uid => {
  name.value = utilisateurConnecte.value?.displayName || '';
  if (!uid || !utilisateurConnecte.value) return;
  try {
    await assurerProfil(utilisateurConnecte.value);
    const value = await monNom();
    if (utilisateurConnecte.value?.uid === uid) name.value = value;
  } catch (error) { void toast(messageErreur(error), 'danger'); }
}, { immediate: true });
// Un changement de pseudo sur le profil est aussi visible au retour sur le fil.
watch(feed, posts => {
  const own = posts.find(p => p.user_id === utilisateurConnecte.value?.uid);
  if (own?.auteur) name.value = own.auteur;
});
</script>

<style scoped>
.compose-prompt {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 4px 2px;
  border-bottom: 1px solid var(--mw-border);
  color: var(--mw-text-muted);
  font-size: .9rem;
  text-decoration: none;
}
.search-row ion-icon { width: 28px; font-size: 18px; }
.search-row input { flex: 1; min-width: 0; background: transparent; color: var(--mw-text); border: 0; font: inherit; }
.compose-avatar { width: 28px; height: 28px; font-size: .8rem; }
.compose-prompt:focus-visible { outline: 2px solid var(--mw-primary); outline-offset: 2px; }
.feed-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.feed-heading h2 { margin: 0; font-size: 1.1rem; letter-spacing: -0.025em; }
.result-count, .end-of-feed { color: var(--mw-text-muted); font-size: 0.85rem; }
.end-of-feed { text-align: center; padding: 16px 0; }
.load-more { margin: 24px 0; }
</style>
