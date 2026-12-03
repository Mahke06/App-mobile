<template>
  <WallLayout title="Discussion" back="/accueil">
    <div v-if="loadError" class="state" role="alert">
      <ion-icon :icon="cloudOfflineOutline" aria-hidden="true" />
      <h2>Connexion interrompue</h2>
      <p>{{ loadError }}</p>
      <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </div>

    <div v-else-if="!loaded" class="state" role="status">
      <ion-spinner name="crescent" />
      <p>Chargement de la discussion…</p>
    </div>

    <div v-else-if="!post" class="state">
      <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
      <h2>Publication introuvable</h2>
      <p>Elle a peut-être été supprimée.</p>
      <ion-button router-link="/accueil">Retour au fil</ion-button>
    </div>

    <template v-else>
      <PostCard :post="post" :count="thread.length" :hearts="hearts.filter(h => h.post_id === id)" detail />

      <h2 class="comments-title">{{ thread.length }} commentaire{{ thread.length > 1 ? 's' : '' }}</h2>
      <ion-card v-if="!thread.length" class="empty">
        <ion-card-content>Lance la discussion avec un premier commentaire.</ion-card-content>
      </ion-card>

      <ion-card v-for="c in thread" :key="c.id" class="comment">
        <ion-card-content>
          <div class="comment-head">
            <b>{{ c.auteur || 'Membre' }}</b>
            <ion-note :title="formatDateTime(c.created_at)">{{ formatRelative(c.created_at) }}</ion-note>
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

      <ion-card class="reply">
        <ion-card-content>
          <form @submit.prevent="saveComment()">
            <ion-textarea v-model="reply" fill="outline" label="Ton commentaire" label-placement="floating"
              :rows="3" auto-grow required :maxlength="100000" :disabled="enCours('reply')" />
            <ion-button expand="block" type="submit" :disabled="enCours('reply')">
              {{ enCours('reply') ? 'Envoi…' : 'Commenter' }}
            </ion-button>
          </form>
        </ion-card-content>
      </ion-card>
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonButton, IonCard, IonCardContent, IonIcon, IonNote, IonSpinner, IonTextarea,
  onIonViewWillEnter } from '@ionic/vue';
import { alertCircleOutline, cloudOfflineOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import PostCard from '../components/PostCard.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useWall } from '../composables/useWall';
import { auth } from '../services/firebase';
import { creerCommentaire, modifierCommentaire, retirer } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { formatDateTime, formatModification, formatRelative } from '../utils/format';

const { id } = defineProps<{ id: string }>();
const { feed, comments, hearts, loaded, loadError, retry } = useWall();
const { run, enCours } = useAction();
const { toast, confirmer } = useFeedback();
const post = computed(() => feed.value.find(p => p.id === id));
const thread = computed(() => comments.value.filter(c => c.post_id === id));
const reply = ref(''), draft = ref(''), edit = ref('');

const modifie = (c: Entree) => formatModification(c.created_at, c.updated_at);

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
.state { display: grid; justify-items: center; gap: 6px; padding: 48px 16px; text-align: center; color: var(--mw-text-muted); }
.state ion-icon { font-size: 2.4rem; color: var(--mw-primary); }
.state h2 { margin: 8px 0 0; color: var(--mw-text); font-size: 1.2rem; }
.state p { margin: 0 0 18px; line-height: 1.5; }
.state ion-button { min-height: 44px; }
.comments-title { margin: 26px 2px 10px; font-size: 1.15rem; }
.comment, .empty, .reply { margin: 12px 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: none; }
.comment-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.body-text { margin: 6px 0 0; white-space: pre-wrap; line-height: 1.6; }
.modified { display: block; margin-top: 6px; font-size: 0.78rem; }
.comment-actions { display: flex; gap: 4px; margin: 10px -8px -8px; }
.comment-actions ion-button { --padding-start: 8px; --padding-end: 8px; margin: 0; min-height: 44px; }
.comment form, .reply form { margin-top: 14px; }
.comment ion-textarea, .reply ion-textarea { --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.form-actions { display: flex; gap: 4px; margin-top: 10px; }
.form-actions ion-button { min-height: 44px; }
.reply form ion-button { margin-top: 16px; min-height: 46px; }
.empty ion-card-content { color: var(--mw-text-muted); text-align: center; }
</style>
