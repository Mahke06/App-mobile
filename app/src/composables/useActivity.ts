import { computed } from 'vue';
import { useWall } from './useWall';
import { useActivityRead } from './useActivityRead';
import { utilisateurConnecte } from '../services/auth';

export function useActivity() {
  const wall = useWall();
  const { isActivityHidden, hideActivity, isActivityUnread, markAllActivityRead, markActivityRead, readStateReady } = useActivityRead();
  const activities = computed(() => {
    if (!wall.loaded.value) return [];
    const userId = utilisateurConnecte.value?.uid;
    const ownPosts = new Map(wall.feed.value.filter(post => post.user_id === userId).map(post => [post.id, post]));
    return wall.feed.value.flatMap(post => {
      return [
        ...wall.commentairesDuPost(post.id)
          .filter(entry => ownPosts.has(post.id) || entry.mentions?.some(mention => mention.user_id === userId))
          .map(entry => ({ entry, type: entry.mentions?.some(mention => mention.user_id === userId) ? 'mention' as const : 'comment' as const })),
        ...(ownPosts.has(post.id) ? wall.reactionsDuPost(post.id) : []).map(entry => ({ entry, type: 'heart' as const })),
      ].filter(({ entry }) => entry.user_id !== userId).map(({ entry, type }) => ({
        id: `${type}:${entry.id}`, postId: post.id, title: post.title || 'Publication',
        author: entry.auteur || 'Un membre', content: entry.content, type,
        timestamp: entry.created_at, time: entry.created_at?.toMillis() || 0,
      }));
    }).filter(item => !isActivityHidden(item.id)).sort((a, b) => b.time - a.time);
  });
  const unread = computed(() => activities.value.filter(item => isActivityUnread(item.id, item.time)).length);
  return { ...wall, loaded: computed(() => wall.loaded.value && readStateReady.value), activities, unread, isActivityUnread, markActivityRead, hideActivity,
    markAllRead: () => markAllActivityRead(activities.value.reduce((latest, item) => Math.max(latest, item.time), 0)),
  };
}
