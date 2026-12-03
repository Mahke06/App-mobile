<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons v-if="back" slot="start">
          <ion-back-button :default-href="back" text="Retour" />
        </ion-buttons>
        <ion-title>{{ title }}</ion-title>
        <ion-buttons v-if="$slots.actions" slot="end">
          <slot name="actions" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="page"><slot /></div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent } from '@ionic/vue';

withDefaults(defineProps<{ title?: string; back?: string }>(), { title: 'Moodwall', back: undefined });
</script>

<style scoped>
ion-toolbar { --background: var(--mw-bg); --border-color: transparent; --min-height: 56px; }
ion-title { font-weight: 800; letter-spacing: -0.04em; font-size: 1.25rem; }
ion-back-button { min-height: 44px; }
.page { max-width: var(--mw-max-width); margin: 0 auto; padding: 8px 16px calc(24px + env(safe-area-inset-bottom)); }
</style>
