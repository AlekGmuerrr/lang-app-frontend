import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { speechToTextLanguages } from '../api';
import { useAuth } from '../auth/AuthContext';
import { LessonPicker } from '../components/LessonPicker';
import { VoiceSessionView } from '../components/VoiceSessionView';
import { useHandsFreeLoop } from '../hooks/useHandsFreeLoop';
import { useTranscript } from '../hooks/useTranscript';
import type { AppLanguage } from '../languages';
import {
  asNativeSpeech,
  clampLessonProgress,
  currentLesson,
  completedLessonSet,
  currentStep,
  formatCloseFeedback,
  formatStepHint,
  formatStepPrompt,
  formatStepSuccess,
  getDefaultLessonProgress,
  isLastLesson,
  joinSpeech,
  lessonCopy,
  lessonIntro,
  LESSONS,
  markLessonCompleted,
  materializeCompleted,
  stepMeaning,
  type LessonProgress,
} from '../lessons';
import {
  anyTranscriptMatches,
  containsEndLesson,
  containsNextLesson,
  containsStartLesson,
} from '../phrases';
import { evaluateStep } from '../pronunciation';
import { colors } from '../theme';

export function LessonsScreen() {
  const { profile, updateLessonProgress } = useAuth();
  const nativeLanguage: AppLanguage = profile?.nativeLanguage ?? 'english';

  const [armed, setArmed] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [picking, setPicking] = useState(false);
  const [heardText, setHeardText] = useState('');
  const { messages, add: addMessage, clear: clearMessages } = useTranscript();
  const [lessonProgress, setLessonProgress] = useState<LessonProgress>(
    () =>
      clampLessonProgress(
        profile?.lessonProgress ?? getDefaultLessonProgress(),
      ),
  );
  const [awaitingCommand, setAwaitingCommand] = useState(false);

  const progressRef = useRef<LessonProgress>(lessonProgress);
  const nativeRef = useRef<AppLanguage>(nativeLanguage);
  const sessionActiveRef = useRef(false);
  const awaitingCommandRef = useRef(false);
  const pendingOpenerRef = useRef<ReturnType<typeof formatStepPrompt> | null>(
    null,
  );
  const startLessonRef = useRef<(resume: boolean) => Promise<void>>(
    async () => {},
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
    sessionActiveRef.current = sessionActive;
  }, [sessionActive]);

  useEffect(() => {
    if (!profile?.lessonProgress || sessionActive) return;
    const clamped = clampLessonProgress(profile.lessonProgress);
    setLessonProgress(clamped);
    progressRef.current = clamped;
  }, [profile?.lessonProgress, sessionActive]);

  const saveProgress = useCallback(
    async (progress: LessonProgress) => {
      // Many callers build progress by hand — never let that drop the completed list.
      const previous = progressRef.current;
      const withCompleted: LessonProgress =
        progress.completedLessons === undefined
          ? {
              ...progress,
              completedLessons: materializeCompleted(previous).completedLessons,
            }
          : progress;
      const clamped = clampLessonProgress(withCompleted);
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

      // English first — lesson commands are English and STT mangles them less there.
      const byLang = await speechToTextLanguages(uri, ['english', 'spanish']);
      const englishText = byLang.english?.transcript?.trim() ?? '';
      const spanishText = byLang.spanish?.transcript?.trim() ?? '';
      const spoken = spanishText || englishText;
      const heard = englishText || spanishText || spoken;

      // Waiting for "start lesson" / "resume lesson" (idle armed mode).
      if (!sessionActiveRef.current) {
        setHeardText(heard);
        if (
          anyTranscriptMatches(
            containsStartLesson,
            englishText,
            spanishText,
          )
        ) {
          const resume = progressRef.current.inProgress;
          await startLessonRef.current(resume);
          return;
        }
        return;
      }

      if (
        anyTranscriptMatches(containsEndLesson, englishText, spanishText)
      ) {
        addMessage('user', heard);
        await saveProgress({ ...progressRef.current, inProgress: true });
        awaitingCommandRef.current = false;
        setAwaitingCommand(false);
        setSessionActive(false);
        setArmed(false);
        addMessage('tutor', copy.paused);
        await speakRef.current(asNativeSpeech(copy.paused, lang));
        return;
      }

      if (awaitingCommandRef.current) {
        addMessage('user', heard);
        if (
          anyTranscriptMatches(containsNextLesson, englishText, spanishText) ||
          anyTranscriptMatches(containsStartLesson, englishText, spanishText)
        ) {
          if (isLastLesson(progressRef.current)) {
            awaitingCommandRef.current = false;
            setAwaitingCommand(false);
            setSessionActive(false);
            setArmed(false);
            addMessage('tutor', copy.finishedAll);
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
          addMessage('tutor', opener.map((s) => s.text).join(' '));
          await speakRef.current(opener);
          return;
        }

        addMessage('tutor', copy.nextOrEnd);
        await speakRef.current(asNativeSpeech(copy.nextOrEnd, lang));
        return;
      }

      if (!spoken) return;
      addMessage('user', spoken);

      const progress = progressRef.current;
      const lesson = currentLesson(progress);
      const step = currentStep(progress);

      // Grade both recognizers' transcripts; the best one counts.
      const evaluation = evaluateStep([spanishText, englishText], step);

      if (evaluation.result === 'close') {
        const feedback = formatCloseFeedback(
          step,
          evaluation.problemWords,
          lang,
        );
        addMessage('tutor', feedback.map((s) => s.text).join(' '));
        await speakRef.current(feedback);
        return;
      }

      if (evaluation.result === 'miss') {
        const hint = formatStepHint(step, lang);
        addMessage('tutor', hint.map((s) => s.text).join(' '));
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
        addMessage('tutor', msg.map((s) => s.text).join(' '));
        await speakRef.current(msg);
        return;
      }

      const completionBase: LessonProgress = {
        ...markLessonCompleted(progress, progress.lessonIndex),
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
      addMessage('tutor', done.map((s) => s.text).join(' '));
      await speakRef.current(done);
    },
    [saveProgress, addMessage],
  );

  const loop = useHandsFreeLoop({
    active: armed || sessionActive,
    onClip,
  });
  speakRef.current = loop.speak;

  useEffect(() => {
    if (!sessionActive || !pendingOpenerRef.current) return;
    const opener = pendingOpenerRef.current;
    pendingOpenerRef.current = null;
    void speakRef.current(opener);
  }, [sessionActive]);

  const startLesson = useCallback(
    async (resume: boolean) => {
      setHeardText('');
      clearMessages();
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
      addMessage('tutor', opener.map((s) => s.text).join(' '));
      pendingOpenerRef.current = opener;
      setArmed(false);
      setSessionActive(true);
    },
    [loop, saveProgress, addMessage, clearMessages],
  );
  startLessonRef.current = startLesson;

  /** Picker: start any lesson from its first phrase (completed list is kept). */
  const startLessonAt = useCallback(
    async (lessonIndex: number) => {
      const base = materializeCompleted(progressRef.current);
      await saveProgress({
        ...base,
        lessonIndex,
        stepIndex: 0,
        inProgress: true,
      });
      await startLesson(false);
    },
    [saveProgress, startLesson],
  );

  const armListening = () => {
    setHeardText('');
    clearMessages();
    loop.setError('');
    setArmed(true);
  };

  const end = () => {
    setSessionActive(false);
    setArmed(false);
    awaitingCommandRef.current = false;
    setAwaitingCommand(false);
  };

  const lesson = currentLesson(lessonProgress);
  const step = currentStep(lessonProgress);
  const meaning = stepMeaning(step, nativeLanguage);
  const canResume = lessonProgress.inProgress;
  const completedCount = completedLessonSet(lessonProgress).size;

  if (picking && !armed && !sessionActive) {
    return (
      <LessonPicker
        progress={lessonProgress}
        nativeLanguage={nativeLanguage}
        onClose={() => setPicking(false)}
        onStart={(lessonIndex, mode) => {
          setPicking(false);
          if (mode === 'resume') {
            void startLesson(true);
          } else {
            void startLessonAt(lessonIndex);
          }
        }}
      />
    );
  }

  if (!armed && !sessionActive) {
    return (
      <SafeAreaView style={styles.idle} edges={['top']}>
        <Text style={styles.kicker}>Lessons</Text>
        <Text style={styles.title}>Learn Spanish step by step</Text>
        <Text style={styles.body}>
          Structured speaking practice for beginners. Start when you’re ready,
          then go hands-free — say “start lesson” to begin.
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
          <Text style={styles.helpTitle}>Voice commands</Text>
          <Text style={styles.helpLine}>
            “start lesson” / “resume lesson” — begin
          </Text>
          <Text style={styles.helpLine}>
            “next lesson” — continue after finishing
          </Text>
          <Text style={styles.helpLine}>
            “end lesson” — pause and save progress
          </Text>
        </View>

        <TouchableOpacity style={styles.cta} onPress={armListening}>
          <Text style={styles.ctaText}>
            {canResume ? 'Ready to resume' : 'Ready to start'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondary}
          onPress={() => void startLesson(canResume)}
        >
          <Text style={styles.secondaryText}>
            {canResume ? 'Resume now (skip phrase)' : 'Start now (skip phrase)'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondary}
          onPress={() => setPicking(true)}
        >
          <Text style={styles.secondaryText}>
            Browse all lessons · {completedCount} of {LESSONS.length} done
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (armed && !sessionActive) {
    const statusHint =
      loop.status === 'idle'
        ? 'Listening for “start lesson”…'
        : loop.status === 'recording'
          ? loop.heardSpeech
            ? 'Got it — pause when finished'
            : 'Say “start lesson” or “resume lesson”'
          : loop.status === 'processing'
            ? 'Checking…'
            : 'Tutor speaking…';

    return (
      <VoiceSessionView
        title="Lessons"
        subtitle={
          canResume
            ? 'Say “resume lesson” or “start lesson”'
            : 'Say “start lesson”'
        }
        status={loop.status}
        isRecording={loop.isRecording}
        heardSpeech={loop.heardSpeech}
        meterLabel={loop.meterLabel}
        messages={messages}
        heardText={heardText}
        error={loop.error}
        statusHint={statusHint}
        accent="lesson"
        endLabel="Cancel"
        onEnd={end}
      />
    );
  }

  const statusHint =
    loop.status === 'idle'
      ? awaitingCommand
        ? 'Waiting for “next lesson” or “end lesson”…'
        : 'Getting ready for your turn…'
      : loop.status === 'recording'
        ? loop.heardSpeech
          ? 'Got it — pause when finished'
          : awaitingCommand
            ? 'Say “next lesson” or “end lesson”'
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
      messages={messages}
      heardText={heardText}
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
    paddingTop: 12,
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
    backgroundColor: colors.bgElevated,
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
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.onAccent,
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
    backgroundColor: colors.bgElevated,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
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
