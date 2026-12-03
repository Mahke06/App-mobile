<template><WallLayout><div class="hero"><h1>Le fil</h1><router-link class="pill" to="/publier">＋ Publier</router-link></div>
  <p v-if="loadError" role="alert">{{ loadError }}</p><p v-else-if="!loaded">Chargement du fil…</p>
  <p v-else-if="!feed.length" class="panel">Le fil est vide. Partage la première publication.</p>
  <PostCard v-for="p in feed" :key="p.id" :post="p" :hearts="hearts.filter(h=>h.post_id===p.id)" :count="comments.filter(c=>c.post_id===p.id).length"/>
</WallLayout></template>
<script setup lang="ts">
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import { useWall } from '../composables/useWall';
import { assurerProfil } from '../services/auth';
import { auth } from '../services/firebase';
import { messageErreur } from '../services/auth';
const {feed,loaded,loadError,comments,hearts}=useWall();
if(auth.currentUser) assurerProfil(auth.currentUser).catch(e=>loadError.value=messageErreur(e));
</script>
