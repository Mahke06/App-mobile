<template>
  <ion-page @click.capture="collapseSearchOutside" @keydown.esc="searchOpen && closeSearch()">
    <header class="brand-header">
      <router-link to="/accueil" class="brand"><img src="/favicon.svg" alt="" width="30" height="30" />Moodwall</router-link>
    </header>
    <div class="tabs-shell">
    <ion-tabs>
      <ion-tab-bar slot="top" :class="{ 'search-active': searchOpen }">
        <ion-tab-button tab="accueil" title="Fil" aria-label="Fil" href="/accueil"><ion-icon :icon="homeOutline" /></ion-tab-button>
        <button ref="searchButton" type="button" class="search-toggle" aria-label="Recherche" title="Recherche" aria-controls="feed-search"
          :aria-expanded="searchOpen" @click="toggleSearch">
          <ion-icon :icon="searchOutline" aria-hidden="true" />
        </button>
        <ion-tab-button tab="activite" title="Activité" :aria-label="unread ? `Activité, ${unread} non lues` : 'Activité'" href="/activite"><ion-icon :icon="notificationsOutline" /><ion-badge v-if="unread" color="primary">{{ unread > 99 ? '99+' : unread }}</ion-badge></ion-tab-button>
        <ion-tab-button tab="profil" title="Profil" aria-label="Profil" href="/profil"><ion-icon :icon="personCircleOutline" /></ion-tab-button>
      </ion-tab-bar>
      <ion-router-outlet />
    </ion-tabs>
    </div>
  </ion-page>
</template>
<script setup lang="ts">
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonBadge } from '@ionic/vue';
import { searchOutline, homeOutline, notificationsOutline, personCircleOutline } from 'ionicons/icons';
import { useActivity } from '../composables/useActivity';
import { ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { feedSearch as search, searchOpen } from '../composables/feedSearch';
const router = useRouter();
const route = useRoute();
const searchButton = ref<HTMLButtonElement>();

function collapseSearchOutside(event: MouseEvent) {
  if (!searchOpen.value) return;
  const path = event.composedPath();
  if (path.some(node => node instanceof Element && node.id === 'feed-search') || path.includes(searchButton.value!)) return;
  searchOpen.value = false;
}

function closeSearch() {
  searchOpen.value = false;
  search.value = '';
  searchButton.value?.focus();
}

async function toggleSearch() {
  if (searchOpen.value) return closeSearch();
  if (route.path !== '/accueil') await router.push('/accueil');
  searchOpen.value = true;
}

watch(() => route.path, path => {
  if (path !== '/accueil') {
    searchOpen.value = false;
    search.value = '';
  }
});
const { unread } = useActivity();
</script>
<style scoped>
.brand-header { padding: calc(4px + var(--ion-safe-area-top, 0px)) max(16px, var(--ion-safe-area-right, 0px)) 2px max(16px, var(--ion-safe-area-left, 0px)); background: var(--mw-bg); }
.brand { display: inline-flex; align-items: center; gap: 9px; color: var(--mw-text); text-decoration: none; font-size: 1.25rem; font-weight: 800; }
.tabs-shell { position: relative; flex: 1; min-height: 0; --ion-safe-area-top: 0px; }
.search-toggle {
  flex: 1;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 4px;
  min-height: 56px;
  max-width: 170px;
  background: transparent;
  color: var(--ion-tab-bar-color, var(--mw-text-muted));
  font: inherit;
  font-size: .7rem;
  font-weight: 650;
}
.search-toggle ion-icon { font-size: 23px; }
.search-toggle[aria-expanded="true"] { border-radius: 16px; background: var(--mw-primary-soft); color: var(--mw-primary-strong); }
ion-tab-bar {
  padding: 6px max(8px, var(--ion-safe-area-right, 0px)) 6px max(8px, var(--ion-safe-area-left, 0px));
  border-bottom: 1px solid var(--mw-border);
}
ion-router-outlet { --ion-safe-area-top: 0px; }
ion-tab-button { min-height: 56px; max-width: 170px; --ripple-color: var(--mw-primary-soft); }
ion-tab-button ion-icon { font-size: 23px; }
ion-tab-bar:not(.search-active) ion-tab-button.tab-selected::part(native) { background: var(--mw-primary-soft); border-radius: 16px; }
.search-active ion-tab-button { --color-selected: var(--ion-tab-bar-color, var(--mw-text-muted)); }
ion-badge { font-size: 0.65rem; }
</style>
