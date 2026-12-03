import type { LessonStep } from './lessons';
import { normalize } from './phrases';

/** A word counts as said correctly at or above this similarity (tolerates STT noise). */
const OK_SIMILARITY = 0.85;
/** Average similarity needed to call an attempt "close" instead of a miss. */
const CLOSE_COVERAGE = 0.6;

export type StepEvaluation =
  | { result: 'pass' }
  /** Mostly right — `problemWords` are the (normalized) words that were off. */
  | { result: 'close'; problemWords: string[]; coverage: number }
  | { result: 'miss'; coverage: number };

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  if (longest === 0) return 1;
  return 1 - editDistance(a, b) / longest;
}

function words(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

/** Compare one transcript against one acceptable phrase, word by word. */
function scoreAgainstTarget(spokenText: string, target: string) {
  const spoken = normalize(spokenText);
  const targetWords = words(target);

  if (targetWords.length === 0) {
    return { pass: false, coverage: 0, problemWords: [] as string[] };
  }
  if (spoken.includes(normalize(target))) {
    return { pass: true, coverage: 1, problemWords: [] as string[] };
  }

  const spokenWords = words(spokenText);
  const problemWords: string[] = [];
  let total = 0;

  for (const word of targetWords) {
    // Short words (de, la, me, es...) must match exactly; fuzzy matching is too loose.
    const best = spokenWords.reduce((max, w) => {
      const s = word.length <= 3 ? (w === word ? 1 : 0) : similarity(word, w);
      return Math.max(max, s);
    }, 0);
    total += best;
    if (best < OK_SIMILARITY) problemWords.push(word);
  }

  return {
    pass: problemWords.length === 0,
    coverage: total / targetWords.length,
    problemWords,
  };
}

/**
 * Grade what the learner said against a lesson step.
 * Pass multiple transcripts (e.g. Spanish + English recognizer) — the best one wins.
 */
export function evaluateStep(
  transcripts: string[],
  step: LessonStep,
): StepEvaluation {
  const heard = transcripts.filter((t) => t.trim().length > 0);
  let best: { coverage: number; problemWords: string[] } | null = null;

  for (const text of heard) {
    for (const target of step.expected) {
      const score = scoreAgainstTarget(text, target);
      if (score.pass) return { result: 'pass' };
      if (!best || score.coverage > best.coverage) best = score;
    }
  }

  if (!best || best.coverage < CLOSE_COVERAGE) {
    return { result: 'miss', coverage: best?.coverage ?? 0 };
  }

  return {
    result: 'close',
    problemWords: best.problemWords,
    coverage: best.coverage,
  };
}
