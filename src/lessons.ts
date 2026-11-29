import type { AppLanguage } from './languages';

export type LessonStep = {
  /** Spanish phrase the learner should say */
  phrase: string;
  /** Meaning in the learner's native language (english required) */
  meanings: Partial<Record<AppLanguage, string>> & { english: string };
  /** Simple visual memory cue (emoji works well on-device) */
  imageCue: string;
  expected: string[];
};

export type Lesson = {
  title: string;
  intros: Partial<Record<AppLanguage, string>> & { english: string };
  steps: LessonStep[];
};

export type LessonProgress = {
  lessonIndex: number;
  stepIndex: number;
  inProgress: boolean;
};

export const LESSONS: Lesson[] = [
  {
    title: 'Lesson 1: Greetings',
    intros: {
      english:
        'Welcome to lesson 1. We will practice simple greetings. I will tell you what each phrase means, then you repeat it.',
      french:
        'Bienvenue à la leçon 1. Nous allons pratiquer des salutations simples. Je vais te dire ce que signifie chaque phrase, puis tu la répètes.',
      german:
        'Willkommen zu Lektion 1. Wir üben einfache Begrüßungen. Ich sage dir zuerst die Bedeutung, dann wiederholst du den Satz.',
      portuguese:
        'Bem-vindo à lição 1. Vamos praticar cumprimentos simples. Eu digo o significado de cada frase e depois você repete.',
      spanish:
        'Bienvenido a la lección 1. Practicaremos saludos simples. Te diré qué significa cada frase y luego la repites.',
    },
    steps: [
      {
        phrase: 'Hola',
        meanings: {
          english: 'Hello',
          french: 'Bonjour',
          german: 'Hallo',
          portuguese: 'Olá',
          spanish: 'Hola',
        },
        imageCue: '👋',
        expected: ['hola'],
      },
      {
        phrase: 'Buenos días',
        meanings: {
          english: 'Good morning',
          french: 'Bonjour (le matin)',
          german: 'Guten Morgen',
          portuguese: 'Bom dia',
          spanish: 'Buenos días',
        },
        imageCue: '☀️',
        expected: ['buenos dias'],
      },
      {
        phrase: 'Mucho gusto',
        meanings: {
          english: 'Nice to meet you',
          french: 'Enchanté',
          german: 'Freut mich',
          portuguese: 'Prazer em conhecer',
          spanish: 'Mucho gusto',
        },
        imageCue: '🤝',
        expected: ['mucho gusto'],
      },
    ],
  },
  {
    title: 'Lesson 2: Introductions',
    intros: {
      english:
        'Lesson 2 is introductions. First I will explain the meaning, then you say the Spanish phrase.',
      french:
        'La leçon 2 porte sur les présentations. D’abord je explique le sens, puis tu dis la phrase en espagnol.',
      german:
        'Lektion 2 sind Vorstellungen. Zuerst erkläre ich die Bedeutung, dann sagst du den spanischen Satz.',
      portuguese:
        'A lição 2 é sobre apresentações. Primeiro eu explico o significado, depois você diz a frase em espanhol.',
      spanish:
        'La lección 2 es sobre presentaciones. Primero explico el significado y luego dices la frase en español.',
    },
    steps: [
      {
        phrase: 'Me llamo Alex',
        meanings: {
          english: 'My name is Alex',
          french: 'Je m’appelle Alex',
          german: 'Ich heiße Alex',
          portuguese: 'Meu nome é Alex',
          spanish: 'Me llamo Alex',
        },
        imageCue: '🪪',
        expected: ['me llamo'],
      },
      {
        phrase: 'Soy de Canadá',
        meanings: {
          english: 'I am from Canada',
          french: 'Je viens du Canada',
          german: 'Ich komme aus Kanada',
          portuguese: 'Eu sou do Canadá',
          spanish: 'Soy de Canadá',
        },
        imageCue: '🇨🇦',
        expected: ['soy de'],
      },
      {
        phrase: 'Hablo un poco de español',
        meanings: {
          english: 'I speak a little Spanish',
          french: 'Je parle un peu espagnol',
          german: 'Ich spreche ein bisschen Spanisch',
          portuguese: 'Eu falo um pouco de espanhol',
          spanish: 'Hablo un poco de español',
        },
        imageCue: '🗣️',
        expected: ['hablo un poco de espanol', 'hablo un poco'],
      },
    ],
  },
  {
    title: 'Lesson 3: Everyday Basics',
    intros: {
      english:
        'Lesson 3 is everyday basics. I will give the meaning first so you understand, then you repeat.',
      french:
        'La leçon 3 couvre les bases du quotidien. Je donne d’abord le sens, puis tu répètes.',
      german:
        'Lektion 3 sind Alltagsgrundlagen. Ich nenne zuerst die Bedeutung, dann wiederholst du.',
      portuguese:
        'A lição 3 é o básico do dia a dia. Eu digo o significado primeiro e depois você repete.',
      spanish:
        'La lección 3 es lo básico del día a día. Primero doy el significado y luego repites.',
    },
    steps: [
      {
        phrase: 'Quiero agua, por favor',
        meanings: {
          english: 'I want water, please',
          french: 'Je voudrais de l’eau, s’il vous plaît',
          german: 'Ich möchte Wasser, bitte',
          portuguese: 'Eu quero água, por favor',
          spanish: 'Quiero agua, por favor',
        },
        imageCue: '💧',
        expected: ['quiero agua'],
      },
      {
        phrase: '¿Dónde está el baño?',
        meanings: {
          english: 'Where is the bathroom?',
          french: 'Où sont les toilettes ?',
          german: 'Wo ist die Toilette?',
          portuguese: 'Onde fica o banheiro?',
          spanish: '¿Dónde está el baño?',
        },
        imageCue: '🚻',
        expected: ['donde esta el bano', 'donde esta'],
      },
      {
        phrase: 'No entiendo',
        meanings: {
          english: 'I do not understand',
          french: 'Je ne comprends pas',
          german: 'Ich verstehe nicht',
          portuguese: 'Eu não entendo',
          spanish: 'No entiendo',
        },
        imageCue: '😕',
        expected: ['no entiendo'],
      },
    ],
  },
];

