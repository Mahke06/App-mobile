<template>
  <WallLayout ref="pageLayout" compose title="Activité" :refresh="refresh">
    <template #actions>
      <ion-button v-if="unread" fill="clear" @click="markAllRead">Tout marquer comme lu</ion-button>
    </template>
    <WallState v-if="loadError" :icon="cloudOfflineOutline" title="Chargement interrompu" :message="loadError" role="alert"><ion-button @click="retry">Réessayer</ion-button></WallState>
    <WallSkeleton v-else-if="!loaded || refreshing" />
    <WallState v-else-if="!activities.length" :icon="notificationsOutline" title="Aucune interaction pour le moment" />
    <ul v-else class="activity-list">
      <li v-for="item in activities.slice(0, limit)" :key="item.id" class="activity-row" :class="{ unread: isActivityUnread(item.id, item.time) }">
        <router-link :to="'/publication/' + item.postId" class="activity-item" @click="markActivityRead(item.id)">
          <span class="activity-icon" :class="item.type"><ion-icon :icon="item.type === 'heart' ? heartOutline : chatbubbleOutline" /></span>
          <div class="activity-content">
            <p><b>{{ item.author }}</b> {{ item.type === 'heart' ? 'a aimé' : item.type === 'mention' ? 't’a mentionné dans' : 'a commenté' }} « {{ item.title }} »</p>
            <span class="activity-time">{{ formatRelative(item.timestamp) }}</span>
          </div>
          <span v-if="isActivityUnread(item.id, item.time)" class="unread-dot" aria-label="Non lu"></span>
        </router-link>
        <ion-button class="delete-notification" fill="clear"
          :aria-label="`Supprimer la notification de ${item.author}`" title="Supprimer la notification"
          @click="hideActivity(item.id)">
          <ion-icon slot="icon-only" :icon="trashOutline" />
        </ion-button>
      </li>
    </ul>
    <ion-button v-if="activities.length > limit" expand="block" fill="outline" @click="limit += 20">Voir plus</ion-button>
  </WallLayout>
</template>

<script setup lang="ts">
import { useTabEntrance } from '../utils/pageTransitions';
import { ref } from 'vue';
import { IonButton, IonIcon } from '@ionic/vue';
import { trashOutline, chatbubbleOutline, cloudOfflineOutline, heartOutline, notificationsOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import { useActivity } from '../composables/useActivity';
import { formatRelative } from '../utils/format';
const { pageLayout } = useTabEntrance();
const { hideActivity, markActivityRead, activities, unread, isActivityUnread, markAllRead, loaded, loadError, retry, refreshing, refresh } = useActivity();
const limit = ref(20);
</script>

<style scoped>
.activity-list { list-style: none; padding: 0; margin: 0 0 16px; display: grid; gap: 10px; }
.activity-row { display: flex; align-items: center; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); background: var(--mw-surface); }
.activity-row.unread { border-color: var(--mw-border-strong); background: var(--mw-unread-bg); }
.activity-item { display: flex; flex: 1; min-width: 0; align-items: flex-start; gap: 12px; padding: 12px; text-decoration: none; color: var(--mw-text); border-radius: inherit; }
.delete-notification { flex-shrink: 0; margin: 0 4px 0 0; min-width: 44px; min-height: 44px; --padding-start: 10px; --padding-end: 10px; --color: var(--mw-text-muted); }
.delete-notification ion-icon { font-size: 18px; }
.activity-icon { display: grid; place-items: center; flex-shrink: 0; width: 42px; height: 42px; border-radius: 14px; background: var(--mw-primary-soft); color: var(--mw-primary-strong); font-size: 1.3rem; }
.activity-icon.heart { color: var(--mw-danger); background: var(--mw-heart-soft); }
.activity-content { min-width: 0; flex: 1; overflow-wrap: anywhere; }
.activity-content p { margin: 0 0 2px; line-height: 1.5; font-size: 0.9rem; }
.activity-time { color: var(--mw-text-muted); font-size: 0.75rem; }
.unread-dot { flex-shrink: 0; width: 7px; height: 7px; border-radius: 50%; background: var(--mw-primary); margin-top: 7px; }
</style>
