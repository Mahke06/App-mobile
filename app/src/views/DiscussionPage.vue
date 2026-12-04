<template>
  <WallLayout :refresh="refresh" title="Discussion" back="/accueil">
    <WallState v-if="loadError" role="alert" :icon="cloudOfflineOutline"
      title="Connexion interrompue" :message="loadError">
      <ion-button fill="outline" @click="retry"><ion-icon :icon="refreshOutline" slot="start" />Réessayer</ion-button>
    </WallState>

    <WallSkeleton v-else-if="!loaded || refreshing" :count="2" />

    <WallState v-else-if="!post" :icon="alertCircleOutline"
      title="Publication introuvable" message="Elle a peut-être été supprimée.">
      <ion-button fill="clear" router-link="/accueil" aria-label="Retour au fil" title="Retour au fil"><ion-icon slot="icon-only" :icon="chevronBackOutline" aria-hidden="true" /></ion-button>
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
            <MemberAvatar :name="c.auteur" />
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
      <ion-footer v-if="post && !loadError" class="composer ion-no-border">
        <ion-toolbar>
          <form class="composer-form" @submit.prevent="saveComment()">
            <textarea ref="replyInput" v-model="reply" class="composer-input" rows="1"
              required maxlength="100000" :disabled="enCours('reply')"
              placeholder="Écris un commentaire…" aria-label="Ton commentaire" />
            <ion-button type="submit" class="send" :disabled="enCours('reply') || !reply.trim()"
              aria-label="Envoyer le commentaire">
              <ion-spinner v-if="enCours('reply')" name="crescent" />
              <ion-icon v-else slot="icon-only" :icon="paperPlaneOutline" aria-hidden="true" />
            </ion-button>
          </form>
        </ion-toolbar>
      </ion-footer>
    </template>
  </WallLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { IonButton, IonCard, IonCardContent, IonFooter, IonIcon, IonNote, IonSpinner,
  IonTextarea, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { chevronBackOutline, alertCircleOutline, cloudOfflineOutline, paperPlaneOutline, refreshOutline } from 'ionicons/icons';
import WallLayout from '../components/WallLayout.vue';
import WallSkeleton from '../components/WallSkeleton.vue';
import WallState from '../components/WallState.vue';
import PostCard from '../components/PostCard.vue';
import MemberAvatar from '../components/MemberAvatar.vue';
import { useAction } from '../composables/useAction';
import { useFeedback } from '../composables/useFeedback';
import { useWall } from '../composables/useWall';
import { auth } from '../services/firebase';
import { creerCommentaire, modifierCommentaire, retirer } from '../services/moodwall';
import type { Entree } from '../types/moodwall';
import { formatDateTime, formatModification, formatRelative } from '../utils/format';

const { id } = defineProps<{ id: string }>();
const { feed, loaded, loadError, retry, refresh, refreshing, reactionsDuPost, commentairesDuPost } = useWall();
const { run, enCours } = useAction();
const { toast, confirmer } = useFeedback();
const post = computed(() => feed.value.find(p => p.id === id));
const thread = computed(() => commentairesDuPost(id));
const reply = ref(''), draft = ref(''), edit = ref('');

const replyInput = ref<HTMLTextAreaElement>();
async function resizeReply() {
  await nextTick();
  const input = replyInput.value;
  if (!input) return;
  input.style.height = 'auto';
  input.style.height = Math.min(132, Math.max(44, input.scrollHeight)) + 'px';
}
watch(reply, resizeReply);
watch(replyInput, resizeReply);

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
.comments-title { margin: 26px 2px 10px; font-size: 1.1rem; font-weight: 700; }
.comment, .empty { margin: 12px 0; border: 1px solid var(--mw-border); border-radius: var(--mw-radius); box-shadow: none; }
.comment-head { display: flex; align-items: center; gap: 10px; }
.comment-head .who { display: grid; min-width: 0; gap: 4px; line-height: 1.3; overflow-wrap: anywhere; }
.body-text { margin: 6px 0 0; white-space: pre-wrap; line-height: 1.6; overflow-wrap: anywhere; }
.modified { display: block; margin-top: 6px; font-size: 0.78rem; }
.comment-actions { display: flex; gap: 4px; margin: 10px -8px -8px; }
.comment-actions ion-button { --padding-start: 8px; --padding-end: 8px; margin: 0; min-height: 44px; }
.comment form { margin-top: 14px; }
.comment ion-textarea { --border-radius: var(--mw-radius-sm); --background: var(--mw-surface); }
.form-actions { display: flex; gap: 4px; margin-top: 10px; }
.form-actions ion-button { min-height: 44px; }
.composer { background: var(--mw-surface); border-top: 1px solid var(--mw-border); }
.composer ion-toolbar {
  --background: var(--mw-surface);
  --border-width: 0;
  --padding-top: 8px;
  --padding-bottom: 8px;
  --padding-start: 0;
  --padding-end: 0;
}
.composer-form {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: var(--mw-max-width);
  margin: 0 auto;
  padding: 0 12px;
}
.composer-input {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  max-height: 132px;
  padding: 11px 14px;
  border: 1px solid var(--mw-border);
  border-radius: 20px;
  background: var(--mw-surface-muted);
  color: var(--mw-text);
  font: inherit;
  font-size: 16px;
  line-height: 20px;
  resize: none;
  overflow-y: auto;
}
.composer-input::placeholder { color: var(--mw-text-muted); opacity: 1; }
.composer-input:focus { outline: 2px solid var(--mw-primary); outline-offset: -1px; }
.composer .send {
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  margin: 0;
  --padding-start: 0;
  --padding-end: 0;
  --border-radius: 50%;
  --box-shadow: none;
}
.send ion-spinner { width: 20px; height: 20px; }
.empty ion-card-content { color: var(--mw-text-muted); text-align: center; }
</style>
