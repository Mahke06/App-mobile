<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="accueil" href="/accueil"><ion-icon :icon="homeOutline" /><ion-label>Fil</ion-label></ion-tab-button>
        <ion-tab-button tab="publier" href="/publier" class="write-tab"><ion-icon :icon="addOutline" /><ion-label>Écrire</ion-label></ion-tab-button>
        <ion-tab-button tab="activite" href="/activite"><ion-icon :icon="notificationsOutline" /><ion-label>Activité</ion-label><ion-badge v-if="unread" color="primary">{{ unread > 99 ? '99+' : unread }}</ion-badge></ion-tab-button>
        <ion-tab-button tab="profil" href="/profil"><ion-icon :icon="personCircleOutline" /><ion-label>Profil</ion-label></ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>
<script setup lang="ts">
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge } from '@ionic/vue';
import { addOutline, homeOutline, notificationsOutline, personCircleOutline } from 'ionicons/icons';
import { useActivity } from '../composables/useActivity';
const { unread } = useActivity();
</script>
<style scoped>
ion-tab-bar { --ion-safe-area-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)); padding: 6px max(8px, var(--ion-safe-area-right)) calc(6px + var(--ion-safe-area-bottom)) max(8px, var(--ion-safe-area-left)); border-top: 1px solid var(--mw-border); }
ion-tab-button { min-height: 56px; max-width: 170px; --ripple-color: var(--mw-primary-soft); }
ion-tab-button ion-icon { font-size: 23px; margin-bottom: 4px; }
ion-tab-button ion-label { font-size: 0.7rem; font-weight: 650; letter-spacing: 0.01em; }
ion-tab-button.tab-selected::part(native) { background: var(--mw-primary-soft); border-radius: 16px; }
.write-tab ion-icon {
  padding: 4px;
  border-radius: 10px;
  background: var(--mw-primary);
  color: var(--ion-color-primary-contrast);
  box-sizing: content-box;
}
ion-badge { font-size: 0.65rem; }
</style>
