<template>
  <ion-page><ion-content><div class="wall-shell">
    <header class="mast"><router-link to="/accueil" class="logo">Moodwall<span>●</span></router-link></header>
    <main class="sheet"><slot /></main>
    <nav class="dock" aria-label="Navigation principale">
      <router-link to="/accueil"><ion-icon :icon="albumsOutline"/>Fil</router-link>
      <router-link to="/publier"><ion-icon :icon="createOutline"/>Écrire</router-link>
      <router-link to="/profil"><ion-icon :icon="personCircleOutline"/>Profil</router-link>
    </nav>
  </div></ion-content></ion-page>
</template>
<script setup lang="ts">
import { IonPage,IonContent,IonIcon } from '@ionic/vue';
import { albumsOutline,createOutline,personCircleOutline } from 'ionicons/icons';
</script>
