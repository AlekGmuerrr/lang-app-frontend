import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { colors } from '../theme';
import type { LoopStatus } from '../hooks/useHandsFreeLoop';

type Props = {
  title: string;
  subtitle: string;
  status: LoopStatus;
  isRecording: boolean;
  heardSpeech: boolean;
  meterLabel: string;
  transcript: string;
  reply: string;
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
  transcript,
  reply,
  error,
  statusHint,
  accent = 'convo',
  onEnd,
  endLabel = 'End session',
  headerExtra,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {headerExtra}

      <View
        style={[
          styles.orb,
          isRecording && styles.orbRecording,
          status === 'speaking' && styles.orbSpeaking,
          accent === 'lesson' && !isRecording && status !== 'speaking' && styles.orbLesson,
        ]}
      >
        {status === 'processing' ? (
          <ActivityIndicator color="#fff" size="large" />
        ) : (
          <Text style={styles.orbText}>
            {isRecording ? 'Listening' : status === 'speaking' ? 'Speaking' : 'Ready'}
          </Text>
        )}
      </View>

      <Text style={styles.status}>{statusHint}</Text>
      {status === 'recording' && !!meterLabel && (
        <Text style={styles.meter}>{meterLabel}</Text>
      )}

      {!!transcript && (
        <View style={styles.bubble}>
          <Text style={styles.bubbleLabel}>You</Text>
          <Text style={styles.bubbleText}>{transcript}</Text>
        </View>
      )}
      {!!reply && (
        <View style={styles.bubble}>
          <Text style={styles.bubbleLabel}>Tutor</Text>
          <Text style={styles.bubbleText}>{reply}</Text>
        </View>
      )}
      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.endButton} onPress={onEnd}>
        <Text style={styles.endButtonText}>{endLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 24,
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
    marginBottom: 20,
    lineHeight: 21,
  },
  orb: {
    alignSelf: 'center',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  orbRecording: {
    backgroundColor: colors.danger,
  },
  orbSpeaking: {
    backgroundColor: colors.successDark,
  },
  orbLesson: {
    backgroundColor: colors.accentSoft,
  },
  orbText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  status: {
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 8,
    fontSize: 15,
  },
  meter: {
    color: colors.textSoft,
    textAlign: 'center',
    marginBottom: 10,
    fontSize: 12,
  },
  bubble: {
    backgroundColor: colors.bgCard,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  bubbleLabel: {
    color: colors.textSoft,
    fontSize: 12,
    marginBottom: 4,
  },
  bubbleText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
  },
  error: {
    color: '#fca5a5',
    textAlign: 'center',
    marginTop: 8,
  },
  endButton: {
    marginTop: 'auto',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  endButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
