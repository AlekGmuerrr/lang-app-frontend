import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { speechToText } from '../api';
import { useAuth } from '../auth/AuthContext';
import { VoiceSessionView } from '../components/VoiceSessionView';
import { useHandsFreeLoop } from '../hooks/useHandsFreeLoop';
import type { AppLanguage } from '../languages';
import {
  asNativeSpeech,
  clampLessonProgress,
  currentLesson,
  currentStep,
  formatStepHint,
  formatStepPrompt,
  formatStepSuccess,
  getDefaultLessonProgress,
  isLastLesson,
  isStepMatch,
  joinSpeech,
  lessonCopy,
  lessonIntro,
  stepMeaning,
  type LessonProgress,
} from '../lessons';
import { containsEndLesson, containsNextLesson } from '../phrases';
import { colors } from '../theme';

export function LessonsScreen() {
  const { profile, updateLessonProgress } = useAuth();
  const nativeLanguage: AppLanguage = profile?.nativeLanguage ?? 'english';

  const [active, setActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [lessonProgress, setLessonProgress] = useState<LessonProgress>(
    () =>
      clampLessonProgress(
        profile?.lessonProgress ?? getDefaultLessonProgress(),
      ),
  );
  const [awaitingCommand, setAwaitingCommand] = useState(false);

  const progressRef = useRef<LessonProgress>(lessonProgress);
  const nativeRef = useRef<AppLanguage>(nativeLanguage);
  const awaitingCommandRef = useRef(false);
  const pendingOpenerRef = useRef<ReturnType<typeof formatStepPrompt> | null>(
    null,
  );
  const speakRef = useRef<
    (
      input: Parameters<ReturnType<typeof useHandsFreeLoop>['speak']>[0],
      language?: string,
    ) => Promise<string>
  >(async () => '');

  useEffect(() => {
    nativeRef.current = nativeLanguage;
  }, [nativeLanguage]);

  useEffect(() => {
    if (!profile?.lessonProgress || active) return;
    const clamped = clampLessonProgress(profile.lessonProgress);
    setLessonProgress(clamped);
    progressRef.current = clamped;
  }, [profile?.lessonProgress, active]);

  const saveProgress = useCallback(
    async (progress: LessonProgress) => {
      const clamped = clampLessonProgress(progress);
      setLessonProgress(clamped);
      progressRef.current = clamped;
      try {
        await updateLessonProgress(clamped);
      } catch {
        // non-fatal — UI still has the local progress
      }
    },
    [updateLessonProgress],
  );

  const onClip = useCallback(
    async (uri: string) => {
      const lang = nativeRef.current;
      const copy = lessonCopy(lang);

      const [spanishStt, englishStt] = await Promise.all([
        speechToText(uri, 'spanish'),
        speechToText(uri, 'english'),
      ]);

      const englishText = englishStt.transcript?.trim() ?? '';
      const spanishText = spanishStt.transcript?.trim() ?? '';
      const spoken = spanishText || englishText;
      setTranscript(spoken || englishText);

      if (containsEndLesson(englishText) || containsEndLesson(spanishText)) {
        await saveProgress({ ...progressRef.current, inProgress: true });
        awaitingCommandRef.current = false;
        setAwaitingCommand(false);
        setActive(false);
        setReply(copy.paused);
        await speakRef.current(asNativeSpeech(copy.paused, lang));
        return;
      }

      if (awaitingCommandRef.current) {
        if (containsNextLesson(englishText) || containsNextLesson(spanishText)) {
          if (isLastLesson(progressRef.current)) {
            awaitingCommandRef.current = false;
            setAwaitingCommand(false);
            setActive(false);
            setReply(copy.finishedAll);
            await speakRef.current(asNativeSpeech(copy.finishedAll, lang));
            return;
          }

          const next = {
            lessonIndex: progressRef.current.lessonIndex + 1,
            stepIndex: 0,
            inProgress: true,
          };
          await saveProgress(next);
          awaitingCommandRef.current = false;
          setAwaitingCommand(false);
          const lesson = currentLesson(next);
          const step = currentStep(next);
          const opener = joinSpeech(
            asNativeSpeech(
              `${lessonIntro(lesson, lang)} ${lesson.title}.`,
              lang,
            ),
            formatStepPrompt(step, lang),
          );
          setReply(opener.map((s) => s.text).join(' '));
          await speakRef.current(opener);
          return;
        }

        await speakRef.current(asNativeSpeech(copy.nextOrEnd, lang));
        return;
      }

      if (!spoken) return;

      const progress = progressRef.current;
      const lesson = currentLesson(progress);
      const step = currentStep(progress);

      if (!isStepMatch(spoken, step)) {
        const hint = formatStepHint(step, lang);
        setReply(hint.map((s) => s.text).join(' '));
        await speakRef.current(hint);
        return;
      }

      const isLastStep = progress.stepIndex >= lesson.steps.length - 1;
      if (!isLastStep) {
        const next = {
          ...progress,
          stepIndex: progress.stepIndex + 1,
          inProgress: true,
        };
        await saveProgress(next);
        const nextStep = currentStep(next);
        const msg = joinSpeech(
          formatStepSuccess(step, lang),
          formatStepPrompt(nextStep, lang),
        );
        setReply(msg.map((s) => s.text).join(' '));
        await speakRef.current(msg);
        return;
      }

      const completionBase = {
        lessonIndex: progress.lessonIndex,
        stepIndex: 0,
        inProgress: false,
      };
      if (!isLastLesson(progress)) {
        completionBase.lessonIndex = progress.lessonIndex + 1;
      }
      await saveProgress(completionBase);
      awaitingCommandRef.current = true;
      setAwaitingCommand(true);
      const done = joinSpeech(
        formatStepSuccess(step, lang),
        asNativeSpeech(copy.completed(lesson.title), lang),
      );
      setReply(done.map((s) => s.text).join(' '));
      await speakRef.current(done);
    },
    [saveProgress],
  );

  const loop = useHandsFreeLoop({ active, onClip });
  speakRef.current = loop.speak;

  useEffect(() => {
    if (!active || !pendingOpenerRef.current) return;
    const opener = pendingOpenerRef.current;
    pendingOpenerRef.current = null;
    void speakRef.current(opener);
  }, [active]);

  const startLesson = async (resume: boolean) => {
    setTranscript('');
    setReply('');
    awaitingCommandRef.current = false;
    setAwaitingCommand(false);
    loop.setError('');

    const lang = nativeRef.current;
    const current = progressRef.current;
    const wasInProgress = current.inProgress;
    let progressToUse = current;

    if (!resume || !wasInProgress) {
      progressToUse = {
        lessonIndex: current.lessonIndex,
        stepIndex: 0,
        inProgress: true,
      };
    } else {
      progressToUse = { ...current, inProgress: true };
    }
    await saveProgress(progressToUse);

    const lesson = currentLesson(progressToUse);
    const step = currentStep(progressToUse);
    const resumeText =
      resume && wasInProgress
        ? lessonCopy(lang).resume
        : lessonIntro(lesson, lang);
    const opener = joinSpeech(
      asNativeSpeech(`${resumeText} ${lesson.title}.`, lang),
      formatStepPrompt(step, lang),
    );
    setReply(opener.map((s) => s.text).join(' '));
    pendingOpenerRef.current = opener;
    setActive(true);
  };

  const end = () => {
    setActive(false);
    awaitingCommandRef.current = false;
    setAwaitingCommand(false);
  };

  const lesson = currentLesson(lessonProgress);
  const step = currentStep(lessonProgress);
  const meaning = stepMeaning(step, nativeLanguage);
  const canResume = lessonProgress.inProgress;

  if (!active) {
    return (
      <View style={styles.idle}>
        <Text style={styles.kicker}>Lessons</Text>
        <Text style={styles.title}>Learn Spanish step by step</Text>
        <Text style={styles.body}>
          Structured speaking practice for beginners. Start a lesson when you’re
          ready, then go hands-free while you drive or walk.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardEmoji}>{step.imageCue}</Text>
          <Text style={styles.cardTitle}>{lesson.title}</Text>
          <Text style={styles.cardPhrase}>{step.phrase}</Text>
          <Text style={styles.cardMeaning}>means “{meaning}”</Text>
          <Text style={styles.cardMeta}>
            Step {lessonProgress.stepIndex + 1} of {lesson.steps.length}
            {canResume ? ' · In progress' : ''}
          </Text>
        </View>

        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Voice commands in a lesson</Text>
          <Text style={styles.helpLine}>
            “next lesson” — continue after finishing
          </Text>
          <Text style={styles.helpLine}>
            “end lesson” — pause and save progress
          </Text>
        </View>

        <TouchableOpacity
          style={styles.cta}
          onPress={() => void startLesson(canResume)}
        >
          <Text style={styles.ctaText}>
            {canResume ? 'Resume lesson' : 'Start lesson'}
          </Text>
        </TouchableOpacity>

        {canResume && (
          <TouchableOpacity
            style={styles.secondary}
            onPress={() => void startLesson(false)}
          >
            <Text style={styles.secondaryText}>Restart current lesson</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const statusHint =
    loop.status === 'idle'
      ? awaitingCommand
        ? 'Waiting for “next lesson” or “end lesson”…'
        : 'Starting lesson turn…'
      : loop.status === 'recording'
        ? loop.heardSpeech
          ? 'Got it — pause when finished'
          : 'Your turn — speak the phrase'
        : loop.status === 'processing'
          ? 'Checking…'
          : 'Tutor speaking…';

  return (
    <VoiceSessionView
      title="Lesson"
      subtitle={`${lesson.title} · step ${lessonProgress.stepIndex + 1}/${lesson.steps.length}`}
      status={loop.status}
      isRecording={loop.isRecording}
      heardSpeech={loop.heardSpeech}
      meterLabel={loop.meterLabel}
      transcript={transcript}
      reply={reply}
      error={loop.error}
      statusHint={statusHint}
      accent="lesson"
      endLabel="End lesson"
      onEnd={end}
      headerExtra={
        <View style={styles.activeCard}>
          <Text style={styles.activeEmoji}>{step.imageCue}</Text>
          <Text style={styles.activePhrase}>{step.phrase}</Text>
          <Text style={styles.activeMeaning}>means “{meaning}”</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  idle: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 20,
  },
  kicker: {
    color: colors.lesson,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '700',
    marginBottom: 10,
  },
  body: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 20,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginBottom: 14,
  },
  cardEmoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  cardTitle: {
    color: colors.textSoft,
    fontSize: 13,
    marginBottom: 8,
  },
  cardPhrase: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  cardMeaning: {
    color: colors.lesson,
    fontSize: 16,
    marginBottom: 10,
  },
  cardMeta: {
    color: colors.textSoft,
    fontSize: 13,
  },
  helpCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  helpTitle: {
    color: colors.text,
    fontWeight: '700',
    marginBottom: 8,
  },
  helpLine: {
    color: colors.textMuted,
    marginBottom: 4,
  },
  cta: {
    marginTop: 'auto',
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  ctaText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  secondary: {
    marginTop: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  activeCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  activeEmoji: {
    fontSize: 40,
    marginBottom: 6,
  },
  activePhrase: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  activeMeaning: {
    color: colors.lesson,
    marginTop: 4,
    fontSize: 15,
  },
});
