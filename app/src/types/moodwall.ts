// Contrat TypeScript partagé entre les services et les écrans.
// Équivalent de types/gargote.ts dans l'application de référence.
import type { Mention } from '../utils/mentions';
import type { Timestamp } from 'firebase/firestore';

export interface Entree {
  id: string;
  user_id: string;
  mood?: string;
  hashtags?: string[];
  cover?: string;
  title?: string;
  content?: string;
  mentions?: Mention[];
  taggedPeople?: Mention[];
  avatar?: string;
  auteur?: string;
  post_id?: string;
  supprime?: boolean;
  created_at?: Timestamp;
  updated_at?: Timestamp;
}
