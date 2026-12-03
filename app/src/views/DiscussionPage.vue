<template>
  <WallLayout title="Discussion" back="/accueil">
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline"
      title="Connexion interrompue" :message="loadError">
      <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </WallState>

    <div v-else-if="!loaded" class="loading" role="status">
      <ion-spinner name="crescent" />
      <p>Chargement de la discussion…</p>
    </div>

    <WallState v-else-if="!post" :icon="alertCircleOutline"
      title="Publication introuvable" message="Elle a peut-être été supprimée.">
      <ion-button router-link="/accueil">Retour au fil</ion-button>
    </WallState>

    <template v-else>
      <PostCard :post="post" :count="thread.length" :hearts="reactionsDuPost(id)" detail />

      <h2 class="comments-title">{{ thread.length }} commentaire{{ thread.length > 1 ? 's' : '' }}</h2>
      <ion-card v-if="!thread.length" class="empty">
        <ion-card-content>Lance la discussion avec un premier commentaire.</ion-card-content>
      </ion-card>

      <ion-card v-for="c in thread" :key="c.id" class="comment">
        <ion-card-content>
          <div class="comment-head">
            <ion-avatar class="avatar" aria-hidden="true">{{ initiale(c.auteur) }}</ion-avatar>
            <div class="who">
              <b>{{ c.auteur || 'Membre' }}</b>
              <ion-note :title="formatDateTime(c.created_at)">{{ formatRelative(c.created_at) }}</ion-note>
            </div>
          </div>
          <p class="body-text">{{ c.content }}</p>
          <ion-note v-if="modifie(c)" class="modified" :title="formatDateTime(c.updated_at)">{{ modifie(c) }}</ion-note>

          <template v-if="c.user_id === auth.currentUser?.uid">
            <div v-if="edit !== c.id" class="comment-actions">
              <ion-button size="small" fill="clear" :disabled="enCours('delete:' + c.id)" @click="startEdit(c)">Modifier</ion-button>
              <ion-button size="small" fill="clear" color="danger" :disabled="enCours('delete:' + c.id)" @click="supprimer(c.id)">Supprimer</ion-button>
            </div>
            <form v-else @submit.prevent="saveComment(c.id)">
              <ion-textarea v-model="draft" fill="outline" label="Modifier le commentaire" label-placement="floating"
                auto-grow :disabled="enCours('edit:' + c.id)" />
              <div class="form-actions">
                <ion-button size="small" type="submit" :disabled="enCours('edit:' + c.id)">
                  {{ enCours('edit:' + c.id) ? 'Enregistrement…' : 'Enregistrer' }}
                </ion-button>
                <ion-button size="small" fill="clear" type="button" :disabled="enCours('edit:' + c.id)" @click="edit = ''">Annuler</ion-button>
              </div>
            </form>
          </template>
        </ion-card-content>
      </ion-card>

    </template>

    <template #footer>
      <ion-footer v-if="post" class="composer">
        <ion-toolbar>
          <form class="composer-form" @submit.prevent="saveComment()">
            <ion-textarea v-model="reply" class="composer-input" fill="solid" :rows="1" auto-grow
              required :maxlength="100000" :disabled="enCours('reply')"
              placeholder="Écris un commentaire…" aria-label="Ton commentaire" />
            <ion-button type="submit" class="send" :disabled="enCours('reply') || !reply.trim()"
              aria-label="Envoyer le commentaire">
              <ion-icon :icon="paperPlaneOutline" />
            </ion-button>
          </form>
        </ion-toolbar>
      </ion-footer>
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonAvatar, IonButton, IonCard, IonCardContent, IonFooter, IonIcon, IonNote, IonSpinner,
  IonTextarea, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { alertCircleOutline, cloudOfflineOutline, paperPlaneOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallState from '../components/WallState.vue';
import PostCard from '../components/PostCard.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useWall } from '../composables/useWall';
import { auth } from '../services/firebase';
import { creerCommentaire, modifierCommentaire, retirer } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { formatDateTime, formatModification, formatRelative } from '../utils/format';

const { id } = defineProps<{ id: string }>();
const { feed, loaded, loadError, retry, reactionsDuPost, commentairesDuPost } = useWall();
const { run, enCours } = useAction();
const { toast, confirmer } = useFeedback();
const post = computed(() => feed.value.find(p => p.id === id));
const thread = computed(() => commentairesDuPost(id));
const reply = ref(''), draft = ref(''), edit = ref('');

const modifie = (c: Entree) => formatModification(c.created_at, c.updated_at);
const initiale = (auteur?: string) => (auteur || 'M').trim().charAt(0).toLocaleUpperCase('fr');

onIonViewWillEnter(() => {
  reply.value = '';
  draft.value = '';
  edit.value = '';
});

function startEdit(c: Entree) {
  edit.value = c.id;
  draft.value = c.content || '';
}

async function saveComment(commentId?: string) {
  const text = (commentId ? draft.value : reply.value).trim();
  if (!text) return void toast('Écris un commentaire avant de l’envoyer.', 'danger');

  const cle = commentId ? `edit:${commentId}` : 'reply';
  const ok = await run(async () => {
    if (commentId) {
      await modifierCommentaire(commentId, text);
      edit.value = '';
    } else {
      await creerCommentaire(id, text);
      reply.value = '';
    }
  }, cle);
  if (ok) void toast(commentId ? 'Commentaire modifié.' : 'Commentaire publié.', 'success');
}

async function supprimer(commentId: string) {
  if (!(await confirmer('Ce commentaire sera définitivement supprimé.', 'Supprimer le commentaire ?'))) return;

  const ok = await run(() => retirer('comments', commentId), `delete:${commentId}`);
  if (ok) void toast('Commentaire supprimé.', 'success');
}
</script>

<style scoped>
.loading { display: grid; justify-items: center; gap: 10px; padding: 48px 16px; text-align: center; color: var(--mw-text-muted); }
.loading p { margin: 0; line-height: 1.5; }
.loading ion-spinner { color: var(--mw-primary); }
.comments-title { margin: 26px 2px 10px; font-size: 1.15rem; }
.comment, .empty { margin: 12px 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: none; }
.comment-head { display: flex; align-items: center; gap: 10px; }
.comment-head .avatar { width: 38px; height: 38px; margin: 0; display: grid; place-items: center; background: var(--mw-primary-soft); color: var(--mw-primary-strong); font-weight: 750; }
.comment-head .who { display: grid; line-height: 1.15; }
.body-text { margin: 6px 0 0; white-space: pre-wrap; line-height: 1.6; overflow-wrap: anywhere; }
.modified { display: block; margin-top: 6px; font-size: 0.78rem; }
.comment-actions { display: flex; gap: 4px; margin: 10px -8px -8px; }
.comment-actions ion-button { --padding-start: 8px; --padding-end: 8px; margin: 0; min-height: 44px; }
.comment form { margin-top: 14px; }
.comment ion-textarea { --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.form-actions { display: flex; gap: 4px; margin-top: 10px; }
.form-actions ion-button { min-height: 44px; }
.composer ion-toolbar { --background: var(--mw-surface); --border-color: var(--mw-border); padding: 6px 0 max(6px, env(safe-area-inset-bottom)); }
.composer-form { display: flex; align-items: flex-end; gap: 8px; max-width: var(--mw-max-width); margin: 0 auto; padding: 0 12px; }
.composer-input { flex: 1; --border-radius: 20px; --background: var(--mw-surface-muted); --padding-start: 14px; --padding-end: 14px; }
.composer .send { margin: 0; min-width: 44px; min-height: 44px; --border-radius: 50%; }
.empty ion-card-content { color: var(--mw-text-muted); text-align: center; }
</style>
