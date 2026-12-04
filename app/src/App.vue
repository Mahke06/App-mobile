<template>
  <ion-app>
    <ion-router-outlet :key="utilisateurConnecte?.uid || 'anonymous'" />
    <ImageViewer />
  </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet, useBackButton, useIonRouter } from '@ionic/vue';
import { utilisateurConnecte } from './services/auth';
import { useAppearance } from './composables/useAppearance';

import ImageViewer from './components/ImageViewer.vue';
import { useRoute, useRouter } from 'vue-router';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { searchOpen } from './composables/feedSearch';

useAppearance();
const route = useRoute(), router = useRouter();
const ionRouter = useIonRouter();
useBackButton(10, async () => {
  if (searchOpen.value) { searchOpen.value = false; return; }
  if (ionRouter.canGoBack()) { ionRouter.back(); return; }
  if (route.path === '/register' || route.path === '/mot-de-passe-oublie') {
    await router.replace('/login');
  } else if (route.path !== '/accueil' && route.path !== '/login') {
    await router.replace('/accueil');
  } else if (Capacitor.isNativePlatform()) {
    await App.exitApp();
  }
});
</script>
