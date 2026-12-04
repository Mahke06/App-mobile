<template>
  <ion-card class="post" :class="{ 'post-row': !detail }" @click="openPost">
    <ion-card-header>
      <div class="byline">
        <router-link :to="authorUrl" class="author-avatar" :aria-label="`Profil de ${post.auteur || 'ce membre'}`">
          <MemberAvatar :name="post.auteur" :src="post.avatar" />
        </router-link>
        <div class="who">
          <ion-card-title>
            <router-link v-if="!detail" :to="url">{{ post.title || 'Publication' }}</router-link>
            <span v-else>{{ post.title }}</span>
          </ion-card-title>
          <TaggedPeople :people="post.taggedPeople" />
          <div class="post-author"><router-link :to="authorUrl">{{ post.auteur || 'Membre' }}</router-link>
            <ion-note :title="formatDateTime(post.created_at)">{{ formatRelative(post.created_at) }}</ion-note>
          </div>
        </div>
        <ion-button fill="clear" class="more" @click="openMenu" aria-label="Options de la publication">
          <ion-icon slot="icon-only" :icon="ellipsisHorizontal" />
        </ion-button>
      </div>
    </ion-card-header>
    <ion-card-content>
      <button v-if="post.cover" type="button" class="cover-button" :class="{ 'detail-cover': detail }" :aria-label="detail ? 'Ouvrir et agrandir la photo' : 'Lire la publication complète'"
        @click="openCover" @contextmenu.prevent>
        <img class="cover" :class="{ thumbnail: !detail }" :src="post.cover" alt="Couverture du récit"
          loading="lazy" draggable="false" @dragstart.prevent />
      </button>
      <p :class="['body-text', { excerpt: !detail }]">{{ post.content }}</p>
      <StoryLabels :mood="post.mood" :tags="post.hashtags" />
      <ion-note v-if="modifie" class="modified" :title="formatDateTime(post.updated_at)">{{ modifie }}</ion-note>
      <div class="actions">
        <ion-button fill="clear" size="small" :color="mine ? 'danger' : 'medium'" :aria-pressed="!!mine"
          :aria-label="`J’aime — ${hearts.length} réaction${hearts.length > 1 ? 's' : ''}`" :disabled="busy" @click="toggle">
          <ion-icon :icon="mine ? heartIcon : heartOutline" slot="start" />{{ hearts.length }}
        </ion-button>
        <ion-button fill="clear" size="small" :router-link="url" :aria-label="`${count} commentaire${count > 1 ? 's' : ''}`">
          <ion-icon :icon="chatbubbleOutline" slot="start" />{{ count }}
        </ion-button>
        <ion-button class="bookmark" fill="clear" size="small" :color="saved ? 'primary' : 'medium'" :aria-pressed="saved"
          :aria-label="saved ? 'Retirer des favoris' : 'Enregistrer dans les favoris'" @click="saveBookmark">
          <ion-icon slot="icon-only" :icon="saved ? bookmark : bookmarkOutline" />
        </ion-button>
      </div>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { actionSheetController, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonIcon, IonNote } from '@ionic/vue';
import { bookmark, bookmarkOutline, chatbubbleOutline, ellipsisHorizontal, heart as heartIcon, heartOutline } from 'ionicons/icons';
import { viewedImage } from '../composables/useImageViewer';
import TaggedPeople from './TaggedPeople.vue';
import StoryLabels from './StoryLabels.vue';
import MemberAvatar from './MemberAvatar.vue';
import { auth } from '../services/firebase';
import { creerReaction, retirer, retirerPost } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { useAction } from '../composables/useAction';
import { useLocalAccount } from '../composables/useLocalAccount';
import { useFeedback } from '../composables/useFeedback';
import { formatDateTime, formatModification, formatRelative } from '../utils/format';

const props = defineProps<{ post: Entree; hearts: Entree[]; count: number; detail?: boolean }>();
const router = useRouter();
const { busy, run } = useAction();
const { toast, confirmer } = useFeedback();
const { bookmarks, toggleBookmark, persistent } = useLocalAccount();
const url = computed(() => '/publication/' + props.post.id);
const authorUrl = computed(() => props.post.user_id === auth.currentUser?.uid ? '/profil' : '/membre/' + props.post.user_id);
const mine = computed(() => props.hearts.find(h => h.user_id === auth.currentUser?.uid));
const saved = computed(() => bookmarks.value.includes(props.post.id));
const modifiable = computed(() => props.post.user_id === auth.currentUser?.uid);
const modifie = computed(() => formatModification(props.post.created_at, props.post.updated_at));

