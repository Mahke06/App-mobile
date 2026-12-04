import { computed } from 'vue';
import { useWall } from './useWall';
import { useLocalAccount } from './useLocalAccount';
import { utilisateurConnecte } from '../services/auth';

export function useActivity() {
  const wall = useWall();
  const { isActivityUnread, markAllActivityRead } = useLocalAccount();
  const activities = computed(() => {
    if (!wall.loaded.value) return [];
    const userId = utilisateurConnecte.value?.uid;
    const ownPosts = new Map(wall.feed.value.filter(post => post.user_id === userId).map(post => [post.id, post]));
    return wall.feed.value.flatMap(post => {
      if (!ownPosts.has(post.id)) return [];
      return [
        ...wall.commentairesDuPost(post.id).map(entry => ({ entry, type: 'comment' as const })),
        ...wall.reactionsDuPost(post.id).map(entry => ({ entry, type: 'heart' as const })),
      ].filter(({ entry }) => entry.user_id !== userId).map(({ entry, type }) => ({
        id: `${type}:${entry.id}`, postId: post.id, title: post.title || 'Publication',
        author: entry.auteur || 'Un membre', content: entry.content, type,
        timestamp: entry.created_at, time: entry.created_at?.toMillis() || 0,
      }));
    }).sort((a, b) => b.time - a.time);
  });
  const unread = computed(() => activities.value.filter(item => isActivityUnread(item.id, item.time)).length);
  return { ...wall, activities, unread, isActivityUnread,
    markAllRead: () => markAllActivityRead(activities.value.reduce((latest, item) => Math.max(latest, item.time), 0)),
  };
}
