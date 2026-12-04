<template>
  <WallLayout title="Paramètres" back="/profil">
    <section class="page-intro"><p class="eyebrow">À TA FAÇON</p><h1>Ton espace, tes préférences.</h1><p>Personnalise ton profil et ton confort de lecture.</p></section>
    <section class="settings-card">
      <div class="settings-title"><ion-icon :icon="personOutline" /><h2>Mon profil</h2></div>
      <div class="profile-preview"><MemberAvatar :name="draft || name" large /><div><b>{{ draft || name || 'Mon profil' }}</b><p>Ton avatar reprend la première lettre de ton pseudo.</p></div></div>
      <form @submit.prevent="save">
        <ion-input v-model="draft" fill="outline" label="Pseudonyme" label-placement="floating" :maxlength="50" autocomplete="nickname" :disabled="!ready || busy" helper-text="Ce nom s’affiche aussi sur tes publications et commentaires." required />
        <ion-textarea v-model="bio" fill="outline" label="Quelques mots sur toi" label-placement="floating" :maxlength="160" :counter="true" :rows="3" auto-grow helper-text="Cette note personnelle reste sur cet appareil et n’est pas visible par les autres membres." />
        <p v-if="error" class="inline-error" role="alert">{{ error }}</p>
        <ion-button expand="block" type="submit" :disabled="busy || !ready || !draft.trim()">{{ busy ? 'Enregistrement…' : 'Enregistrer le profil' }}</ion-button>
      </form>
      <ion-button v-if="!ready && !busy" fill="clear" @click="load">Réessayer le chargement</ion-button>
    </section>
    <section class="settings-card">
      <div class="settings-title"><ion-icon :icon="colorPaletteOutline" /><h2>Apparence</h2></div>
      <p class="setting-description">Choisis l’ambiance qui te convient. Ce choix est conservé sur cet appareil.</p>
      <ion-radio-group v-model="theme" class="theme-options" aria-label="Thème de l’application">
        <ion-radio value="light" label-placement="end">Clair</ion-radio>
        <ion-radio value="dark" label-placement="end">Sombre</ion-radio>
        <ion-radio value="system" label-placement="end">Système</ion-radio>
      </ion-radio-group>
    </section>
    <section class="settings-card">
      <div class="settings-title"><ion-icon :icon="shieldCheckmarkOutline" /><h2>Compte et données</h2></div>
      <p class="account-email">{{ utilisateurConnecte?.email }}</p>
      <p class="setting-description">Tes favoris, ta note de profil et ton brouillon restent sur cet appareil. Tes publications, commentaires et réactions sont partagés avec la communauté.</p>
      <p v-if="!persistent" class="inline-error" role="status">Le stockage local est indisponible. Tes changements locaux seront gardés seulement pendant cette session.</p>
      <ion-button expand="block" fill="outline" router-link="/aide"><ion-icon slot="start" :icon="helpCircleOutline" />Aide et à propos</ion-button>
      <ion-button expand="block" fill="clear" color="danger" :disabled="busy" @click="logout"><ion-icon slot="start" :icon="logOutOutline" />Se déconnecter</ion-button>
    </section>
  </WallLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonIcon, IonInput, IonTextarea, IonRadio, IonRadioGroup, onIonViewWillEnter } from '@ionic/vue';
import { colorPaletteOutline, helpCircleOutline, logOutOutline, personOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useLocalAccount } from '../composables/useLocalAccount';
import { useAppearance } from '../composables/useAppearance';
import { useMemberName } from '../composables/useMemberName';
import { assurerProfil, deconnexion, utilisateurConnecte } from '../services/auth';
import { monNom, changerNom } from '../services/moodwall';
const router = useRouter();
const { run, busy, error } = useAction();
const { toast, confirmer } = useFeedback();
const local = useLocalAccount();
const { persistent } = local;
const { theme } = useAppearance();
const { name } = useMemberName();
const draft = ref(''), bio = ref(''), ready = ref(false);
function load() {
  ready.value = false;
  bio.value = local.bio.value;
  void run(async () => {
    const user = utilisateurConnecte.value;
    if (!user) return;
    await assurerProfil(user);
    name.value = await monNom();
    draft.value = name.value;
    ready.value = true;
  });
}
onIonViewWillEnter(load);
function save() {
  void run(async () => {
    const user = utilisateurConnecte.value, value = draft.value.trim();
    if (!user || !value) return;
    if (value !== name.value) await changerNom(user.uid, value);
    name.value = value;
    draft.value = value;
    local.bio.value = bio.value.trim();
    void toast(persistent.value ? 'Profil enregistré.' : 'Profil enregistré. La note personnelle reste disponible pendant cette session.', 'success');
  });
}
async function logout() {
  if (!(await confirmer('Tu pourras retrouver ton espace en te reconnectant.', 'Se déconnecter ?', 'Se déconnecter'))) return;
  void run(async () => { await deconnexion(); await router.replace('/login'); });
}
</script>

<style scoped>
.settings-card { padding: 22px 20px; margin-bottom: 20px; background: var(--mw-surface); border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: var(--mw-shadow); }
.settings-title { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; }
.settings-title ion-icon { color: var(--mw-primary); font-size: 1.3rem; }
.settings-title h2 { margin: 0; font-size: 1.1rem; }
.profile-preview { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
.profile-preview > div { min-width: 0; overflow-wrap: anywhere; }
.profile-preview p { color: var(--mw-text-muted); line-height: 1.5; margin: 6px 0 0; font-size: 0.85rem; }
form ion-input, form ion-textarea { margin: 18px 0; }
.setting-description { color: var(--mw-text-muted); font-size: 0.9rem; line-height: 1.65; }
.theme-options { display: flex; flex-wrap: wrap; gap: 12px 24px; }
.theme-options ion-radio { min-height: 44px; }
.account-email { font-weight: 650; overflow-wrap: anywhere; }
</style>
