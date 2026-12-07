/**
 * Small, pure text helpers for the reflection fields (unit-tested in tests/writing-aids.test.ts).
 * They only ever ADD to what the person wrote — nothing typed is replaced or removed.
 */

/** Appends dictated words to a note: one space (or a new line after a paragraph), first letter capitalised after a full stop. */
export function appendDictation(existing: string, spoken: string): string {
  let words = spoken.replace(/\s+/g, ' ').trim();
  if (!words) return existing;
  const before = existing.replace(/[ \t]+$/, '');
  if (!before.trim()) return words.charAt(0).toUpperCase() + words.slice(1);
  const endsSentence = /[.!?…]["”’)]?$/.test(before) || /\n$/.test(before);
  if (endsSentence) words = words.charAt(0).toUpperCase() + words.slice(1);
  const sep = /\n$/.test(before) ? '' : ' ';
  return `${before}${sep}${words}`;
}

/** Puts a "Help me begin" question above the note as a header, leaving any writing below it untouched. */
export function insertPromptHeader(existing: string, prompt: string): string {
  const q = prompt.trim();
  if (!q) return existing;
  if (existing.trimStart().startsWith(q)) return existing;
  const rest = existing.replace(/^\s+/, '');
  return rest ? `${q}\n\n${rest}` : `${q}\n\n`;
}
