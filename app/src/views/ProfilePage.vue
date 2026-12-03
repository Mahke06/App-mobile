<template>
  <WallLayout title="Profil">
    <ion-card class="identity">
      <div class="cover" aria-hidden="true"><i></i><i></i><i></i></div>
      <ion-card-content class="identity-body">
        <span class="monogram" aria-hidden="true">{{ initiales }}</span>
        <p>Mon profil</p>
        <h1>{{ name || user?.displayName || 'Mon espace' }}</h1>
      </ion-card-content>
    </ion-card>

    <ion-segment :value="account ? 'compte' : 'posts'" @ionChange="changeSection">
      <ion-segment-button value="posts"><ion-label>Publications</ion-label></ion-segment-button>
      <ion-segment-button value="compte"><ion-label>Compte</ion-label></ion-segment-button>
    </ion-segment>

    <ion-card v-if="account" class="account">
      <ion-card-content>
        <h2>Informations du compte</h2>
        <ion-note>Adresse e-mail</ion-note>
        <p class="email">{{ user?.email }}</p>
        <form @submit.prevent="save">
          <ion-input v-model="draft" fill="outline" label="Nom d’utilisateur" label-placement="floating"
            :maxlength="50" autocomplete="nickname" :disabled="!ready || busy"
            helper-text="Ce nom remplace aussi l’ancien sur tes publications et commentaires." />
          <ion-button expand="block" type="submit" :disabled="busy || !ready || !draft.trim() || draft.trim() === name">
            {{ busy && ready ? 'Patiente…' : 'Enregistrer' }}
          </ion-button>
        </form>
        <ion-button class="logout" expand="block" fill="outline" color="danger" :disabled="busy" @click="logout">
          Se déconnecter
        </ion-button>
      </ion-card-content>
    </ion-card>

    <template v-else>
      <div class="section-head">
        <h2>Mes publications</h2>
        <ion-button v-if="mine.length" size="small" router-link="/publier">＋ Publier</ion-button>
      </div>

      <div v-if="loadError" class="state" role="alert">
        <ion-icon :icon="cloudOfflineOutline" aria-hidden="true" />
        <p>{{ loadError }}</p>
        <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
      </div>
      <ion-card v-else-if="!loaded" class="skeleton" aria-hidden="true">
        <ion-card-content>
          <ion-skeleton-text :animated="true" style="width: 30%" />
          <ion-skeleton-text :animated="true" style="height: 22px" />
          <ion-skeleton-text :animated="true" style="width: 70%" />
        </ion-card-content>
      </ion-card>
      <div v-else-if="!mine.length" class="state">
        <ion-icon :icon="createOutline" aria-hidden="true" />
        <h3>Ta première publication</h3>
        <p>Elle apparaîtra ici une fois publiée.</p>
        <ion-button router-link="/publier">Écrire une publication</ion-button>
      </div>
      <PostCard v-for="p in mine" :key="p.id" :post="p"
        :hearts="hearts.filter(h => h.post_id === p.id)" :count="comments.filter(c => c.post_id === p.id).length" />
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonButton, IonCard, IonCardContent, IonIcon, IonInput, IonLabel, IonNote, IonSegment,
  IonSegmentButton, IonSkeletonText } from '@ionic/vue';
import { cloudOfflineOutline, createOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useWall } from '../composables/useWall';
import { auth } from '../services/firebase';
import { assurerProfil, deconnexion } from '../services/auth';
import { monNom, changerNom } from '../services/moodwall';

const user = auth.currentUser;
const route = useRoute(), router = useRouter();
const account = computed(() => route.query.section === 'compte');
const { feed, hearts, comments, loaded, loadError, retry } = useWall();
const { run, busy } = useAction();
const { toast, confirmer } = useFeedback();
const mine = computed(() => feed.value.filter(post => post.user_id === user?.uid));
const name = ref(''), draft = ref(''), ready = ref(false);
const initiales = computed(() => (name.value || user?.displayName || 'M').trim()
  .split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase('fr'));

onMounted(() => {
  void run(async () => {
    if (!user) return;
    await assurerProfil(user);
    name.value = await monNom();
    draft.value = name.value;
    ready.value = true;
  });
});

function changeSection(event: CustomEvent) {
  const value = (event.detail as { value?: string }).value;
  const target = value === 'compte' ? '/profil?section=compte' : '/profil';
  if (route.fullPath !== target) void router.replace(target);
}

function save() {
  void run(async () => {
    const value = draft.value.trim();
    if (!user || !value) return;
    await changerNom(user.uid, value);
    name.value = value;
    draft.value = value;
    void toast('Nom mis à jour sur tes publications et commentaires.', 'success');
  });
}

async function logout() {
  if (!(await confirmer('Tu devras te reconnecter pour revenir sur Moodwall.', 'Se déconnecter ?', 'Se déconnecter'))) return;
  void run(async () => {
    await deconnexion();
    await router.replace('/login');
  });
}
</script>

<style scoped>
.identity { margin: 0 0 16px; overflow: hidden; border: 1px solid var(--mw-border); border-radius: 24px; box-shadow: var(--mw-shadow); }
.cover { position: relative; height: 96px; overflow: hidden; background: var(--mw-primary); }
.cover i { position: absolute; top: -150px; right: -6%; width: 65%; height: 230px; border: 24px solid #c9affa; border-radius: 50%; transform: rotate(-24deg); }
.cover i:nth-child(2) { top: -108px; right: 17%; border-color: #9375c7; }
.cover i:nth-child(3) { top: -88px; right: -17%; border-color: #f6c98e; }
.identity-body { position: relative; padding: 36px 20px 18px; }
.monogram { position: absolute; top: -42px; left: 20px; display: grid; place-items: center; width: 68px; height: 68px; border: 4px solid var(--mw-surface); border-radius: 22px; background: var(--mw-primary-soft); color: var(--mw-primary-strong); font-size: 1.5rem; font-weight: 750; }
.identity-body p { margin: 0 0 4px; color: var(--mw-text-muted); font-size: 0.88rem; }
.identity-body h1 { margin: 0; line-height: 1.1; }
ion-segment { --background: var(--mw-surface-muted); margin-bottom: 20px; padding: 4px; border-radius: 14px; }
ion-segment-button { min-height: 44px; }
.account h2 { margin: 0 0 12px; font-size: 1.2rem; }
.email { margin: 2px 0 8px; font-weight: 600; }
.account ion-input { margin-top: 18px; --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.account form ion-button { margin-top: 18px; min-height: 46px; }
.logout { margin-top: 28px; min-height: 46px; }
.section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.section-head ion-button { min-height: 44px; }
.section-head h2 { margin: 0; font-size: 1.25rem; }
.state { padding: 40px 16px; text-align: center; color: var(--mw-text-muted); }
.state ion-icon { font-size: 2.2rem; color: var(--mw-primary); }
.state h3 { margin: 12px 0 4px; color: var(--mw-text); }
.state p { margin: 0 0 16px; line-height: 1.5; }
.state ion-button { min-height: 44px; }
.skeleton { margin: 14px 0; border-radius: var(--mw-radius); box-shadow: none; }
.skeleton ion-skeleton-text { margin: 8px 0; border-radius: 6px; }
</style>
