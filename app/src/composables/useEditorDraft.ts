import { useLocalAccount } from './useLocalAccount';

export function useEditorDraft() {
  const { title, content, cover, mood, tagInput, persistent } = useLocalAccount();
  return { titre: title, contenu: content, cover, mood, tagInput, persistent };
}
