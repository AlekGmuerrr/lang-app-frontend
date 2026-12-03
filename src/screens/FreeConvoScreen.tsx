import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  chat,
  speechToText,
  speechToTextLanguages,
  type ChatMessage,
  type SpeechSegment,
} from '../api';
import { useAuth } from '../auth/AuthContext';
import { VoiceSessionView } from '../components/VoiceSessionView';
import { useHandsFreeLoop } from '../hooks/useHandsFreeLoop';
import { useTranscript } from '../hooks/useTranscript';
import type { AppLanguage } from '../languages';
import {
  clearPausedConvo,
  loadPausedConvo,
  savePausedConvo,
  type PausedConvo,
} from '../pausedConvo';
import {
  containsEndPhrase,
  containsPausePhrase,
  containsResumePhrase,
  containsWakePhrase,
  stripWakePhrase,
} from '../phrases';
import { colors } from '../theme';

const PAUSED_COPY: Record<AppLanguage, string> = {
  english: 'Okay, paused. Say “resume conversation” when you’re ready to continue.',
  spanish: 'Vale, en pausa. Di “resume conversation” cuando quieras continuar.',
  french: 'D’accord, en pause. Dis “resume conversation” pour continuer.',
  german: 'Okay, pausiert. Sag „resume conversation“, wenn es weitergehen soll.',
  portuguese: 'Certo, em pausa. Diga “resume conversation” para continuar.',
};

const WELCOME_BACK = 'Seguimos donde lo dejamos.';

