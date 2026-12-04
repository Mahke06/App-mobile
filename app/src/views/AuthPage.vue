<template>
  <ion-page class="mw-page">
    <ion-content :fullscreen="true">
      <main class="auth-shell" data-page-content>
        <section class="auth-card" :aria-labelledby="`${formId}-title`">
          <p class="brand"><img src="/favicon.svg" width="42" height="42" alt="" />Moodwall</p>
          <h1 :id="`${formId}-title`">{{ inscription ? 'Créer un compte' : 'Connexion' }}</h1>
          <p class="subtitle">{{ inscription ? 'Quelques mots suffisent pour commencer une histoire.' : 'Partage un moment. Retrouve ta communauté.' }}</p>

          <p v-if="error" class="inline-error" role="alert">{{ error }}</p>
          <form @submit.prevent="soumettre">
            <ion-input v-if="inscription" v-model="username" fill="outline" label="Nom d’utilisateur"
              label-placement="floating" autocomplete="username" required :maxlength="50" :disabled="occupe" />
            <ion-input v-model="email" type="email" fill="outline" label="Adresse e-mail"
              label-placement="floating" autocomplete="email" required :disabled="occupe" />
            <ion-input v-model="password" type="password" fill="outline" label="Mot de passe"
              label-placement="floating" :autocomplete="inscription ? 'new-password' : 'current-password'"
              required :minlength="inscription ? 6 : undefined" :disabled="occupe">
              <ion-input-password-toggle slot="end" />
            </ion-input>
            <ion-input v-if="inscription" v-model="confirmation" type="password" fill="outline"
              label="Confirmer le mot de passe" label-placement="floating" autocomplete="new-password"
              required :minlength="6" :disabled="occupe">
              <ion-input-password-toggle slot="end" />
            </ion-input>
            <router-link v-if="!inscription && !occupe" class="forgot" to="/mot-de-passe-oublie">Mot de passe oublié ?</router-link>
            <ion-button expand="block" type="submit" :disabled="occupe">
              {{ occupe ? 'Patiente…' : inscription ? 'S’inscrire' : 'Se connecter' }}
            </ion-button>
          </form>

          <div class="separator">ou</div>

          <ion-button expand="block" fill="outline" :disabled="occupe" @click="google">
            <ion-icon :icon="logoGoogle" slot="start" /> Continuer avec Google
          </ion-button>

          <p class="switch">{{ inscription ? 'Déjà un compte ?' : 'Pas encore de compte ?' }}
            <router-link v-if="!occupe" :to="inscription ? '/login' : '/register'">{{ inscription ? 'Se connecter' : 'S’inscrire' }}</router-link>
          </p>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonIcon } from '@ionic/vue';
import { logoGoogle } from 'ionicons/icons';
import { connexion, inscription as creerCompte, connexionGoogle, messageErreur } from '../services/auth';
import { useFeedback } from '../composables/useFeedback';

const props = defineProps<{ inscription: boolean }>();
const router = useRouter();
const { toast } = useFeedback();
const formId = computed(() => props.inscription ? 'register' : 'login');
const email = ref(''), password = ref(''), username = ref(''), confirmation = ref('');
const occupe = ref(false), error = ref('');

watch(() => props.inscription, () => {
  password.value = '';
  confirmation.value = '';
  error.value = '';
});

async function executer(action: () => Promise<unknown>) {
  if (occupe.value) return;
  occupe.value = true;
  error.value = '';

  try {
    await action();
    password.value = '';
    confirmation.value = '';
    await router.replace('/accueil');
  } catch (failure) {
    error.value = messageErreur(failure);
  } finally {
    occupe.value = false;
  }
}

function soumettre() {
  if (props.inscription && !username.value.trim()) return void toast('Indique un nom d’utilisateur.', 'danger');
  if (props.inscription && password.value !== confirmation.value) return void toast('Les mots de passe ne correspondent pas.', 'danger');
  void executer(() => props.inscription ? creerCompte(username.value, email.value, password.value) : connexion(email.value, password.value));
}

function google() {
  void executer(connexionGoogle);
}
</script>

<style scoped>
ion-content { --background: var(--mw-bg); }
.auth-shell { min-height: 100%; display: grid; place-items: center; padding: max(30px, var(--ion-safe-area-top)) 20px max(30px, var(--ion-safe-area-bottom)); }
.auth-card { width: 100%; max-width: 440px; padding: 32px 28px; background: var(--mw-surface); border: 1px solid var(--mw-border); border-radius: 28px; box-shadow: var(--mw-shadow); }
.brand { display: flex; align-items: center; gap: 10px; margin: 0 0 26px; font-size: 2rem; font-weight: 800; letter-spacing: -0.06em; }
h1 { margin: 0 0 8px; font-size: 1.6rem; font-weight: 700; }
.subtitle, .switch { margin: 0; color: var(--mw-text-muted); line-height: 1.6; }
form { margin-top: 24px; }
ion-input { margin-top: 14px; --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
ion-button { margin-top: 20px; min-height: 46px; --border-radius: var(--mw-radius-sm); text-transform: none; letter-spacing: 0; }
.separator { display: flex; align-items: center; gap: 16px; margin: 22px 0 0; color: var(--mw-text-muted); }
.separator::before, .separator::after { content: ''; height: 1px; flex: 1; background: var(--mw-border); }
.switch { margin-top: 24px; text-align: center; font-size: 0.9rem; }
a { color: var(--mw-primary); font-weight: 600; }
.forgot { display: block; width: fit-content; margin: 12px 0 0 auto; padding: 10px 0; font-size: 0.85rem; text-decoration: none; }
@media (max-width: 380px) { .auth-card { padding: 24px 18px; } .auth-shell { padding-inline: 12px; } }
</style>
