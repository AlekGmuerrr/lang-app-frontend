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
  /**
   * Indices of lessons the learner has finished. Missing on older saved data —
   * see completedLessonSet for the fallback.
   */
  completedLessons?: number[];
};

type MeaningSet = Partial<Record<AppLanguage, string>> & { english: string };

function meanings(
  english: string,
  french: string,
  german: string,
  portuguese: string,
  spanish: string,
): MeaningSet {
  return { english, french, german, portuguese, spanish };
}

function intro(
  n: number,
  topics: Record<AppLanguage, string>,
): Lesson['intros'] {
  return {
    english: `Lesson ${n} is ${topics.english}. I will give the meaning first so you understand, then you repeat.`,
    french: `La leçon ${n} porte sur ${topics.french}. Je donne d’abord le sens, puis tu répètes.`,
    german: `Lektion ${n} behandelt ${topics.german}. Ich nenne zuerst die Bedeutung, dann wiederholst du.`,
    portuguese: `A lição ${n} é sobre ${topics.portuguese}. Eu digo o significado primeiro e depois você repete.`,
    spanish: `La lección ${n} es sobre ${topics.spanish}. Primero doy el significado y luego repites.`,
  };
}

function step(
  phrase: string,
  meaning: MeaningSet,
  imageCue: string,
  expected: string[],
): LessonStep {
  return { phrase, meanings: meaning, imageCue, expected };
}