export function FreeConvoScreen() {
  const { user, profile } = useAuth();
  const nativeLanguage: AppLanguage = profile?.nativeLanguage ?? 'english';

  const [active, setActive] = useState(false);
  const [inConversation, setInConversation] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [saved, setSaved] = useState<PausedConvo | null>(null);
  const {
    messages,
    add: addMessage,
    clear: clearMessages,
    restore: restoreMessages,
    getMessages,
  } = useTranscript();

  const uid = user?.uid ?? null;
  const uidRef = useRef<string | null>(uid);
  const savedRef = useRef<PausedConvo | null>(null);
  const lastLangRef = useRef('spanish');
  const historyRef = useRef<ChatMessage[]>([]);
  const inConversationRef = useRef(false);
  const nativeRef = useRef<AppLanguage>(nativeLanguage);
  const pendingResumeRef = useRef<SpeechSegment[] | null>(null);
  const speakRef = useRef<
    (input: string | SpeechSegment[], language?: string) => Promise<string>
  >(async () => '');

  nativeRef.current = nativeLanguage;
  uidRef.current = uid;
  savedRef.current = saved;

  // Load any conversation left paused on this device.
  useEffect(() => {
    if (!uid) {
      setSaved(null);
      return;
    }
    let cancelled = false;
    void loadPausedConvo(uid).then((data) => {
      if (!cancelled) setSaved(data);
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  /** Save after every tutor turn so pausing (or a crash/call) never loses the thread. */
  const persistConvo = useCallback(
    async (lastReply: string, lastLanguage: string) => {
      lastLangRef.current = lastLanguage;
      const id = uidRef.current;
      if (!id) return;
      const data: PausedConvo = {
        history: historyRef.current,
        messages: getMessages(),
        lastReply,
        lastLanguage,
        savedAt: Date.now(),
      };
      setSaved(data);
      await savePausedConvo(id, data);
    },
    [getMessages],
  );

  const discardSaved = useCallback(async () => {
    setSaved(null);
    const id = uidRef.current;
    if (id) await clearPausedConvo(id);
  }, []);

  /** Load a saved conversation into state; returns what the tutor should say. */
  const restoreFrom = useCallback(
    (data: PausedConvo): SpeechSegment[] => {
      historyRef.current = data.history;
      restoreMessages(data.messages);
      addMessage('tutor', WELCOME_BACK);
      inConversationRef.current = true;
      setInConversation(true);
      const segments: SpeechSegment[] = [
        { text: WELCOME_BACK, language: 'spanish' },
      ];
      if (data.lastReply) {
        segments.push({
          text: data.lastReply,
          language: data.lastLanguage || 'spanish',
        });
      }
      return segments;
    },
    [addMessage, restoreMessages],
  );

  const onClip = useCallback(
    async (uri: string) => {
      const native = nativeRef.current;

      if (!inConversationRef.current) {
        const stt = await speechToText(uri, 'english');
        if (!stt.recognized || !stt.transcript.trim()) return;

        const spoken = stt.transcript.trim();
        // Before the wake phrase, only show a small "Heard" line (could be background noise).
        setHeardText(spoken);

        if (savedRef.current && containsResumePhrase(spoken)) {
          const segments = restoreFrom(savedRef.current);
          await speakRef.current(segments);
          return;
        }

        if (!containsWakePhrase(spoken)) return;

        inConversationRef.current = true;
        setInConversation(true);
        historyRef.current = [];
        clearMessages();
        addMessage('user', spoken);

        const afterWake = stripWakePhrase(spoken);
        const message =
          afterWake.length > 0
            ? afterWake
            : 'Hey Alek — I am ready to practice Spanish.';

        const chatResult = await chat(message, [], native);
        addMessage('tutor', chatResult.reply);

        if (chatResult.endSession) {
          inConversationRef.current = false;
          setInConversation(false);
          setActive(false);
          await speakRef.current(
            chatResult.reply || 'Okay, goodbye Alek. Great practice today.',
            chatResult.speakLanguage || native,
          );
          return;
        }

        historyRef.current = [
          { role: 'user', content: message },
          { role: 'assistant', content: chatResult.reply },
        ];
        const lang = chatResult.speakLanguage || 'spanish';
        await persistConvo(chatResult.reply, lang);
        await speakRef.current(chatResult.reply, lang);
        return;
      }

      // One upload; server recognizes Spanish + English in parallel.
      const byLang = await speechToTextLanguages(uri, ['spanish', 'english']);
      const englishText = byLang.english?.transcript?.trim() ?? '';
      const spanishText = byLang.spanish?.transcript?.trim() ?? '';
      const spoken = spanishText || englishText;

      if (containsEndPhrase(englishText) || containsEndPhrase(spanishText)) {
        addMessage('user', englishText || spoken);
        inConversationRef.current = false;
        setInConversation(false);
        setActive(false);
        await discardSaved();
        const farewell = 'Okay, goodbye Alek. Great practice today.';
        addMessage('tutor', farewell);
        await speakRef.current(farewell, native);
        return;
      }

      if (
        containsPausePhrase(englishText) ||
        containsPausePhrase(spanishText)
      ) {
        addMessage('user', englishText || spoken);
        const copy = PAUSED_COPY[native];
        addMessage('tutor', copy);
        const last = [...historyRef.current]
          .reverse()
          .find((m) => m.role === 'assistant');
        await persistConvo(last?.content ?? '', lastLangRef.current);
        inConversationRef.current = false;
        setInConversation(false);
        setActive(false);
        await speakRef.current(copy, native);
        return;
      }

      if (!spoken) return;

      addMessage('user', spoken);
      const chatResult = await chat(spoken, historyRef.current, native);
      addMessage('tutor', chatResult.reply);

      if (chatResult.endSession) {
        inConversationRef.current = false;
        setInConversation(false);
        setActive(false);
        await discardSaved();
        await speakRef.current(
          chatResult.reply,
          chatResult.speakLanguage || native,
        );
        return;
      }

      historyRef.current = [
        ...historyRef.current,
        { role: 'user' as const, content: spoken },
        { role: 'assistant' as const, content: chatResult.reply },
      ].slice(-20);

      const lang = chatResult.speakLanguage || 'spanish';
      await persistConvo(chatResult.reply, lang);
      await speakRef.current(chatResult.reply, lang);
    },
    [addMessage, clearMessages, discardSaved, persistConvo, restoreFrom],
  );

  const loop = useHandsFreeLoop({ active, onClip });
  speakRef.current = loop.speak;

  // Button-driven resume: speak once the loop is active.
  useEffect(() => {
    if (!active || !pendingResumeRef.current) return;
    const segments = pendingResumeRef.current;
    pendingResumeRef.current = null;
    void speakRef.current(segments);
  }, [active]);

  const start = () => {
    setHeardText('');
    clearMessages();
    historyRef.current = [];
    inConversationRef.current = false;
    setInConversation(false);
    loop.setError('');
    setActive(true);
  };

  const resume = () => {
    if (!saved) return;
    setHeardText('');
    loop.setError('');
    pendingResumeRef.current = restoreFrom(saved);
    setActive(true);
  };

  const end = () => {
    // The conversation is already autosaved, so ending from the button acts like a pause.
    setActive(false);
    inConversationRef.current = false;
    setInConversation(false);
  };

  if (!active) {
    const lastTutor = saved
      ? [...saved.messages].reverse().find((m) => m.role === 'tutor')?.text
      : undefined;
    const preview =
      lastTutor && lastTutor.length > 110
        ? `${lastTutor.slice(0, 110)}…`
        : lastTutor;

    return (
      <SafeAreaView style={styles.idle} edges={['top']}>
        <Text style={styles.kicker}>Free conversation</Text>
        <Text style={styles.title}>Practice Spanish by talking</Text>
        <Text style={styles.body}>
          Start when you’re ready — for example before a drive. After that it’s
          hands-free: say “hey Alek” to begin, “pause Alek” to continue later,
          and “goodbye Alek” to finish.
        </Text>

        {saved && (
          <View style={styles.pausedCard}>
            <Text style={styles.pausedKicker}>Paused conversation</Text>
            {!!preview && <Text style={styles.pausedPreview}>“{preview}”</Text>}
            <Text style={styles.pausedMeta}>
              {saved.messages.length} messages ·{' '}
              {new Date(saved.savedAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>How it works</Text>
          <Text style={styles.cardLine}>1. Tap Start conversation</Text>
          <Text style={styles.cardLine}>2. Say “hey Alek”</Text>
          <Text style={styles.cardLine}>3. Talk naturally in Spanish</Text>
          <Text style={styles.cardLine}>
            4. Say “pause Alek” to save your place, or “goodbye Alek” to finish
          </Text>
          {saved && (
            <Text style={styles.cardLine}>
              Later, say “resume conversation” to pick up where you left off
            </Text>
          )}
        </View>

        {saved ? (
          <>
            <TouchableOpacity
              style={[styles.cta, styles.ctaAuto]}
              onPress={resume}
            >
              <Text style={styles.ctaText}>Resume conversation</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={start}>
              <Text style={styles.secondaryText}>Start new conversation</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tertiary}
              onPress={() => void discardSaved()}
            >
              <Text style={styles.tertiaryText}>Discard paused conversation</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={[styles.cta, styles.ctaAuto]} onPress={start}>
            <Text style={styles.ctaText}>Start conversation</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    );
  }

  const waitingHint = saved
    ? '“hey Alek” or “resume conversation”'
    : '“hey Alek”';

  const statusHint =
    loop.status === 'idle'
      ? inConversation
        ? 'Starting next turn…'
        : `Listening for ${waitingHint}…`
      : loop.status === 'recording'
        ? inConversation
          ? loop.heardSpeech
            ? 'Got it — pause when finished'
            : 'Your turn — speak now'
          : loop.heardSpeech
            ? `Heard you — listening for ${waitingHint}`
            : `Listening for ${waitingHint}…`
        : loop.status === 'processing'
          ? 'Thinking…'
          : 'Tutor speaking…';

  return (
    <VoiceSessionView
      title="Free conversation"
      subtitle={
        inConversation
          ? 'Say “pause Alek” to save your place · “goodbye Alek” to end'
          : saved
            ? 'Waiting for “hey Alek” or “resume conversation”'
            : 'Waiting for “hey Alek”'
      }
      status={loop.status}
      isRecording={loop.isRecording}
      heardSpeech={loop.heardSpeech}
      meterLabel={loop.meterLabel}
      messages={messages}
      heardText={heardText}
      error={loop.error}
      statusHint={statusHint}
      accent="convo"
      endLabel="Stop (saves your place)"
      onEnd={end}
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
    color: colors.accent,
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
    marginBottom: 22,
  },
  pausedCard: {
    backgroundColor: colors.accentSoft,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.accent,
    marginBottom: 14,
  },
  pausedKicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pausedPreview: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 8,
  },
  pausedMeta: {
    color: colors.textSoft,
    fontSize: 13,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  cardLine: {
    color: colors.textMuted,
    fontSize: 15,
    marginBottom: 6,
  },
  cta: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  ctaAuto: {
    marginTop: 'auto',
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
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  tertiary: {
    marginTop: 6,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tertiaryText: {
    color: colors.textSoft,
    fontSize: 14,
  },
});