function openPost(event: MouseEvent) {
  if (props.detail) return;
  // Les profils, réactions et menus gardent leur propre action.
  if (event.composedPath().some(node => node instanceof Element
    && node.matches('a, button, ion-button'))) return;
  void router.push(url.value);
}

function openCover() {
  if (props.detail) viewedImage.value = props.post.cover || '';
  else void router.push(url.value);
}

function toggle() {
  const actuelle = mine.value;
  void run(() => actuelle ? retirer('reactions', actuelle.id) : creerReaction(props.post.id));
}
function saveBookmark() {
  toggleBookmark(props.post.id);
  void toast(persistent.value ? (saved.value ? 'Ajouté aux favoris sur cet appareil.' : 'Retiré des favoris.') : 'Favoris gardés pour cette session : stockage local indisponible.');
}
async function remove() {
  if (!(await confirmer('Cette publication sera supprimée pour tous les membres.', 'Supprimer la publication ?'))) return;
  const ok = await run(async () => {
    await retirerPost(props.post.id);
    if (props.detail) await router.replace('/accueil');
  });
  if (ok) void toast('Publication supprimée.', 'success');
}
async function openMenu() {
  const sheet = await actionSheetController.create({
    header: 'Cette publication',
    buttons: [
      { text: saved.value ? 'Retirer des favoris' : 'Enregistrer dans les favoris', handler: () => { saveBookmark(); } },
      ...(modifiable.value ? [
        { text: 'Modifier', handler: () => { void router.push(url.value + '/modifier'); } },
        { text: 'Supprimer', role: 'destructive', handler: () => { void remove(); } },
      ] : []),
      { text: 'Annuler', role: 'cancel' },
    ],
  });
  await sheet.present();
}
</script>

<style scoped>
.cover-button { display: block; width: 100%; padding: 0; background: transparent; text-align: left; border-radius: 10px; }
.cover { -webkit-touch-callout: none; user-select: none; display: block; max-width: 100%; max-height: 65vh; margin: 4px 0 10px; border-radius: 10px; }
.detail-cover {
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  max-height: 65vh;
  margin: 4px 0 10px;
  overflow: hidden;
  background: var(--mw-surface-muted);
}
.detail-cover .cover {
  width: 100%;
  height: 100%;
  min-height: 0;
  margin: 0;
  object-fit: contain;
  object-position: center;
  border-radius: 0;
}
.thumbnail { width: 100%; height: auto; aspect-ratio: 4 / 3; max-height: none; object-fit: cover; }
.post { margin: 16px 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: var(--mw-shadow); }
ion-card-header { padding: 20px 20px 10px; }
ion-card-content { padding: 0 20px 14px; }
.byline { display: flex; align-items: center; gap: 10px; }
.author-avatar { text-decoration: none; flex-shrink: 0; border-radius: 50%; }
.who { display: grid; gap: 4px; min-width: 0; margin-right: auto; line-height: 1.3; }
.who a { color: var(--mw-text); text-decoration: none; font-size: 0.95rem; font-weight: 650; overflow-wrap: anywhere; }
.who ion-note { font-size: 0.75rem; }
.more { margin: -4px -8px -4px 0; flex-shrink: 0; color: var(--mw-text-muted); }
ion-card-title { margin-top: 18px; font-size: 1.25rem; font-weight: 750; line-height: 1.35; letter-spacing: -0.035em; overflow-wrap: anywhere; }
ion-card-title a { color: inherit; text-decoration: none; }
.body-text { margin: 0; white-space: pre-wrap; line-height: 1.75; overflow-wrap: anywhere; color: var(--mw-text-muted); font-size: 0.95rem; }
.excerpt { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.modified { display: block; margin: 8px 0; font-size: 0.75rem; }
.actions { display: flex; align-items: center; gap: 8px; margin: 12px 0 -4px; border-top: 1px solid var(--mw-border); padding-top: 8px; }
.actions ion-button { --padding-start: 10px; --padding-end: 10px; margin: 0; }
.actions .bookmark { margin-left: auto; }
.post-row { cursor: pointer; margin: 10px 0; padding: 12px; box-shadow: none; }
.post-row ion-card-header, .post-row ion-card-content { padding: 0; }
.post-row ion-card-header { margin-bottom: 10px; }
ion-card-title { margin: 0; font-size: 1.1rem; }
.who ion-card-title a { font-size: inherit; font-weight: 750; }
.post-author { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; }
.post-author a { font-size: .8rem; font-weight: 500; color: var(--mw-text-muted); }
.post-row .body-text { line-height: 1.45; }
.post-row .actions { margin: 4px 0 0; padding: 0; border: 0; gap: 2px; }
</style>
