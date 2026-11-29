/**
 * STT often hears "Alek" as Alec / Alex / etc.
 * End phrase is "goodbye Alek" (not "bye") — "bye" was getting mangled by STT.
 */
const NAME = String.raw`alek|alec|alex|alike|ahlek`;
const WAKE_RE = new RegExp(String.raw`\bhey\s+(?:${NAME})\b`, 'i');
const END_RE = new RegExp(String.raw`\b(?:goodbye|good\s*bye)\s+(?:${NAME})\b`, 'i');
const WAKE_STRIP_RE = new RegExp(String.raw`hey\s+(?:${NAME})[,!.?]*`, 'i');
const START_LESSON_RE = /\b(?:start|begin)\s+lesson\b/i;
const NEXT_LESSON_RE = /\bnext\s+lesson\b/i;
const END_LESSON_RE = /\bend\s+lesson\b/i;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsWakePhrase(text: string): boolean {
  return WAKE_RE.test(normalize(text));
}

export function containsEndPhrase(text: string): boolean {
  return END_RE.test(normalize(text));
}

export function containsStartLesson(text: string): boolean {
  return START_LESSON_RE.test(normalize(text));
}

export function containsNextLesson(text: string): boolean {
  return NEXT_LESSON_RE.test(normalize(text));
}

export function containsEndLesson(text: string): boolean {
  return END_LESSON_RE.test(normalize(text));
}

/** Strip a leading wake phrase so the rest can still go to the tutor. */
export function stripWakePhrase(text: string): string {
  return text.replace(WAKE_STRIP_RE, '').trim();
}
