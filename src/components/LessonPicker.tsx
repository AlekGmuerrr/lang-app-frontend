import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AppLanguage } from '../languages';
import {
  completedLessonSet,
  LESSONS,
  lessonIntro,
  stepMeaning,
  type LessonProgress,
} from '../lessons';
import { colors, radius } from '../theme';

type Props = {
  progress: LessonProgress;
  nativeLanguage: AppLanguage;
  onClose: () => void;
  onStart: (lessonIndex: number, mode: 'restart' | 'resume') => void;
};

/** "Lesson 3: Everyday Basics" -> "Everyday Basics" */
function shortTitle(title: string): string {
  return title.replace(/^Lesson\s+\d+:\s*/i, '');
}

export function LessonPicker({
  progress,
  nativeLanguage,
  onClose,
  onStart,
}: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const completed = completedLessonSet(progress);

  if (selected !== null) {
    const lesson = LESSONS[selected];
    const isDone = completed.has(selected);
    const isCurrent = progress.lessonIndex === selected;
    const canResume = isCurrent && progress.inProgress && progress.stepIndex > 0;

    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <TouchableOpacity onPress={() => setSelected(null)} hitSlop={12}>
          <Text style={styles.back}>‹ All lessons</Text>
        </TouchableOpacity>

        <Text style={styles.kicker}>
          Lesson {selected + 1}
          {isDone ? ' · Completed' : ''}
        </Text>
        <Text style={styles.title}>{shortTitle(lesson.title)}</Text>
        <Text style={styles.intro}>{lessonIntro(lesson, nativeLanguage)}</Text>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.phrases}
          showsVerticalScrollIndicator={false}
        >
          {lesson.steps.map((s, i) => {
            const done =
              isDone || (isCurrent && progress.inProgress && i < progress.stepIndex);
            return (
              <View key={s.phrase} style={styles.phraseRow}>
                <Text style={styles.phraseEmoji}>{s.imageCue}</Text>
                <View style={styles.flex}>
                  <Text style={styles.phrase}>{s.phrase}</Text>
                  <Text style={styles.meaning}>
                    {stepMeaning(s, nativeLanguage)}
                  </Text>
                </View>
                {done && <Text style={styles.phraseCheck}>✓</Text>}
              </View>
            );
          })}
        </ScrollView>

        {canResume && (
          <TouchableOpacity
            style={styles.cta}
            onPress={() => onStart(selected, 'resume')}
          >
            <Text style={styles.ctaText}>
              Resume · step {progress.stepIndex + 1} of {lesson.steps.length}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={canResume ? styles.secondary : styles.cta}
          onPress={() => onStart(selected, 'restart')}
        >
          <Text style={canResume ? styles.secondaryText : styles.ctaText}>
            {isDone ? 'Replay lesson' : canResume ? 'Start over' : 'Start lesson'}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const pct = LESSONS.length ? completed.size / LESSONS.length : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <TouchableOpacity onPress={onClose} hitSlop={12}>
        <Text style={styles.back}>‹ Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>All lessons</Text>
      <Text style={styles.intro}>
        {completed.size} of {LESSONS.length} completed
      </Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.round(pct * 100)}%` }]} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {LESSONS.map((lesson, i) => {
          const isDone = completed.has(i);
          const isCurrent = progress.lessonIndex === i;
          const inProgress = isCurrent && progress.inProgress;
          const status = isDone
            ? 'Completed'
            : inProgress
              ? `In progress · step ${progress.stepIndex + 1} of ${lesson.steps.length}`
              : isCurrent
                ? 'Up next'
                : `${lesson.steps.length} phrases`;

          return (
            <TouchableOpacity
              key={lesson.title}
              style={[styles.row, isCurrent && styles.rowCurrent]}
              onPress={() => setSelected(i)}
              activeOpacity={0.7}
            >
              <View style={[styles.badge, isDone && styles.badgeDone]}>
                <Text style={[styles.badgeText, isDone && styles.badgeTextDone]}>
                  {isDone ? '✓' : i + 1}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.rowTitle}>{shortTitle(lesson.title)}</Text>
                <Text style={styles.rowMeta}>{status}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  back: {
    color: colors.lesson,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 14,
  },
  kicker: {
    color: colors.lesson,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  intro: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 14,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.bgCard,
    overflow: 'hidden',
    marginBottom: 16,
  },
  barFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.lesson,
  },
  list: {
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  rowCurrent: {
    borderColor: colors.lesson,
    borderWidth: 2,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDone: {
    backgroundColor: colors.lesson,
  },
  badgeText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  badgeTextDone: {
    color: colors.onAccent,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  rowMeta: {
    color: colors.textSoft,
    fontSize: 13,
    marginTop: 2,
  },
  chevron: {
    color: colors.textSoft,
    fontSize: 22,
  },
  phrases: {
    paddingBottom: 8,
  },
  phraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  phraseEmoji: {
    fontSize: 28,
  },
  phrase: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  meaning: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 2,
  },
  phraseCheck: {
    color: colors.lesson,
    fontSize: 18,
    fontWeight: '700',
  },
  cta: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  ctaText: {
    color: colors.onAccent,
    fontSize: 17,
    fontWeight: '700',
  },
  secondary: {
    marginTop: 10,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
});
