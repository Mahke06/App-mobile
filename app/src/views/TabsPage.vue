<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="accueil" href="/accueil">
          <ion-icon :icon="albumsOutline" />
          <ion-label>Fil</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="publier" href="/publier">
          <ion-icon :icon="createOutline" />
          <ion-label>Écrire</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="profil" href="/profil">
          <ion-icon :icon="personCircleOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/vue';
import { albumsOutline, createOutline, personCircleOutline } from 'ionicons/icons';
</script>
