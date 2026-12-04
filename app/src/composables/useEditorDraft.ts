import { useLocalAccount } from './useLocalAccount';

export function useEditorDraft() {
  const { title, content, persistent } = useLocalAccount();
  return { titre: title, contenu: content, persistent };
}
