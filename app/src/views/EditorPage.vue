<template><WallLayout><router-link :to="id ? '/publication/'+id : '/accueil'">← Retour</router-link>
<h1>{{ id ? 'Modifier la publication' : 'Nouvelle publication' }}</h1>
<p v-if="error" role="alert">{{ error }}</p>
<form v-if="ready" class="panel" @submit.prevent="save">
<label for="title">Titre</label><input id="title" v-model="title" required maxlength="255" :disabled="busy" aria-describedby="title-count">
<small id="title-count">{{ title.length }} / 255 caractères</small>
<label for="content">Message</label><textarea id="content" v-model="content" rows="8" required maxlength="100000" :disabled="busy"/>
<button class="pill" :disabled="busy">{{ busy ? 'Enregistrement…' : id ? 'Enregistrer' : 'Publier' }}</button>
</form>
<div v-if="id && ready" class="danger-zone"><button v-if="!confirm" @click="confirm=true">Supprimer la publication</button>
<template v-else><p>Supprimer définitivement le contenu de cette publication ?</p><button @click="confirm=false">Annuler</button><button :disabled="busy" @click="remove">Confirmer la suppression</button></template></div>
</WallLayout></template>
<script setup lang="ts">
import { ref,onMounted } from 'vue';
import { useRouter } from 'vue-router';
import WallLayout from '../components/WallLayout.vue';
import { useAction } from '../composables/useWall';
import { auth } from '../services/firebase';
import { lirePost,creerPost,modifierPost,retirerPost } from '../services/moodwall';
const {id}=defineProps<{id?:string}>();
const router=useRouter(), {busy,error,run}=useAction();
const title=ref(''),content=ref(''),ready=ref(!id),confirm=ref(false);
onMounted(() => { if(id) void run(async()=>{
  const p=await lirePost(id);
  if(!p || p.supprime || p.user_id!==auth.currentUser?.uid) throw new Error('Cette publication ne peut pas être modifiée.');
  title.value=p.title || ''; content.value=p.content || ''; ready.value=true;
}); });
function save(){void run(async()=>{
  const t=title.value.trim(), c=content.value.trim();
  if(!t || !c) throw new Error('Renseigne un titre et un message contenant du texte.');
  let target=id;
  if(target) await modifierPost(target,t,c);
  else target=(await creerPost(t,c)).id;
  await router.replace('/publication/'+target);
});}
function remove(){if(id) void run(async()=>{await retirerPost(id); await router.replace('/accueil');});}
</script>