const DEFAULT_PROGRESS: LessonProgress = {
  lessonIndex: 0,
  stepIndex: 0,
  inProgress: false,
};

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SpeechSegment = {
  text: string;
  language: AppLanguage;
};

export function stepMeaning(
  step: LessonStep,
  nativeLanguage: AppLanguage = 'english',
): string {
  return step.meanings[nativeLanguage] ?? step.meanings.english;
}

export function lessonIntro(
  lesson: Lesson,
  nativeLanguage: AppLanguage = 'english',
): string {
  return lesson.intros[nativeLanguage] ?? lesson.intros.english;
}

const COACHING: Record<
  AppLanguage,
  {
    prompt: (meaning: string) => string;
    hint: (meaning: string) => string;
    successTail: (meaning: string) => string;
    great: string;
    resume: string;
    paused: string;
    finishedAll: string;
    nextOrEnd: string;
    completed: (title: string) => string;
  }
> = {
  english: {
    prompt: (m) => `This means "${m}". Now say:`,
    hint: (m) => `Remember, that means "${m}". Try saying:`,
    successTail: (m) => `means "${m}".`,
    great: 'Great.',
    resume: 'Resuming your lesson.',
    paused:
      'Lesson paused. Come back here and tap Resume when you want to continue.',
    finishedAll:
      'Amazing work. You finished all current lessons. You can keep practicing in Free Convo.',
    nextOrEnd: 'Say next lesson, or end lesson.',
    completed: (title) =>
      `Excellent. You completed ${title}. Say next lesson to continue, or end lesson.`,
  },
  french: {
    prompt: (m) => `Cela veut dire « ${m} ». Maintenant dis :`,
    hint: (m) => `Souviens-toi, cela veut dire « ${m} ». Essaie de dire :`,
    successTail: (m) => `veut dire « ${m} ».`,
    great: 'Super.',
    resume: 'On reprend ta leçon.',
    paused:
      'Leçon en pause. Reviens ici et appuie sur Reprendre quand tu veux continuer.',
    finishedAll:
      'Bravo. Tu as terminé toutes les leçons actuelles. Tu peux continuer à pratiquer dans Free Convo.',
    nextOrEnd: 'Dis next lesson, ou end lesson.',
    completed: (title) =>
      `Excellent. Tu as terminé ${title}. Dis next lesson pour continuer, ou end lesson.`,
  },
  german: {
    prompt: (m) => `Das bedeutet „${m}“. Sag jetzt:`,
    hint: (m) => `Denk daran, das bedeutet „${m}“. Versuch zu sagen:`,
    successTail: (m) => `bedeutet „${m}“.`,
    great: 'Super.',
    resume: 'Wir setzen deine Lektion fort.',
    paused:
      'Lektion pausiert. Komm zurück und tippe auf Fortsetzen, wenn du weitermachen willst.',
    finishedAll:
      'Toll gemacht. Du hast alle aktuellen Lektionen geschafft. Du kannst in Free Convo weiterüben.',
    nextOrEnd: 'Sag next lesson, oder end lesson.',
    completed: (title) =>
      `Ausgezeichnet. Du hast ${title} abgeschlossen. Sag next lesson zum Weitergehen, oder end lesson.`,
  },
  portuguese: {
    prompt: (m) => `Isso significa "${m}". Agora diga:`,
    hint: (m) => `Lembre-se, isso significa "${m}". Tente dizer:`,
    successTail: (m) => `significa "${m}".`,
    great: 'Ótimo.',
    resume: 'Retomando sua lição.',
    paused:
      'Lição pausada. Volte aqui e toque em Retomar quando quiser continuar.',
    finishedAll:
      'Trabalho incrível. Você terminou todas as lições atuais. Pode continuar praticando no Free Convo.',
    nextOrEnd: 'Diga next lesson, ou end lesson.',
    completed: (title) =>
      `Excelente. Você concluiu ${title}. Diga next lesson para continuar, ou end lesson.`,
  },
  spanish: {
    prompt: (m) => `Esto significa "${m}". Ahora di:`,
    hint: (m) => `Recuerda, eso significa "${m}". Intenta decir:`,
    successTail: (m) => `significa "${m}".`,
    great: 'Genial.',
    resume: 'Retomando tu lección.',
    paused:
      'Lección en pausa. Vuelve aquí y toca Reanudar cuando quieras continuar.',
    finishedAll:
      'Increíble. Terminaste todas las lecciones actuales. Puedes seguir practicando en Free Convo.',
    nextOrEnd: 'Di next lesson, o end lesson.',
    completed: (title) =>
      `Excelente. Completaste ${title}. Di next lesson para continuar, o end lesson.`,
  },
};

