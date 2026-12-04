export interface Mention { user_id: string; name: string }
export function mentionParts(content: string, mentions: Mention[] = []) {
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const parts: { text: string; user_id?: string }[] = [];
  let plain = '';
  for (let i = 0; i < content.length;) {
    const match = content[i] === '@' && (i === 0 || !/[\p{L}\p{N}_]/u.test(content[i - 1]!))
      ? names.find(item => content.startsWith('@' + item.name, i)
        && !/[\p{L}\p{N}_]/u.test(content[i + item.name.length + 1] || '')) : undefined;
    if (match) {
      if (plain) parts.push({ text: plain });
      parts.push({ text: '@' + match.name, user_id: match.user_id });
      plain = '';
      i += match.name.length + 1;
    } else { plain += content[i++]; }
  }
  if (plain) parts.push({ text: plain });
  return parts;
}
export function activeMentions(content: string, mentions: Mention[]) {
  const ids = new Set(mentionParts(content, mentions).map(part => part.user_id).filter(Boolean));
  return [...new Map(mentions.filter(item => ids.has(item.user_id)).map(item => [item.user_id, item])).values()];
}
