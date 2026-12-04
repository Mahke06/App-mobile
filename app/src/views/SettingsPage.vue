<template>
  <WallLayout title="Paramètres" back="/profil">
    <section class="settings-section">
      <h2>Profil</h2>
      <WallSkeleton v-if="!ready && busy" />
      <form v-else @submit.prevent="save">
        <div class="avatar-picker">
          <MemberAvatar :name="draft || name" :src="avatarDraft" large />
          <input ref="avatarPicker" hidden type="file" accept="image/jpeg,image/png,image/webp" @change="pickAvatar" />
          <ion-button type="button" fill="clear" :disabled="busy" @click="avatarPicker?.click()">Importer une photo</ion-button>
          <ion-button v-if="avatarDraft" type="button" fill="clear" :disabled="busy" @click="avatarDraft = ''">Retirer</ion-button>
        </div>
        <p v-if="avatarError" class="inline-error" role="alert">{{ avatarError }}</p>
        <ion-input v-model="draft" fill="outline" label="Pseudonyme" label-placement="floating" :maxlength="50" autocomplete="nickname" :disabled="!ready || busy" required />
        <ion-textarea v-model="bio" fill="outline" label="Bio" label-placement="floating" :maxlength="160" :counter="true" :rows="2" auto-grow helper-text="Visible par les membres sur ton profil." />
        <p v-if="error" class="inline-error" role="alert">{{ error }}</p>
        <ion-button expand="block" type="submit" :disabled="busy || !ready || !draft.trim()">{{ busy ? 'Enregistrement…' : 'Enregistrer' }}</ion-button>
      </form>
      <ion-button v-if="!ready && !busy" fill="clear" @click="load">Réessayer</ion-button>
    </section>
    <section class="settings-section" aria-labelledby="password-heading">
      <h2 id="password-heading">{{ hasPassword ? 'Modifier le mot de passe' : 'Définir un mot de passe' }}</h2>
      <form @submit.prevent="savePassword">
        <ion-input v-if="hasPassword" v-model="oldPassword" type="password" fill="outline"
          label="Mot de passe actuel" label-placement="floating" autocomplete="current-password"
          required :disabled="busy"><ion-input-password-toggle slot="end" /></ion-input>
        <ion-input v-model="newPassword" type="password" fill="outline"
          label="Nouveau mot de passe" label-placement="floating" autocomplete="new-password"
          required :minlength="6" :disabled="busy"><ion-input-password-toggle slot="end" /></ion-input>
        <ion-input v-model="passwordConfirmation" type="password" fill="outline"
          label="Confirmer le nouveau mot de passe" label-placement="floating" autocomplete="new-password"
          required :minlength="6" :disabled="busy"><ion-input-password-toggle slot="end" /></ion-input>
        <p v-if="!hasPassword" class="password-note">Confirme ton compte Google pour ajouter un mot de passe Moodwall.</p>
        <p v-if="passwordError" class="inline-error" role="alert">{{ passwordError }}</p>
        <ion-button type="submit" :disabled="busy || !newPassword || !passwordConfirmation || (hasPassword && !oldPassword)">
          <ion-spinner v-if="passwordBusy" slot="start" name="crescent" />
          {{ passwordBusy ? 'Enregistrement…' : 'Enregistrer le mot de passe' }}
        </ion-button>
      </form>
    </section>
    <section class="settings-section">
      <h2>Apparence</h2>
      <ion-radio-group v-model="theme" class="theme-options" aria-label="Thème de l’application">
        <ion-radio value="light" label-placement="end">Clair</ion-radio>
        <ion-radio value="dark" label-placement="end">Sombre</ion-radio>
        <ion-radio value="system" label-placement="end">Système</ion-radio>
      </ion-radio-group>
    </section>
    <section class="settings-section">
      <h2>Compte</h2>
      <p class="account-email">{{ utilisateurConnecte?.email }}</p>
      <p v-if="!persistent" class="inline-error" role="status">Le stockage local est indisponible. Tes changements locaux seront gardés seulement pendant cette session.</p>
      <ion-button expand="block" fill="outline" router-link="/aide"><ion-icon slot="start" :icon="helpCircleOutline" />Aide et à propos</ion-button>
      <ion-button expand="block" fill="clear" color="danger" :disabled="busy" @click="logout"><ion-icon slot="start" :icon="logOutOutline" />Se déconnecter</ion-button>
    </section>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonButton, IonSpinner, IonInputPasswordToggle, IonIcon, IonInput, IonTextarea, IonRadio, IonRadioGroup, onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue';
