<template>
  <WallLayout>
    <header class="identity">
      <div class="cover" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="identity-body">
        <span class="monogram" aria-hidden="true">{{ initiales }}</span>
        <p>Mon profil</p>
        <h1>{{ name || user?.displayName || 'Mon espace' }}</h1>
      </div>
    </header>

    <nav class="profile-nav" aria-label="Sections du profil">
      <router-link to="/profil" :aria-current-value="!account ? 'page' : 'false'">
        <ion-icon :icon="gridOutline" aria-hidden="true"/> Mes publications
      </router-link>
      <router-link to="/profil?section=compte" :aria-current-value="account ? 'page' : 'false'">
        <ion-icon :icon="settingsOutline" aria-hidden="true"/> Mon compte
      </router-link>
    </nav>

    <p v-if="error" role="alert">{{ error }}</p>
    <section v-if="account" aria-label="Mon compte" class="account panel">
      <h2>Informations du compte</h2>
      <p class="email-label">Adresse e-mail</p><p class="email">{{ user?.email }}</p>
      <form @submit.prevent="save">
        <label for="pseudo">Nom d’utilisateur</label>
        <input id="pseudo" v-model="draft" maxlength="50" autocomplete="nickname"
          required :disabled="!ready || busy" aria-describedby="name-help" @input="notice = ''">
        <small id="name-help">Ce nom apparaîtra sur tes prochaines publications.</small>
        <button class="pill" :disabled="busy || !ready || !draft.trim() || draft.trim() === name">
          {{ busy && ready ? 'Patiente…' : 'Enregistrer' }}
        </button>
        <p v-if="notice" role="status">{{ notice }}</p>
      </form>
      <div class="session"><button :disabled="busy" @click="logout">Se déconnecter</button></div>
    </section>

    <section v-else aria-labelledby="posts-title">
      <div class="section-head"><h2 id="posts-title">Mes publications</h2>
        <router-link v-if="mine.length" to="/publier">＋ Publier</router-link>
      </div>
      <p v-if="loadError" role="alert">{{ loadError }}</p>
      <p v-else-if="!loaded" role="status">Chargement des publications…</p>
      <div v-else-if="!mine.length" class="empty panel">
        <ion-icon :icon="createOutline" aria-hidden="true"/>
        <h3>Ta première publication</h3>
        <p>Elle apparaîtra ici une fois publiée.</p>
        <router-link class="pill" to="/publier">Écrire une publication</router-link>
      </div>
      <PostCard v-for="p in mine" :key="p.id" :post="p"
        :hearts="hearts.filter(h => h.post_id === p.id)" :count="comments.filter(c => c.post_id === p.id).length"/>
    </section>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonIcon } from '@ionic/vue';
import { createOutline, gridOutline, settingsOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import { useAction, useWall } from '../composables/useWall';
import { auth } from '../services/firebase';
import { assurerProfil, deconnexion } from '../services/auth';
import { monNom, changerNom } from '../services/moodwall';

const user = auth.currentUser;
const route = useRoute(), router = useRouter();
const account = computed(() => route.query.section === 'compte');
const { feed, hearts, comments, loaded, loadError } = useWall();
const { run, busy, error } = useAction();
const mine = computed(() => feed.value.filter(post => post.user_id === user?.uid));
const name = ref(''), draft = ref(''), notice = ref(''), ready = ref(false);
const initiales = computed(() => (name.value || user?.displayName || 'M').trim()
  .split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase('fr'));

onMounted(() => run(async () => {
  if (!user) return;
  await assurerProfil(user);
  name.value = await monNom();
  draft.value = name.value;
  ready.value = true;
}));

function save() {
  void run(async () => {
    const value = draft.value.trim();
    if (!user || !value) return;
    await changerNom(user.uid, value);
    name.value = value;
    draft.value = value;
    notice.value = 'Ton nom a été enregistré.';
  });
}

function logout() {
  void run(async () => {
    await deconnexion();
    await router.replace('/login');
  });
}
</script>

<style scoped>
.identity { overflow:hidden; background:white; border:1px solid #dfdad4; border-radius:24px; }
.cover { height:100px; background:#503689; position:relative; overflow:hidden; }
.cover i { position:absolute; width:65%; height:230px; right:-6%; top:-147px; border:24px solid #c9affa; border-radius:50%; transform:rotate(-24deg); }
.cover i:nth-child(2) { right:17%; top:-105px; border-color:#9375c7; }
.cover i:nth-child(3) { right:-17%; top:-85px; border-color:#f6c98e; }
.identity-body { position:relative; padding:36px 24px 22px; }
.monogram { position:absolute; left:24px; top:-42px; width:68px; height:68px; border:4px solid white; border-radius:22px; background:#e8def6; color:#4a3075; display:grid; place-items:center; font-size:1.6rem; font-weight:750; }
.identity-body p,.email-label { color:#63586d; font-size:.88rem; margin:0 0 4px; }
.identity-body h1 { margin:0; line-height:1.1; }
.profile-nav { display:flex; gap:4px; margin:18px 0 24px; border:1px solid #dcd5e4; background:#ede8f0; padding:4px; border-radius:16px; }
.profile-nav a { flex:1; display:flex; align-items:center; justify-content:center; gap:7px; text-align:center; text-decoration:none; min-height:44px; padding:4px; font-size:.9rem; border-radius:12px; color:#574a65; }
.profile-nav a[aria-current=page] { background:#fff; color:#452875; box-shadow:0 1px 4px #32214024; }
.section-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.section-head h2,.account h2 { margin:0; font-size:1.25rem; }
.empty { text-align:center; padding:32px 18px; }
.empty ion-icon { font-size:2rem; color:#634296; }
.empty h3 { margin:12px 0 4px; }
.empty p { margin:0 0 18px; }
.email-label { margin-top:22px; }
.email { margin:0; }
.account small { display:block; margin-top:8px; color:#63586d; }
.session { border-top:1px solid #e5dfe8; margin-top:24px; padding-top:12px; }
</style>
