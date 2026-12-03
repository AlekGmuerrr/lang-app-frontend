/**
 * STT often hears "Alek" as Alec / Alex / etc.
 * End phrase is "goodbye Alek" (not "bye") — "bye" was getting mangled by STT.
 *
 * "lesson" is very often heard as "listen" / "lessons" — treat those as equivalents.
 */
const NAME = String.raw`alek|alec|alex|alike|ahlek`;
const WAKE_RE = new RegExp(String.raw`\bhey\s+(?:${NAME})\b`, 'i');
const END_RE = new RegExp(
  String.raw`\b(?:goodbye|good\s*bye)\s+(?:${NAME})\b`,
  'i',
);
const WAKE_STRIP_RE = new RegExp(String.raw`hey\s+(?:${NAME})[,!.?]*`, 'i');

/** Free-convo pause: "pause Alek", "pause conversation", "pause convo"... */
const CONVO = String.raw`(?:conversation|conversations|convo|convos|chat|session)`;
const PAUSE_RE = new RegExp(
  String.raw`\bpause\s+(?:the\s+|this\s+|our\s+)?(?:${NAME}|${CONVO})\b|\b(?:pausa|pausar)\s+(?:la\s+)?(?:conversacion|${NAME})\b`,
  'i',
);
/** Free-convo resume: "resume conversation", "continue convo", "resume Alek"... */
const RESUME_RE = new RegExp(
  String.raw`\b(?:resume|continue|reanudar|continuar)\s+(?:the\s+|our\s+|my\s+)?(?:${NAME}|${CONVO}|conversacion)\b`,
  'i',
);
const RESUME_WORD_RE = /\b(?:resume|continue|back)\b/i;

/** English STT mangling of "lesson". */
const LESSON = String.raw`(?:lesson|lessons|listen|listening|leson|letion|lessin)`;
/** Spanish "lección" variants from STT. */
const LECCION = String.raw`(?:leccion|lección|leciones|lecciones)`;

const START_LESSON_RE = new RegExp(
  String.raw`\b(?:start|begin|resume|continue|restart)\s+${LESSON}\b|\b(?:empezar|comenzar|iniciar|continuar|reanudar)\s+(?:la\s+)?${LECCION}\b|\bstart\s*${LESSON}\b`,
  'i',
);
const NEXT_LESSON_RE = new RegExp(
  String.raw`\b(?:next|nex|nxt|necked|nest)\s+${LESSON}\b|\b(?:siguiente|proxima|próxima)\s+(?:${LECCION})?\b|\bnext\s*${LESSON}\b`,
  'i',
);
const END_LESSON_RE = new RegExp(
  String.raw`\b(?:end|and|ended|stop|pause|finish|finished|quit|exit)\s+${LESSON}\b|\b(?:terminar|termina|acabar|parar|pausar)\s+(?:la\s+)?${LECCION}\b|\bend\s*${LESSON}\b`,
  'i',
);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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

export function containsPausePhrase(text: string): boolean {
  return PAUSE_RE.test(normalize(text));
}

/** "resume conversation" — or "hey Alek, let's continue". */
export function containsResumePhrase(text: string): boolean {
  const n = normalize(text);
  return RESUME_RE.test(n) || (WAKE_RE.test(n) && RESUME_WORD_RE.test(n));
}

/** True if any of the transcripts contain a lesson command. */
export function anyTranscriptMatches(
  matcher: (text: string) => boolean,
  ...transcripts: string[]
): boolean {
  return transcripts.some((t) => t && matcher(t));
}

/** Strip a leading wake phrase so the rest can still go to the tutor. */
export function stripWakePhrase(text: string): string {
  return text.replace(WAKE_STRIP_RE, '').trim();
}
