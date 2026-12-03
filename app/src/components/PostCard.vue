<template>
  <ion-card class="post" :class="{ cliquable: !detail }" @click="ouvrir">
    <ion-card-header>
      <div class="byline">
        <ion-avatar class="avatar" aria-hidden="true">{{ initiale }}</ion-avatar>
        <div class="who">
          <b>{{ post.auteur || 'Membre' }}</b>
          <ion-note :title="formatDateTime(post.created_at)">{{ formatRelative(post.created_at) }}</ion-note>
        </div>
        <ion-button v-if="modifiable" fill="clear" size="small" :router-link="url + '/modifier'"
          @click.stop>Modifier</ion-button>
      </div>
      <ion-card-title>
        <router-link v-if="!detail" :to="url" @click.stop>{{ post.title }}</router-link>
        <span v-else>{{ post.title }}</span>
      </ion-card-title>
    </ion-card-header>
    <ion-card-content>
      <p :class="['body-text', { excerpt: !detail }]">{{ post.content }}</p>
      <ion-note v-if="modifie" class="modified" :title="formatDateTime(post.updated_at)">{{ modifie }}</ion-note>
      <div class="actions" @click.stop>
        <ion-button fill="clear" size="small" :color="mine ? 'danger' : 'medium'" :aria-pressed="!!mine"
          :aria-label="`J’aime — ${hearts.length} réaction${hearts.length > 1 ? 's' : ''}`" :disabled="busy" @click="toggle">
          <ion-icon :icon="mine ? heartIcon : heartOutline" slot="start" />{{ hearts.length }}
        </ion-button>
        <ion-button fill="clear" size="small" :router-link="url"
          :aria-label="`${count} commentaire${count > 1 ? 's' : ''}`">
          <ion-icon :icon="chatbubbleOutline" slot="start" />{{ count }}
        </ion-button>
      </div>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonAvatar, IonButton, IonIcon, IonNote } from '@ionic/vue';
import { chatbubbleOutline, heart as heartIcon, heartOutline } from 'ionicons/icons';
import { auth } from '../services/firebase';
import { creerReaction, retirer } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { useAction } from '../composables/useAction';
import { formatDateTime, formatModification, formatRelative } from '../utils/format';

const props = defineProps<{ post: Entree; hearts: Entree[]; count: number; detail?: boolean }>();
const router = useRouter();
const { busy, run } = useAction();

const url = computed(() => '/publication/' + props.post.id);
const mine = computed(() => props.hearts.find(h => h.user_id === auth.currentUser?.uid));
const modifiable = computed(() => props.post.user_id === auth.currentUser?.uid);
const initiale = computed(() => (props.post.auteur || 'M').trim().charAt(0).toLocaleUpperCase('fr'));
const modifie = computed(() => formatModification(props.post.created_at, props.post.updated_at));

function ouvrir() {
  if (props.detail) return;
  void router.push(url.value);
}

function toggle() {
  const actuelle = mine.value;
  void run(() => (actuelle ? retirer('reactions', actuelle.id) : creerReaction(props.post.id)));
}
</script>

<style scoped>
.post { margin: 14px 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: var(--mw-shadow); }
.post.cliquable { cursor: pointer; }
.byline { display: flex; align-items: center; gap: 10px; }
.avatar { width: 38px; height: 38px; margin: 0; display: grid; place-items: center; background: var(--mw-primary-soft); color: var(--mw-primary-strong); font-weight: 750; }
.who { display: grid; line-height: 1.15; margin-right: auto; }
.who b { font-size: 0.95rem; }
.byline ion-button { min-height: 44px; }
ion-card-title { margin-top: 12px; font-size: 1.35rem; letter-spacing: -0.03em; overflow-wrap: anywhere; }
ion-card-title a { color: inherit; text-decoration: none; }
.body-text { margin: 0; white-space: pre-wrap; line-height: 1.6; overflow-wrap: anywhere; }
.excerpt { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.modified { display: block; margin-top: 8px; font-size: 0.78rem; }
.actions { display: flex; gap: 4px; margin: 12px -8px -8px; border-top: 1px solid var(--mw-border); padding-top: 6px; }
.actions ion-button { --padding-start: 8px; --padding-end: 8px; margin: 0; min-height: 44px; }
</style>
