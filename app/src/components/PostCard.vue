<template><article class="post">
  <div class="byline"><span class="avatar">{{ (post.auteur || 'M')[0] }}</span><b>{{ post.auteur || 'Membre' }}</b>
    <small>{{ post.created_at?.toDate().toLocaleDateString('fr-FR') }}</small></div>
  <h2><router-link :to="url">{{ post.title }}</router-link></h2>
  <p :class="['body-text',{ excerpt: !detail }]">{{ post.content }}</p>
  <footer><button :aria-pressed="!!mine" aria-label="J’aime" :disabled="busy" @click="toggle">{{ mine ? '♥' : '♡' }} {{ hearts.length }}</button>
    <router-link :to="url">{{ count }} commentaire{{ count > 1 ? 's' : '' }}</router-link>
    <router-link v-if="post.user_id === auth.currentUser?.uid" :to="url+'/modifier'">Modifier</router-link></footer>
  <p v-if="error" role="alert">{{ error }}</p>
</article></template>
<script setup lang="ts">
import { computed } from 'vue';
import { auth } from '../services/firebase';
import { creerReaction, retirer, type Entree } from '../services/moodwall';
import { useAction } from '../composables/useWall';
const props = defineProps<{post:Entree;hearts:Entree[];count:number;detail?:boolean}>();
const url = computed(() => '/publication/'+props.post.id);
const mine = computed(() => props.hearts.find(h => h.user_id === auth.currentUser?.uid));
const {busy,error,run} = useAction();
function toggle() { const heart = mine.value; void run(() => heart ? retirer('reactions',heart.id) : creerReaction(props.post.id)); }
</script>
