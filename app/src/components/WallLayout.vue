<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons v-if="back" slot="start">
          <ion-back-button :default-href="back" text="Retour" />
        </ion-buttons>
        <ion-title>
          <span v-if="title === 'Moodwall'" class="wordmark"><img src="/favicon.svg" alt="" width="30" height="30" />{{ title }}</span>
          <template v-else>{{ title }}</template>
        </ion-title>
        <ion-buttons v-if="$slots.actions" slot="end">
          <slot name="actions" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher v-if="refresh" slot="fixed" @ionRefresh="handleRefresh">
        <ion-refresher-content pulling-text="Tire pour actualiser" refreshing-text="Actualisation…" />
      </ion-refresher>
      <div class="page"><slot /></div>
    </ion-content>
    <slot name="footer" />
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonRefresher, IonRefresherContent, type RefresherCustomEvent } from '@ionic/vue';

const props = withDefaults(defineProps<{ title?: string; back?: string; refresh?: () => Promise<void> }>(), { title: 'Moodwall', back: undefined });
async function handleRefresh(event: RefresherCustomEvent) {
  try { await props.refresh?.(); } finally { await event.target.complete(); }
}
</script>

<style scoped>
ion-toolbar { --background: var(--mw-bg); --border-color: var(--mw-border); --min-height: 56px; }
ion-title { font-weight: 800; letter-spacing: -0.04em; font-size: 1.25rem; }
.wordmark { display: inline-flex; align-items: center; gap: 9px; vertical-align: middle; }
ion-back-button { min-height: 44px; }
.page { max-width: var(--mw-max-width); margin: 0 auto; padding: 12px 16px 32px; }
</style>
