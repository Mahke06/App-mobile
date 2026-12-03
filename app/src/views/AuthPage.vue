<template>
  <ion-page>
    <ion-content>
      <main class="auth-shell">
        <section class="auth-card" :aria-labelledby="`${formId}-title`">
          <p class="brand">Moodwall<span aria-hidden="true">●</span></p>
          <h1 :id="`${formId}-title`">{{ inscription ? 'Créer un compte' : 'Connexion' }}</h1>
          <p class="subtitle">{{ inscription ? 'Bienvenue sur Moodwall.' : 'Retrouve ton espace Moodwall.' }}</p>
          <form @submit.prevent="soumettre">
            <label v-if="inscription" :for="`${formId}-username`">Nom d’utilisateur</label>
            <input v-if="inscription" :id="`${formId}-username`" v-model="username" name="username" autocomplete="username" required maxlength="50" :disabled="occupe" />
            <label :for="`${formId}-email`">Adresse e-mail</label>
            <input :id="`${formId}-email`" v-model="email" type="email" name="email" autocomplete="email" required :disabled="occupe" />
            <label :for="`${formId}-password`">Mot de passe</label>
            <input :id="`${formId}-password`" v-model="password" type="password" name="password" :autocomplete="inscription ? 'new-password' : 'current-password'" required :minlength="inscription ? 6 : undefined" :disabled="occupe" />
            <template v-if="inscription">
              <label :for="`${formId}-confirmation`">Confirmer le mot de passe</label>
              <input :id="`${formId}-confirmation`" v-model="confirmation" type="password" name="confirmation" autocomplete="new-password" required minlength="6" :disabled="occupe" />
            </template>
            <p v-if="erreur" role="alert" class="error">{{ erreur }}</p>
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
import { IonPage, IonContent, IonButton, IonIcon } from '@ionic/vue';
import { logoGoogle } from 'ionicons/icons';
import { connexion, inscription as creerCompte, connexionGoogle, messageErreur } from '../services/auth';
const props = defineProps<{ inscription: boolean }>();
const router = useRouter();
const formId = computed(() => props.inscription ? 'register' : 'login');
const email = ref(''), password = ref(''), username = ref(''), confirmation = ref('');
const occupe = ref(false), erreur = ref('');
watch(() => props.inscription, () => { erreur.value = ''; password.value = ''; confirmation.value = ''; });
async function executer(action: () => Promise<unknown>) {
  if (occupe.value) return;
  erreur.value = ''; occupe.value = true;
  try { await action(); password.value = ''; confirmation.value = ''; await router.replace('/accueil'); }
  catch (error) { erreur.value = messageErreur(error); }
  finally { occupe.value = false; }
}
function soumettre() {
  if (props.inscription && (!username.value.trim() || password.value !== confirmation.value)) {
    erreur.value = !username.value.trim() ? 'Indique un nom d’utilisateur.' : 'Les mots de passe ne correspondent pas.';
    return;
  }
  void executer(() => props.inscription ? creerCompte(username.value, email.value, password.value) : connexion(email.value, password.value));
}
function google() { void executer(connexionGoogle); }
</script>
