<template>
  <ion-card v-for="n in count" :key="n" class="skeleton" aria-hidden="true">
    <ion-card-content>
      <ion-skeleton-text :animated="true" style="width: 32%" />
      <ion-skeleton-text :animated="true" style="width: 92%; height: 24px" />
      <ion-skeleton-text :animated="true" />
      <ion-skeleton-text :animated="true" style="width: 64%" />
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { IonCard, IonCardContent, IonSkeletonText } from '@ionic/vue';

withDefaults(defineProps<{ count?: number }>(), { count: 1 });
</script>

<style scoped>
.skeleton { margin: 14px 0; border-radius: var(--mw-radius); box-shadow: none; }
.skeleton ion-skeleton-text { margin: 8px 0; border-radius: 6px; }
</style>