import { helpCircleOutline, logOutOutline } from 'ionicons/icons';
import MemberAvatar from '../components/MemberAvatar.vue';
import { prepareAvatar } from '../utils/cover';
import { auth, db } from '../services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import WallSkeleton from '../components/WallSkeleton.vue';
import WallLayout from '../components/WallLayout.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useLocalAccount } from '../composables/useLocalAccount';
import { useAppearance } from '../composables/useAppearance';
import { useMemberName } from '../composables/useMemberName';
import { enregistrerMotDePasse, assurerProfil, deconnexion, utilisateurConnecte } from '../services/auth';
import { monNom, enregistrerProfil } from '../services/moodwall';
const router = useRouter();
const { run, busy: profileBusy, error } = useAction();
const { run: runPassword, busy: passwordBusy, error: passwordError } = useAction();
const avatarPreparing = ref(false), avatarDraft = ref(''), avatarError = ref('');
const avatarPicker = ref<HTMLInputElement>();
const busy = computed(() => profileBusy.value || passwordBusy.value || avatarPreparing.value);
const oldPassword = ref(''), newPassword = ref(''), passwordConfirmation = ref('');
const hasPassword = computed(() => utilisateurConnecte.value?.providerData.some(provider => provider.providerId === 'password') ?? false);

function clearPasswords() {
  oldPassword.value = '';
  newPassword.value = '';
  passwordConfirmation.value = '';
  passwordError.value = '';
}
watch(() => utilisateurConnecte.value?.uid, clearPasswords);
onIonViewWillLeave(clearPasswords);

async function savePassword() {
  if (busy.value) return;
  const wasLinked = hasPassword.value;
  const ok = await runPassword(() => enregistrerMotDePasse(oldPassword.value, newPassword.value, passwordConfirmation.value));
  if (ok) {
    clearPasswords();
    await toast(wasLinked ? 'Mot de passe modifié.' : 'Mot de passe ajouté. Tu peux aussi te connecter par e-mail.', 'success');
  }
}
const { toast, confirmer } = useFeedback();
const local = useLocalAccount();
const { persistent } = local;
const { theme } = useAppearance();
const { name } = useMemberName();
async function pickAvatar(event: Event) {
  const input = event.target as HTMLInputElement, file = input.files?.[0];
  input.value = '';
  if (!file || busy.value) return;
  const uid = auth.currentUser?.uid;
  avatarPreparing.value = true; avatarError.value = '';
  try {
    const value = await prepareAvatar(file);
    if (uid === auth.currentUser?.uid) avatarDraft.value = value;
  } catch (e) { avatarError.value = e instanceof Error ? e.message : 'Photo illisible.'; }
  finally { avatarPreparing.value = false; }
}
const draft = ref(''), bio = ref(''), ready = ref(false);
async function load() {
  clearPasswords();
  ready.value = false;
  bio.value = local.bio.value;
  await run(async () => {
    const user = utilisateurConnecte.value;
    if (!user) return;
    await assurerProfil(user);
    name.value = await monNom();
    const profile = (await getDoc(doc(db, 'users', user.uid))).data();
    avatarDraft.value = profile?.avatar || '';
    bio.value = profile?.bio ?? local.bio.value;
    draft.value = name.value;
    ready.value = true;
  });
}
onIonViewWillEnter(load);
function save() {
  if (busy.value) return;
  void run(async () => {
    const user = utilisateurConnecte.value, value = draft.value.trim();
    if (!user || !value) return;
    await enregistrerProfil(user.uid, value, avatarDraft.value, bio.value.trim());
    name.value = value;
    draft.value = value;
    local.bio.value = '';
    void toast('Profil enregistré.', 'success');
  });
}
async function logout() {
  if (!(await confirmer('Tu pourras retrouver ton espace en te reconnectant.', 'Se déconnecter ?', 'Se déconnecter'))) return;
  void run(async () => { await deconnexion(); await router.replace('/login'); });
}
</script>

<style scoped>
.avatar-picker { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.settings-section { padding: 14px 0; }
.settings-section + .avatar-picker { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.settings-section { border-top: 1px solid var(--mw-border); }
.settings-section h2 { margin: 0 0 10px; font-size: 1rem; }
form { display: grid; gap: 12px; }
form ion-button { justify-self: start; margin: 0; }
.theme-options { display: flex; flex-wrap: wrap; gap: 4px 20px; }
.theme-options ion-radio { min-height: 44px; }
.account-email { color: var(--mw-text-muted); font-size: .9rem; overflow-wrap: anywhere; }
.account-email { margin: 0; }
.password-note { margin: 0; color: var(--mw-text-muted); font-size: .85rem; line-height: 1.5; }
form ion-spinner { width: 18px; height: 18px; }
</style>
