<template>
  <WallLayout title="Moodwall" :refresh="refresh">
    <template #actions>
      <ion-button router-link="/activite" aria-label="Voir l’activité"><ion-icon slot="icon-only" :icon="notificationsOutline" /></ion-button>
    </template>
    <section class="welcome" aria-labelledby="welcome-title">
      <div class="welcome-art" aria-hidden="true"></div>
      <div class="welcome-content">
        <h1 id="welcome-title">{{ name ? 'Bonjour, ' + name : 'Bienvenue sur Moodwall' }}</h1>
        <router-link to="/publier" class="compose-prompt">
          <MemberAvatar :name="name" />
          <span class="compose-text">Envie de partager ta journée ?</span>
          <span class="compose-plus" aria-hidden="true"><ion-icon :icon="addOutline" /></span>
        </router-link>
      </div>
    </section>
    <ion-searchbar v-model="search" placeholder="Rechercher dans le fil" aria-label="Rechercher par titre, texte ou auteur"
      :debounce="180" class="feed-search" />
    <div class="feed-heading">
      <h2>{{ search.trim() ? 'Résultats de recherche' : 'Dernières publications' }}</h2>
      <ion-button fill="clear" @click="retry" aria-label="Actualiser le fil"><ion-icon slot="icon-only" :icon="refreshOutline" /></ion-button>
    </div>
    <p v-if="search.trim() && loaded" class="result-count" role="status">{{ filtered.length }} résultat{{ filtered.length > 1 ? 's' : '' }}</p>
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline" title="Connexion interrompue" :message="loadError">
      <ion-button fill="outline" @click="retry">Réessayer</ion-button>
    </WallState>
    <WallSkeleton v-else-if="!loaded" :count="3" />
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
import { computed, ref, watch } from 'vue';
import { IonButton, IonIcon, IonSearchbar } from '@ionic/vue';
import { addOutline, albumsOutline, cloudOfflineOutline, notificationsOutline, refreshOutline, searchOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import PostCard from '../components/PostCard.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import { useWall } from '../composables/useWall';
import { useMemberName } from '../composables/useMemberName';
import { useFeedback } from '../composables/useFeedback';
import { assurerProfil, messageErreur, utilisateurConnecte } from '../services/auth';
import { monNom } from '../services/moodwall';

const { feed, loaded, loadError, retry, refresh, reactionsDuPost, nbCommentaires } = useWall();
const { toast } = useFeedback();
const { name } = useMemberName();
const search = ref(''), limit = ref(12);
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
.welcome {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin: 4px 0 0;
  padding: clamp(18px, 5vw, 28px);
  border-radius: 28px;
  background: radial-gradient(ellipse at 90% 4%, #6c45a4, transparent 64%), #352156;
  color: #fff9ff;
  box-shadow: 0 8px 23px rgb(52 32 86 / 20%);
}
.welcome-art {
  position: absolute;
  z-index: -1;
  inset: -94px -100px auto auto;
  width: 250px;
  aspect-ratio: 1;
  border: 1px solid #d6b7ff55;
  border-radius: 50%;
  box-shadow: 0 0 0 25px #ddc2fc20, 0 0 0 62px #ddc2fc16, 0 0 0 100px #ddc2fc0e;
}
.welcome h1 {
  margin: 5px 0 20px;
  font-size: clamp(1.6rem, 6vw, 2.35rem);
  line-height: 1.08;
  letter-spacing: -0.05em;
  overflow-wrap: anywhere;
}
.compose-prompt {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid #e7d6ff4d;
  border-radius: 17px;
  background: #fff2;
  color: #fff9ff;
  text-decoration: none;
}
.compose-prompt:focus-visible { outline-color: #ffd196; }
.compose-text { flex: 1; min-width: 0; line-height: 1.4; font-size: .9rem; }
.compose-plus {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 12px;
  background: #ffd196;
  color: #352156;
  font-size: 1.45rem;
}
.compose-prompt:active .compose-plus { transform: scale(.93); }
.feed-search { padding: 24px 0 12px; --background: var(--mw-surface); --box-shadow: none; --border-radius: 14px; --color: var(--mw-text); --placeholder-color: var(--mw-text-muted); }
.feed-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.feed-heading h2 { margin: 0; font-size: 1.1rem; letter-spacing: -0.025em; }
.result-count, .end-of-feed { color: var(--mw-text-muted); font-size: 0.85rem; }
.end-of-feed { text-align: center; padding: 16px 0; }
.load-more { margin: 24px 0; }
</style>