export const LESSONS: Lesson[] = [
  {
    title: 'Lesson 1: Greetings',
    intros: intro(1, {
      english: 'simple greetings',
      french: 'des salutations simples',
      german: 'einfache Begrüßungen',
      portuguese: 'cumprimentos simples',
      spanish: 'saludos simples',
    }),
    steps: [
      step('Hola', meanings('Hello', 'Bonjour', 'Hallo', 'Olá', 'Hola'), '👋', [
        'hola',
      ]),
      step(
        'Buenos días',
        meanings(
          'Good morning',
          'Bonjour (le matin)',
          'Guten Morgen',
          'Bom dia',
          'Buenos días',
        ),
        '☀️',
        ['buenos dias'],
      ),
      step(
        'Mucho gusto',
        meanings(
          'Nice to meet you',
          'Enchanté',
          'Freut mich',
          'Prazer em conhecer',
          'Mucho gusto',
        ),
        '🤝',
        ['mucho gusto'],
      ),
      step(
        'Buenas noches',
        meanings(
          'Good night',
          'Bonne nuit',
          'Gute Nacht',
          'Boa noite',
          'Buenas noches',
        ),
        '🌙',
        ['buenas noches'],
      ),
    ],
  },
  {
    title: 'Lesson 2: Introductions',
    intros: intro(2, {
      english: 'introductions',
      french: 'les présentations',
      german: 'Vorstellungen',
      portuguese: 'apresentações',
      spanish: 'presentaciones',
    }),
    steps: [
      step(
        'Me llamo Alex',
        meanings(
          'My name is Alex',
          'Je m’appelle Alex',
          'Ich heiße Alex',
          'Meu nome é Alex',
          'Me llamo Alex',
        ),
        '🪪',
        ['me llamo'],
      ),
      step(
        'Soy de Canadá',
        meanings(
          'I am from Canada',
          'Je viens du Canada',
          'Ich komme aus Kanada',
          'Eu sou do Canadá',
          'Soy de Canadá',
        ),
        '🇨🇦',
        ['soy de'],
      ),
      step(
        'Hablo un poco de español',
        meanings(
          'I speak a little Spanish',
          'Je parle un peu espagnol',
          'Ich spreche ein bisschen Spanisch',
          'Eu falo um pouco de espanhol',
          'Hablo un poco de español',
        ),
        '🗣️',
        ['hablo un poco de espanol', 'hablo un poco'],
      ),
      step(
        '¿Cómo te llamas?',
        meanings(
          'What is your name?',
          'Comment tu t’appelles ?',
          'Wie heißt du?',
          'Como você se chama?',
          '¿Cómo te llamas?',
        ),
        '❓',
        ['como te llamas'],
      ),
    ],
  },
  {
    title: 'Lesson 3: Everyday Basics',
    intros: intro(3, {
      english: 'everyday basics',
      french: 'les bases du quotidien',
      german: 'Alltagsgrundlagen',
      portuguese: 'o básico do dia a dia',
      spanish: 'lo básico del día a día',
    }),
    steps: [
      step(
        'Quiero agua, por favor',
        meanings(
          'I want water, please',
          'Je voudrais de l’eau, s’il vous plaît',
          'Ich möchte Wasser, bitte',
          'Eu quero água, por favor',
          'Quiero agua, por favor',
        ),
        '💧',
        ['quiero agua'],
      ),
      step(
        '¿Dónde está el baño?',
        meanings(
          'Where is the bathroom?',
          'Où sont les toilettes ?',
          'Wo ist die Toilette?',
          'Onde fica o banheiro?',
          '¿Dónde está el baño?',
        ),
        '🚻',
        ['donde esta el bano', 'donde esta'],
      ),
      step(
        'No entiendo',
        meanings(
          'I do not understand',
          'Je ne comprends pas',
          'Ich verstehe nicht',
          'Eu não entendo',
          'No entiendo',
        ),
        '😕',
        ['no entiendo'],
      ),
      step(
        'Más despacio, por favor',
        meanings(
          'More slowly, please',
          'Plus lentement, s’il vous plaît',
          'Langsamer, bitte',
          'Mais devagar, por favor',
          'Más despacio, por favor',
        ),
        '🐢',
        ['mas despacio', 'despacio'],
      ),
    ],
  },
  {
    title: 'Lesson 4: Politeness',
    intros: intro(4, {
      english: 'polite phrases',
      french: 'les formules de politesse',
      german: 'höfliche Ausdrücke',
      portuguese: 'frases de educação',
      spanish: 'frases de cortesía',
    }),
    steps: [
      step(
        'Por favor',
        meanings('Please', 'S’il vous plaît', 'Bitte', 'Por favor', 'Por favor'),
        '🙏',
        ['por favor'],
      ),
      step(
        'Gracias',
        meanings('Thank you', 'Merci', 'Danke', 'Obrigado', 'Gracias'),
        '😊',
        ['gracias'],
      ),
      step(
        'De nada',
        meanings(
          'You’re welcome',
          'De rien',
          'Gern geschehen',
          'De nada',
          'De nada',
        ),
        '🤝',
        ['de nada'],
      ),
      step(
        'Lo siento',
        meanings('I am sorry', 'Je suis désolé', 'Es tut mir leid', 'Desculpa', 'Lo siento'),
        '😔',
        ['lo siento'],
      ),
    ],
  },
  {
    title: 'Lesson 5: Yes, No, and Maybe',
    intros: intro(5, {
      english: 'simple answers',
      french: 'les réponses simples',
      german: 'einfache Antworten',
      portuguese: 'respostas simples',
      spanish: 'respuestas simples',
    }),
    steps: [
      step('Sí', meanings('Yes', 'Oui', 'Ja', 'Sim', 'Sí'), '👍', ['si']),
      step('No', meanings('No', 'Non', 'Nein', 'Não', 'No'), '👎', ['no']),
      step(
        'Tal vez',
        meanings('Maybe', 'Peut-être', 'Vielleicht', 'Talvez', 'Tal vez'),
        '🤷',
        ['tal vez'],
      ),
      step(
        'Claro',
        meanings('Of course', 'Bien sûr', 'Klar', 'Claro', 'Claro'),
        '✅',
        ['claro'],
      ),
    ],
  },
  {
    title: 'Lesson 6: Numbers',
    intros: intro(6, {
      english: 'basic numbers',
      french: 'les nombres de base',
      german: 'Grundzahlen',
      portuguese: 'números básicos',
      spanish: 'números básicos',
    }),
    steps: [
      step('Uno', meanings('One', 'Un', 'Eins', 'Um', 'Uno'), '1️⃣', ['uno']),
      step('Dos', meanings('Two', 'Deux', 'Zwei', 'Dois', 'Dos'), '2️⃣', [
        'dos',
      ]),
      step('Tres', meanings('Three', 'Trois', 'Drei', 'Três', 'Tres'), '3️⃣', [
        'tres',
      ]),
      step(
        'Cinco',
        meanings('Five', 'Cinq', 'Fünf', 'Cinco', 'Cinco'),
        '5️⃣',
        ['cinco'],
      ),
      step('Diez', meanings('Ten', 'Dix', 'Zehn', 'Dez', 'Diez'), '🔟', [
        'diez',
      ]),
    ],
  },
  {
    title: 'Lesson 7: Food & Drink',
    intros: intro(7, {
      english: 'food and drink',
      french: 'la nourriture et les boissons',
      german: 'Essen und Trinken',
      portuguese: 'comida e bebida',
      spanish: 'comida y bebida',
    }),
    steps: [
      step(
        'Tengo hambre',
        meanings(
          'I am hungry',
          'J’ai faim',
          'Ich habe Hunger',
          'Estou com fome',
          'Tengo hambre',
        ),
        '🍽️',
        ['tengo hambre'],
      ),
      step(
        'Tengo sed',
        meanings(
          'I am thirsty',
          'J’ai soif',
          'Ich habe Durst',
          'Estou com sede',
          'Tengo sed',
        ),
        '🥤',
        ['tengo sed'],
      ),
      step(
        'Quiero café',
        meanings(
          'I want coffee',
          'Je veux du café',
          'Ich möchte Kaffee',
          'Eu quero café',
          'Quiero café',
        ),
        '☕',
        ['quiero cafe'],
      ),
      step(
        'La cuenta, por favor',
        meanings(
          'The check, please',
          'L’addition, s’il vous plaît',
          'Die Rechnung, bitte',
          'A conta, por favor',
          'La cuenta, por favor',
        ),
        '🧾',
        ['la cuenta'],
      ),
    ],
  },
  {
    title: 'Lesson 8: At a Café',
    intros: intro(8, {
      english: 'ordering at a café',
      french: 'commander au café',
      german: 'Bestellen im Café',
      portuguese: 'pedir em um café',
      spanish: 'pedir en un café',
    }),
    steps: [
      step(
        'Una mesa para dos',
        meanings(
          'A table for two',
          'Une table pour deux',
          'Einen Tisch für zwei',
          'Uma mesa para dois',
          'Una mesa para dos',
        ),
        '🪑',
        ['mesa para dos', 'una mesa'],
      ),
      step(
        'Para mí, un té',
        meanings(
          'For me, a tea',
          'Pour moi, un thé',
          'Für mich einen Tee',
          'Para mim, um chá',
          'Para mí, un té',
        ),
        '🍵',
        ['para mi', 'un te'],
      ),
      step(
        '¿Qué recomienda?',
        meanings(
          'What do you recommend?',
          'Que recommandez-vous ?',
          'Was empfehlen Sie?',
          'O que você recomenda?',
          '¿Qué recomienda?',
        ),
        '📋',
        ['que recomienda', 'recomienda'],
      ),
      step(
        'Está delicioso',
        meanings(
          'It is delicious',
          'C’est délicieux',
          'Es ist köstlich',
          'Está delicioso',
          'Está delicioso',
        ),
        '😋',
        ['esta delicioso', 'delicioso'],
      ),
    ],
  },
  {
    title: 'Lesson 9: Shopping',
    intros: intro(9, {
      english: 'shopping phrases',
      french: 'les phrases pour faire les courses',
      german: 'Einkaufsausdrücke',
      portuguese: 'frases para compras',
      spanish: 'frases para ir de compras',
    }),
    steps: [
      step(
        '¿Cuánto cuesta?',
        meanings(
          'How much does it cost?',
          'Combien ça coûte ?',
          'Wie viel kostet das?',
          'Quanto custa?',
          '¿Cuánto cuesta?',
        ),
        '💶',
        ['cuanto cuesta'],
      ),
      step(
        'Es demasiado caro',
        meanings(
          'It is too expensive',
          'C’est trop cher',
          'Es ist zu teuer',
          'É caro demais',
          'Es demasiado caro',
        ),
        '💸',
        ['demasiado caro', 'caro'],
      ),
      step(
        'Lo llevo',
        meanings(
          'I’ll take it',
          'Je le prends',
          'Ich nehme es',
          'Eu levo',
          'Lo llevo',
        ),
        '🛍️',
        ['lo llevo'],
      ),
      step(
        '¿Aceptan tarjeta?',
        meanings(
          'Do you accept cards?',
          'Acceptez-vous les cartes ?',
          'Akzeptieren Sie Karten?',
          'Aceitam cartão?',
          '¿Aceptan tarjeta?',
        ),
        '💳',
        ['aceptan tarjeta', 'tarjeta'],
      ),
    ],
  },
  {
    title: 'Lesson 10: Getting Around',
    intros: intro(10, {
      english: 'getting around town',
      french: 'se déplacer en ville',
      german: 'Unterwegs in der Stadt',
      portuguese: 'se locomover na cidade',
      spanish: 'moverse por la ciudad',
    }),
    steps: [
      step(
        '¿Dónde está la estación?',
        meanings(
          'Where is the station?',
          'Où est la gare ?',
          'Wo ist der Bahnhof?',
          'Onde fica a estação?',
          '¿Dónde está la estación?',
        ),
        '🚉',
        ['donde esta la estacion', 'estacion'],
      ),
      step(
        'A la derecha',
        meanings(
          'To the right',
          'À droite',
          'Nach rechts',
          'À direita',
          'A la derecha',
        ),
        '➡️',
        ['a la derecha', 'derecha'],
      ),
      step(
        'A la izquierda',
        meanings(
          'To the left',
          'À gauche',
          'Nach links',
          'À esquerda',
          'A la izquierda',
        ),
        '⬅️',
        ['a la izquierda', 'izquierda'],
      ),
      step(
        'Está lejos',
        meanings(
          'It is far',
          'C’est loin',
          'Es ist weit',
          'Fica longe',
          'Está lejos',
        ),
        '🗺️',
        ['esta lejos', 'lejos'],
      ),
    ],
  },
  {
    title: 'Lesson 11: Asking for Help',
    intros: intro(11, {
      english: 'asking for help',
      french: 'demander de l’aide',
      german: 'um Hilfe bitten',
      portuguese: 'pedir ajuda',
      spanish: 'pedir ayuda',
    }),
    steps: [
      step(
        '¿Me puede ayudar?',
        meanings(
          'Can you help me?',
          'Pouvez-vous m’aider ?',
          'Können Sie mir helfen?',
          'Pode me ajudar?',
          '¿Me puede ayudar?',
        ),
        '🆘',
        ['me puede ayudar', 'ayudar'],
      ),
      step(
        'Estoy perdido',
        meanings(
          'I am lost',
          'Je suis perdu',
          'Ich habe mich verlaufen',
          'Estou perdido',
          'Estoy perdido',
        ),
        '🧭',
        ['estoy perdido'],
      ),
      step(
        'No hablo español bien',
        meanings(
          'I do not speak Spanish well',
          'Je ne parle pas bien espagnol',
          'Ich spreche nicht gut Spanisch',
          'Não falo espanhol bem',
          'No hablo español bien',
        ),
        '💬',
        ['no hablo espanol', 'hablo espanol'],
      ),
      step(
        '¿Habla inglés?',
        meanings(
          'Do you speak English?',
          'Parlez-vous anglais ?',
          'Sprechen Sie Englisch?',
          'Você fala inglês?',
          '¿Habla inglés?',
        ),
        '🇬🇧',
        ['habla ingles'],
      ),
    ],
  },
  {
    title: 'Lesson 12: Time of Day',
    intros: intro(12, {
      english: 'time of day',
      french: 'les moments de la journée',
      german: 'Tageszeiten',
      portuguese: 'momentos do dia',
      spanish: 'momentos del día',
    }),
    steps: [
      step(
        '¿Qué hora es?',
        meanings(
          'What time is it?',
          'Quelle heure est-il ?',
          'Wie spät ist es?',
          'Que horas são?',
          '¿Qué hora es?',
        ),
        '🕐',
        ['que hora es'],
      ),
      step(
        'Es la una',
        meanings(
          'It is one o’clock',
          'Il est une heure',
          'Es ist ein Uhr',
          'É uma hora',
          'Es la una',
        ),
        '1️⃣',
        ['es la una'],
      ),
      step(
        'Hasta luego',
        meanings(
          'See you later',
          'À plus tard',
          'Bis später',
          'Até logo',
          'Hasta luego',
        ),
        '👋',
        ['hasta luego'],
      ),
      step(
        'Hasta mañana',
        meanings(
          'See you tomorrow',
          'À demain',
          'Bis morgen',
          'Até amanhã',
          'Hasta mañana',
        ),
        '🌅',
        ['hasta manana'],
      ),
    ],
  },
  {
    title: 'Lesson 13: Feelings',
    intros: intro(13, {
      english: 'feelings and states',
      french: 'les sentiments et états',
      german: 'Gefühle und Zustände',
      portuguese: 'sentimentos e estados',
      spanish: 'sentimientos y estados',
    }),
    steps: [
      step(
        'Estoy bien',
        meanings(
          'I am fine',
          'Je vais bien',
          'Mir geht es gut',
          'Estou bem',
          'Estoy bien',
        ),
        '🙂',
        ['estoy bien'],
      ),
      step(
        'Estoy cansado',
        meanings(
          'I am tired',
          'Je suis fatigué',
          'Ich bin müde',
          'Estou cansado',
          'Estoy cansado',
        ),
        '😴',
        ['estoy cansado'],
      ),
      step(
        'Estoy feliz',
        meanings(
          'I am happy',
          'Je suis heureux',
          'Ich bin glücklich',
          'Estou feliz',
          'Estoy feliz',
        ),
        '😄',
        ['estoy feliz'],
      ),
      step(
        'Me duele la cabeza',
        meanings(
          'My head hurts',
          'J’ai mal à la tête',
          'Mein Kopf tut weh',
          'Minha cabeça dói',
          'Me duele la cabeza',
        ),
        '🤕',
        ['me duele', 'cabeza'],
      ),
    ],
  },
  {
    title: 'Lesson 14: Family',
    intros: intro(14, {
      english: 'family words',
      french: 'les mots de la famille',
      german: 'Familienwörter',
      portuguese: 'palavras da família',
      spanish: 'palabras de la familia',
    }),
    steps: [
      step(
        'Esta es mi familia',
        meanings(
          'This is my family',
          'Voici ma famille',
          'Das ist meine Familie',
          'Esta é minha família',
          'Esta es mi familia',
        ),
        '👨‍👩‍👧‍👦',
        ['mi familia', 'esta es mi familia'],
      ),
      step(
        'Mi madre',
        meanings('My mother', 'Ma mère', 'Meine Mutter', 'Minha mãe', 'Mi madre'),
        '👩',
        ['mi madre'],
      ),
      step(
        'Mi padre',
        meanings('My father', 'Mon père', 'Mein Vater', 'Meu pai', 'Mi padre'),
        '👨',
        ['mi padre'],
      ),
      step(
        'Tengo un hermano',
        meanings(
          'I have a brother',
          'J’ai un frère',
          'Ich habe einen Bruder',
          'Eu tenho um irmão',
          'Tengo un hermano',
        ),
        '👦',
        ['tengo un hermano', 'hermano'],
      ),
    ],
  },
  {
    title: 'Lesson 15: Weather',
    intros: intro(15, {
      english: 'weather talk',
      french: 'parler de la météo',
      german: 'über das Wetter sprechen',
      portuguese: 'falar do tempo',
      spanish: 'hablar del clima',
    }),
    steps: [
      step(
        'Hace calor',
        meanings(
          'It is hot',
          'Il fait chaud',
          'Es ist heiß',
          'Está calor',
          'Hace calor',
        ),
        '🔥',
        ['hace calor'],
      ),
      step(
        'Hace frío',
        meanings(
          'It is cold',
          'Il fait froid',
          'Es ist kalt',
          'Está frio',
          'Hace frío',
        ),
        '🥶',
        ['hace frio'],
      ),
      step(
        'Está lloviendo',
        meanings(
          'It is raining',
          'Il pleut',
          'Es regnet',
          'Está chovendo',
          'Está lloviendo',
        ),
        '🌧️',
        ['esta lloviendo', 'lloviendo'],
      ),
      step(
        'Hace buen tiempo',
        meanings(
          'The weather is nice',
          'Il fait beau',
          'Das Wetter ist schön',
          'Está bom tempo',
          'Hace buen tiempo',
        ),
        '🌤️',
        ['hace buen tiempo', 'buen tiempo'],
      ),
    ],
  },
  {
    title: 'Lesson 16: Making Plans',
    intros: intro(16, {
      english: 'making simple plans',
      french: 'faire des projets simples',
      german: 'einfache Pläne machen',
      portuguese: 'fazer planos simples',
      spanish: 'hacer planes simples',
    }),
    steps: [
      step(
        '¿Quieres ir?',
        meanings(
          'Do you want to go?',
          'Tu veux y aller ?',
          'Willst du gehen?',
          'Você quer ir?',
          '¿Quieres ir?',
        ),
        '🚶',
        ['quieres ir'],
      ),
      step(
        'Vamos juntos',
        meanings(
          'Let’s go together',
          'Allons-y ensemble',
          'Lass uns zusammen gehen',
          'Vamos juntos',
          'Vamos juntos',
        ),
        '🧑‍🤝‍🧑',
        ['vamos juntos'],
      ),
      step(
        '¿A qué hora?',
        meanings(
          'At what time?',
          'À quelle heure ?',
          'Um wie viel Uhr?',
          'A que horas?',
          '¿A qué hora?',
        ),
        '⏰',
        ['a que hora'],
      ),
      step(
        'Nos vemos mañana',
        meanings(
          'See you tomorrow',
          'On se voit demain',
          'Wir sehen uns morgen',
          'Nos vemos amanhã',
          'Nos vemos mañana',
        ),
        '📅',
        ['nos vemos manana', 'nos vemos'],
      ),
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
    almost: string;
    listenWord: string;
    wholePhrase: string;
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
    almost: 'Almost there!',
    listenWord: 'Listen to this word:',
    wholePhrase: 'Now try the whole phrase:',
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
    almost: 'Presque !',
    listenWord: 'Écoute ce mot :',
    wholePhrase: 'Maintenant essaie toute la phrase :',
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
    almost: 'Fast!',
    listenWord: 'Hör dir dieses Wort an:',
    wholePhrase: 'Jetzt versuch den ganzen Satz:',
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
    almost: 'Quase!',
    listenWord: 'Ouça esta palavra:',
    wholePhrase: 'Agora tente a frase toda:',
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
    almost: '¡Casi!',
    listenWord: 'Escucha esta palabra:',
    wholePhrase: 'Ahora intenta la frase completa:',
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

/**
 * Feedback for a near-miss: name the word(s) that were off, model them slowly
 * on their own, then ask for the whole phrase again.
 * `problemWords` are normalized (no accents), so map them back to the phrase.
 */
export function formatCloseFeedback(
  step: LessonStep,
  problemWords: string[],
  nativeLanguage: AppLanguage = 'english',
): SpeechSegment[] {
  const c = coaching(nativeLanguage);
  const phraseWords = step.phrase.split(/\s+/).filter(Boolean);
  const display = (w: string) =>
    phraseWords.find((p) => normalize(p) === w)?.replace(/[¿?¡!.,]/g, '') ?? w;

  const shown = problemWords.slice(0, 2).map(display);
  const coversWholePhrase =
    shown.length === 0 || problemWords.length >= phraseWords.length;

  if (coversWholePhrase) {
    return [
      { text: `${c.almost} ${c.listenWord}`, language: nativeLanguage },
      { text: step.phrase, language: 'spanish' },
    ];
  }

  return [
    { text: `${c.almost} ${c.listenWord}`, language: nativeLanguage },
    { text: shown.join(', '), language: 'spanish' },
    { text: c.wholePhrase, language: nativeLanguage },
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
  const clamped: LessonProgress = {
    lessonIndex,
    stepIndex,
    inProgress: progress.inProgress,
  };
  // Firestore rejects undefined, so only include the field when it exists.
  if (Array.isArray(progress.completedLessons)) {
    clamped.completedLessons = [
      ...new Set(
        progress.completedLessons.filter(
          (i) => Number.isInteger(i) && i >= 0 && i < LESSONS.length,
        ),
      ),
    ].sort((a, b) => a - b);
  }
  return clamped;
}

/** Which lessons are finished. Older data without the list assumes everything before the current lesson. */
export function completedLessonSet(progress: LessonProgress): Set<number> {
  if (Array.isArray(progress.completedLessons)) {
    return new Set(progress.completedLessons);
  }
  return new Set(Array.from({ length: progress.lessonIndex }, (_, i) => i));
}

/** Copy of progress with the completed list stored explicitly (so jumping between lessons can't change it). */
export function materializeCompleted(progress: LessonProgress): LessonProgress {
  return {
    ...progress,
    completedLessons: [...completedLessonSet(progress)].sort((a, b) => a - b),
  };
}

export function markLessonCompleted(
  progress: LessonProgress,
  lessonIndex: number,
): LessonProgress {
  const done = completedLessonSet(progress);
  done.add(lessonIndex);
  return {
    ...progress,
    completedLessons: [...done].sort((a, b) => a - b),
  };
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
