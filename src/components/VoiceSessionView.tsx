import { useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius } from '../theme';
import type { LoopStatus } from '../hooks/useHandsFreeLoop';
import type { TranscriptMessage } from '../hooks/useTranscript';

type Props = {
  title: string;
  subtitle: string;
  status: LoopStatus;
  isRecording: boolean;
  heardSpeech: boolean;
  meterLabel: string;
  messages: TranscriptMessage[];
  /** Shown when nothing has been said yet (e.g. waiting for the wake phrase). */
  heardText?: string;
  error: string;
  statusHint: string;
  accent?: 'convo' | 'lesson';
  onEnd: () => void;
  endLabel?: string;
  headerExtra?: ReactNode;
};

export function VoiceSessionView({
  title,
  subtitle,
  status,
  isRecording,
  meterLabel,
  messages,
  heardText,
  error,
  statusHint,
  accent = 'convo',
  onEnd,
  endLabel = 'End session',
  headerExtra,
}: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const orbIsSoft =
    accent === 'lesson' && !isRecording && status !== 'speaking';
  const orbForeground = orbIsSoft ? colors.text : colors.onAccent;

  useEffect(() => {
    // Wait a frame so the new bubble has been laid out before scrolling.
    const id = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(id);
  }, [messages.length]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {headerExtra}

      <View style={styles.orbRow}>
        <View
          style={[
            styles.orb,
            isRecording && styles.orbRecording,
            status === 'speaking' && styles.orbSpeaking,
            orbIsSoft && styles.orbLesson,
          ]}
        >
          {status === 'processing' ? (
            <ActivityIndicator color={orbForeground} />
          ) : (
            <Text style={[styles.orbText, { color: orbForeground }]}>
              {isRecording
                ? 'Listening'
                : status === 'speaking'
                  ? 'Speaking'
                  : 'Ready'}
            </Text>
          )}
        </View>
        <View style={styles.statusCol}>
          <Text style={styles.status}>{statusHint}</Text>
          {status === 'recording' && !!meterLabel && (
            <Text style={styles.meter}>{meterLabel}</Text>
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 && !!heardText && (
          <Text style={styles.heard}>Heard: “{heardText}”</Text>
        )}
        {messages.map((m) => (
          <View
            key={m.id}
            style={[
              styles.bubble,
              m.role === 'user' ? styles.bubbleUser : styles.bubbleTutor,
            ]}
          >
            <Text style={styles.bubbleLabel}>
              {m.role === 'user' ? 'You' : 'Tutor'}
            </Text>
            <Text style={styles.bubbleText}>{m.text}</Text>
          </View>
        ))}
      </ScrollView>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.endButton} onPress={onEnd}>
        <Text style={styles.endButtonText}>{endLabel}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    marginBottom: 14,
    lineHeight: 21,
  },
  orbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 10,
  },
  orb: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbRecording: {
    backgroundColor: colors.danger,
  },
  orbSpeaking: {
    backgroundColor: colors.successDark,
  },
  orbLesson: {
    backgroundColor: colors.accentSoft,
    borderWidth: 2,
    borderColor: colors.lesson,
  },
  orbText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusCol: {
    flex: 1,
  },
  status: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  meter: {
    color: colors.textSoft,
    marginTop: 4,
    fontSize: 12,
  },
  messages: {
    flex: 1,
    marginTop: 4,
  },
  messagesContent: {
    paddingBottom: 12,
  },
  heard: {
    color: colors.textSoft,
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  bubble: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    maxWidth: '92%',
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  bubbleTutor: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
  },
  bubbleLabel: {
    color: colors.textSoft,
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  bubbleText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    marginVertical: 8,
  },
  endButton: {
    marginTop: 8,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  endButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
