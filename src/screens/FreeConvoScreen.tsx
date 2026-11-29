import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { chat, speechToText, type ChatMessage } from '../api';
import { VoiceSessionView } from '../components/VoiceSessionView';
import { useHandsFreeLoop } from '../hooks/useHandsFreeLoop';
import {
  containsEndPhrase,
  containsWakePhrase,
  stripWakePhrase,
} from '../phrases';
import { colors } from '../theme';

export function FreeConvoScreen() {
  const [active, setActive] = useState(false);
  const [inConversation, setInConversation] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');

  const historyRef = useRef<ChatMessage[]>([]);
  const inConversationRef = useRef(false);
  const speakRef = useRef<
    (input: string, language?: string) => Promise<string>
  >(async () => '');

  const onClip = useCallback(async (uri: string) => {
    if (!inConversationRef.current) {
      const stt = await speechToText(uri, 'english');
      if (!stt.recognized || !stt.transcript.trim()) return;

      const spoken = stt.transcript.trim();
      setTranscript(spoken);
      if (!containsWakePhrase(spoken)) return;

      inConversationRef.current = true;
      setInConversation(true);
      historyRef.current = [];

      const afterWake = stripWakePhrase(spoken);
      const message =
        afterWake.length > 0
          ? afterWake
          : 'Hey Alek — I am ready to practice Spanish.';

      const chatResult = await chat(message, []);
      setReply(chatResult.reply);

      if (chatResult.endSession) {
        inConversationRef.current = false;
        setInConversation(false);
        setActive(false);
        await speakRef.current(
          chatResult.reply || 'Okay, goodbye Alek. Great practice today.',
          'english',
        );
        return;
      }

      historyRef.current = [
        { role: 'user', content: message },
        { role: 'assistant', content: chatResult.reply },
      ];
      await speakRef.current(chatResult.reply, 'spanish');
      return;
    }

    const [spanishStt, englishStt] = await Promise.all([
      speechToText(uri, 'spanish'),
      speechToText(uri, 'english'),
    ]);

    const englishText = englishStt.transcript?.trim() ?? '';
    const spanishText = spanishStt.transcript?.trim() ?? '';
    const spoken = spanishText || englishText;
    setTranscript(spoken || englishText);

    if (containsEndPhrase(englishText) || containsEndPhrase(spanishText)) {
      inConversationRef.current = false;
      setInConversation(false);
      setActive(false);
      const farewell = 'Okay, goodbye Alek. Great practice today.';
      setReply(farewell);
      await speakRef.current(farewell, 'english');
      return;
    }

    if (!spoken) return;

    const chatResult = await chat(spoken, historyRef.current);
    setReply(chatResult.reply);

    if (chatResult.endSession) {
      inConversationRef.current = false;
      setInConversation(false);
      setActive(false);
      await speakRef.current(chatResult.reply, 'english');
      return;
    }

    historyRef.current = [
      ...historyRef.current,
      { role: 'user' as const, content: spoken },
      { role: 'assistant' as const, content: chatResult.reply },
    ].slice(-20);

    await speakRef.current(chatResult.reply, 'spanish');
  }, []);

  const loop = useHandsFreeLoop({ active, onClip });
  speakRef.current = loop.speak;

  const start = () => {
    setTranscript('');
    setReply('');
    historyRef.current = [];
    inConversationRef.current = false;
    setInConversation(false);
    loop.setError('');
    setActive(true);
  };

  const end = () => {
    setActive(false);
    inConversationRef.current = false;
    setInConversation(false);
  };

  if (!active) {
    return (
      <View style={styles.idle}>
        <Text style={styles.kicker}>Free conversation</Text>
        <Text style={styles.title}>Practice Spanish by talking</Text>
        <Text style={styles.body}>
          Start when you’re ready — for example before a drive. After that it’s
          hands-free: say “hey Alek” to begin and “goodbye Alek” to finish.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>How it works</Text>
          <Text style={styles.cardLine}>1. Tap Start conversation</Text>
          <Text style={styles.cardLine}>2. Say “hey Alek”</Text>
          <Text style={styles.cardLine}>3. Talk naturally in Spanish</Text>
          <Text style={styles.cardLine}>4. Say “goodbye Alek” when done</Text>
        </View>

        <TouchableOpacity style={styles.cta} onPress={start}>
          <Text style={styles.ctaText}>Start conversation</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusHint =
    loop.status === 'idle'
      ? inConversation
        ? 'Starting next turn…'
        : 'Listening for “hey Alek”…'
      : loop.status === 'recording'
        ? inConversation
          ? loop.heardSpeech
            ? 'Got it — pause when finished'
            : 'Your turn — speak now'
          : loop.heardSpeech
            ? 'Heard you — listening for “hey Alek”'
            : 'Listening for “hey Alek”…'
        : loop.status === 'processing'
          ? 'Thinking…'
          : 'Tutor speaking…';

  return (
    <VoiceSessionView
      title="Free conversation"
      subtitle={
        inConversation
          ? 'Session active · say “goodbye Alek” to end'
          : 'Waiting for “hey Alek”'
      }
      status={loop.status}
      isRecording={loop.isRecording}
      heardSpeech={loop.heardSpeech}
      meterLabel={loop.meterLabel}
      transcript={transcript}
      reply={reply}
      error={loop.error}
      statusHint={statusHint}
      accent="convo"
      onEnd={end}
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
  card: {
    backgroundColor: colors.bgCard,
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
});
