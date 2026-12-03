<template><WallLayout><router-link to="/accueil">← Fil</router-link>
<p v-if="loadError || error" role="alert">{{ loadError || error }}</p>
<template v-if="post"><PostCard :post="post" :count="thread.length" :hearts="hearts.filter(h=>h.post_id===id)" detail/>
<h1>Discussion</h1>
<p v-if="!thread.length">Lance la discussion avec un premier commentaire.</p>
<div v-for="c in thread" :key="c.id" class="panel"><b>{{ c.auteur || 'Membre' }}</b><p class="body-text">{{ c.content }}</p>
<template v-if="c.user_id===auth.currentUser?.uid">
<button @click="edit=c.id; draft=c.content || ''; deleting=''">Modifier</button>
<button @click="deleting=c.id; edit=''">Supprimer</button>
<form v-if="edit===c.id" @submit.prevent="saveComment(c.id)"><label for="edit">Modifier le commentaire</label><textarea id="edit" v-model="draft" required maxlength="100000" :disabled="busy"/><button :disabled="busy">Enregistrer</button><button type="button" @click="edit=''">Annuler</button></form>
<div v-if="deleting===c.id"><p>Supprimer ce commentaire ?</p><button @click="deleting=''">Annuler</button><button :disabled="busy" @click="run(()=>retirer('comments',c.id))">Confirmer</button></div>
</template></div>
<form class="panel" @submit.prevent="saveComment()"><label for="reply">Ton commentaire</label><textarea id="reply" v-model="reply" rows="3" required maxlength="100000" :disabled="busy"/><button class="pill" :disabled="busy">Commenter</button></form>
</template><p v-else>{{ loaded ? 'Publication introuvable ou supprimée.' : 'Chargement…' }}</p>
</WallLayout></template>
<script setup lang="ts">
import {computed,ref} from 'vue';
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import {useAction,useWall} from '../composables/useWall';
import {auth} from '../services/firebase';
import {creerCommentaire,modifierCommentaire,retirer} from '../services/moodwall';
const {id}=defineProps<{id:string}>();
const {feed,comments,hearts,loaded,loadError}=useWall(),{busy,error,run}=useAction();
const post=computed(()=>feed.value.find(p=>p.id===id)),thread=computed(()=>comments.value.filter(c=>c.post_id===id));
const reply=ref(''),draft=ref(''),edit=ref(''),deleting=ref('');
function saveComment(commentId?:string){void run(async()=>{
  const text=(commentId ? draft.value : reply.value).trim();
  if(!text) throw new Error('Écris un commentaire avant de l’envoyer.');
  if(commentId){await modifierCommentaire(commentId,text); edit.value='';}
  else {await creerCommentaire(id,text); reply.value='';}
});}
</script>