function coaching(lang: AppLanguage) {
  return COACHING[lang] ?? COACHING.english;
}

/** Spoken prompt: native meaning, then Spanish pronunciation. */
export function formatStepPrompt(
  step: LessonStep,
  nativeLanguage: AppLanguage = 'english',
): SpeechSegment[] {
  const meaning = stepMeaning(step, nativeLanguage);
  return [
    { text: coaching(nativeLanguage).prompt(meaning), language: nativeLanguage },
    { text: step.phrase, language: 'spanish' },
  ];
}

/** Hint after a miss: remind meaning, then ask again in Spanish. */
export function formatStepHint(
  step: LessonStep,
  nativeLanguage: AppLanguage = 'english',
): SpeechSegment[] {
  const meaning = stepMeaning(step, nativeLanguage);
  return [
    { text: coaching(nativeLanguage).hint(meaning), language: nativeLanguage },
    { text: step.phrase, language: 'spanish' },
  ];
}

/** Short success line that reinforces meaning with native Spanish. */
export function formatStepSuccess(
  step: LessonStep,
  nativeLanguage: AppLanguage = 'english',
): SpeechSegment[] {
  const meaning = stepMeaning(step, nativeLanguage);
  return [
    { text: coaching(nativeLanguage).great, language: nativeLanguage },
    { text: step.phrase, language: 'spanish' },
    {
      text: coaching(nativeLanguage).successTail(meaning),
      language: nativeLanguage,
    },
  ];
}

export function speechSegmentsToDisplayText(segments: SpeechSegment[]): string {
  return segments.map((s) => s.text).join(' ');
}

export function asNativeSpeech(
  text: string,
  nativeLanguage: AppLanguage = 'english',
): SpeechSegment[] {
  return [{ text, language: nativeLanguage }];
}

/** @deprecated Prefer asNativeSpeech — kept for Free Convo English-only prompts */
export function asEnglishSpeech(text: string): SpeechSegment[] {
  return asNativeSpeech(text, 'english');
}

export function joinSpeech(...parts: SpeechSegment[][]): SpeechSegment[] {
  return parts.flat();
}

export function getDefaultLessonProgress(): LessonProgress {
  return { ...DEFAULT_PROGRESS };
}

export function clampLessonProgress(progress: LessonProgress): LessonProgress {
  if (LESSONS.length === 0) return getDefaultLessonProgress();

  const lessonIndex = Math.min(
    Math.max(progress.lessonIndex, 0),
    LESSONS.length - 1,
  );
  const maxStep = LESSONS[lessonIndex].steps.length - 1;
  const stepIndex = Math.min(Math.max(progress.stepIndex, 0), maxStep);
  return { lessonIndex, stepIndex, inProgress: progress.inProgress };
}

export function isLastLesson(progress: LessonProgress): boolean {
  return progress.lessonIndex >= LESSONS.length - 1;
}

export function currentLesson(progress: LessonProgress): Lesson {
  return LESSONS[progress.lessonIndex];
}

export function currentStep(progress: LessonProgress): LessonStep {
  return LESSONS[progress.lessonIndex].steps[progress.stepIndex];
}

export function isStepMatch(spokenText: string, step: LessonStep): boolean {
  const spoken = normalize(spokenText);
  return step.expected.some((target) => spoken.includes(normalize(target)));
}

export function lessonCopy(
  nativeLanguage: AppLanguage = 'english',
): (typeof COACHING)[AppLanguage] {
  return coaching(nativeLanguage);
}
