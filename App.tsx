import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AudioModule,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { StatusBar } from 'expo-status-bar';

import { chat, speechToText, textToSpeech, type ChatMessage } from './src/api';
import { API_BASE_URL } from './src/config';
import {
  containsEndPhrase,
  containsWakePhrase,
  stripWakePhrase,
} from './src/phrases';
import {
  AZURE_WAV_PRESET,
  MAX_RECORDING_MS,
  MIN_RECORDING_MS_BEFORE_SILENCE_STOP,
  SILENCE_DURATION_MS,
  SPEECH_METERING_THRESHOLD_DB,
} from './src/recordingPreset';

type Mode = 'waiting' | 'session';
type AppStatus = 'idle' | 'recording' | 'processing' | 'speaking';

export default function App() {
  const recorder = useAudioRecorder(AZURE_WAV_PRESET);
  const recorderState = useAudioRecorderState(recorder, 100);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [mode, setMode] = useState<Mode>('waiting');
  const [status, setStatus] = useState<AppStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [meterLabel, setMeterLabel] = useState('');
  const [heardSpeech, setHeardSpeech] = useState(false);
  const [history, setHistory] = useState<ChatMessage[]>([]);

  const modeRef = useRef<Mode>('waiting');
  const statusRef = useRef<AppStatus>('idle');
  const historyRef = useRef<ChatMessage[]>([]);
  const heardSpeechRef = useRef(false);
  const silenceStartedAtRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const processingRef = useRef(false);
  const listeningEnabledRef = useRef(true);
  const awaitingPlaybackEndRef = useRef(false);
  const wasPlayingRef = useRef(false);
  const listenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startListeningRef = useRef<() => Promise<void>>(async () => {});
  const stopAndProcessRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const clearListenTimer = () => {
    if (listenTimerRef.current) {
      clearTimeout(listenTimerRef.current);
      listenTimerRef.current = null;
    }
  };

  const scheduleListen = useCallback((delayMs = 400) => {
    clearListenTimer();
    listenTimerRef.current = setTimeout(() => {
      void startListeningRef.current();
    }, delayMs);
  }, []);

  useEffect(() => {
    (async () => {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Microphone permission is required to practice speaking.');
        listeningEnabledRef.current = false;
        return;
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    })();
  }, []);

  const startListening = useCallback(async () => {
    if (!listeningEnabledRef.current) return;
    if (processingRef.current) return;
    if (awaitingPlaybackEndRef.current) return;
    if (recorder.isRecording || statusRef.current === 'recording') return;
    if (statusRef.current === 'speaking' || statusRef.current === 'processing') return;

    try {
      setError('');
      heardSpeechRef.current = false;
      setHeardSpeech(false);
      silenceStartedAtRef.current = null;

      // Ensure we own the audio session for recording after TTS playback.
      try {
        player.pause();
      } catch {
        // ignore
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      recordingStartedAtRef.current = Date.now();
      setStatus('recording');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start listening.');
      setStatus('idle');
      scheduleListen(1200);
    }
  }, [player, recorder, scheduleListen]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const resumeAfterSpeech = useCallback(() => {
    awaitingPlaybackEndRef.current = false;
    wasPlayingRef.current = false;
    setStatus('idle');
    scheduleListen(500);
  }, [scheduleListen]);

  const endSession = useCallback(
    async (farewell?: string) => {
      setMode('waiting');
      modeRef.current = 'waiting';
      setHistory([]);
      historyRef.current = [];
      if (farewell) {
        setReply(farewell);
        try {
          const audioUri = await textToSpeech(farewell);
          awaitingPlaybackEndRef.current = true;
          wasPlayingRef.current = false;
          player.replace(audioUri);
          player.play();
          setStatus('speaking');
          // Fallback resume back to wake-word listening.
          setTimeout(() => {
            if (awaitingPlaybackEndRef.current) resumeAfterSpeech();
          }, Math.min(12000, Math.max(2500, farewell.length * 90)));
          return;
        } catch {
          // Fall through
        }
      }
      resumeAfterSpeech();
    },
    [player, resumeAfterSpeech],
  );

  const speakAndContinue = useCallback(
    async (text: string) => {
      const audioUri = await textToSpeech(text);
      awaitingPlaybackEndRef.current = true;
      wasPlayingRef.current = false;
      player.replace(audioUri);
      player.play();
      setStatus('speaking');

      const estimatedMs = Math.min(20000, Math.max(3000, text.length * 90));
      setTimeout(() => {
        if (awaitingPlaybackEndRef.current) resumeAfterSpeech();
      }, estimatedMs);
    },
    [player, resumeAfterSpeech],
  );

  const stopAndProcess = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    clearListenTimer();

    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
      setStatus('processing');
      heardSpeechRef.current = false;
      setHeardSpeech(false);
      silenceStartedAtRef.current = null;
      recordingStartedAtRef.current = null;
      setMeterLabel('');

      const uri = recorder.uri;
      if (!uri) {
        throw new Error('No recording URI available.');
      }

      if (modeRef.current === 'waiting') {
        const stt = await speechToText(uri, 'english');
        if (!stt.recognized || !stt.transcript.trim()) {
          resumeAfterSpeech();
          return;
        }

        const spoken = stt.transcript.trim();
        setTranscript(spoken);

        if (!containsWakePhrase(spoken)) {
          resumeAfterSpeech();
          return;
        }

        setMode('session');
        modeRef.current = 'session';
        setHistory([]);
        historyRef.current = [];

        const afterWake = stripWakePhrase(spoken);
        const message =
          afterWake.length > 0
            ? afterWake
            : 'Hey Alek — I am ready to practice Spanish.';

        const chatResult = await chat(message, []);
        setReply(chatResult.reply);

        if (chatResult.endSession) {
          await endSession(chatResult.reply);
          return;
        }

        const nextHistory: ChatMessage[] = [
          { role: 'user', content: message },
          { role: 'assistant', content: chatResult.reply },
        ];
        setHistory(nextHistory);
        historyRef.current = nextHistory;
        await speakAndContinue(chatResult.reply);
        return;
      }

      // Active session: Spanish for conversation + English in parallel for "goodbye Alek".
      const [spanishStt, englishStt] = await Promise.all([
        speechToText(uri, 'spanish'),
        speechToText(uri, 'english'),
      ]);

      const englishText = englishStt.transcript?.trim() ?? '';
      const spanishText = spanishStt.transcript?.trim() ?? '';
      const spoken = spanishText || englishText;
      setTranscript(spoken || englishText);

      if (containsEndPhrase(englishText) || containsEndPhrase(spanishText)) {
        await endSession('Okay, goodbye Alek. Great practice today.');
        return;
      }

      if (!spoken) {
        resumeAfterSpeech();
        return;
      }

      const chatResult = await chat(spoken, historyRef.current);
      setReply(chatResult.reply);

      if (chatResult.endSession) {
        await endSession(chatResult.reply);
        return;
      }

      const nextHistory = [
        ...historyRef.current,
        { role: 'user' as const, content: spoken },
        { role: 'assistant' as const, content: chatResult.reply },
      ].slice(-20);
      setHistory(nextHistory);
      historyRef.current = nextHistory;
      await speakAndContinue(chatResult.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      resumeAfterSpeech();
    } finally {
      processingRef.current = false;
    }
  }, [endSession, recorder, resumeAfterSpeech, speakAndContinue]);

  useEffect(() => {
    stopAndProcessRef.current = stopAndProcess;
  }, [stopAndProcess]);

  // Auto-stop on silence, or at a hard max duration (no button needed).
  useEffect(() => {
    if (status !== 'recording' || !recorderState.isRecording) return;

    const now = Date.now();
    const elapsed = recordingStartedAtRef.current
      ? now - recordingStartedAtRef.current
      : 0;

    if (elapsed >= MAX_RECORDING_MS) {
      void stopAndProcessRef.current();
      return;
    }

    const metering = recorderState.metering;
    if (typeof metering !== 'number') return;

    setMeterLabel(`${metering.toFixed(0)} dB`);

    if (metering > SPEECH_METERING_THRESHOLD_DB) {
      heardSpeechRef.current = true;
      setHeardSpeech(true);
      silenceStartedAtRef.current = null;
      return;
    }

    if (!heardSpeechRef.current) return;
    if (elapsed < MIN_RECORDING_MS_BEFORE_SILENCE_STOP) return;

    if (silenceStartedAtRef.current == null) {
      silenceStartedAtRef.current = now;
      return;
    }

    if (now - silenceStartedAtRef.current >= SILENCE_DURATION_MS) {
      void stopAndProcessRef.current();
    }
  }, [recorderState.isRecording, recorderState.metering, status]);

  // After tutor audio finishes, listen again automatically.
  useEffect(() => {
    if (playerStatus.playing) {
      wasPlayingRef.current = true;
      return;
    }

    if (awaitingPlaybackEndRef.current && wasPlayingRef.current && !playerStatus.playing) {
      resumeAfterSpeech();
    }
  }, [playerStatus.playing, resumeAfterSpeech]);

  // Watchdog: if we ever sit idle, keep the hands-free loop alive.
  useEffect(() => {
    const id = setInterval(() => {
      if (!listeningEnabledRef.current) return;
      if (processingRef.current) return;
      if (awaitingPlaybackEndRef.current) return;
      if (recorder.isRecording) return;
      if (statusRef.current === 'idle') {
        void startListeningRef.current();
      }
    }, 1500);
    return () => clearInterval(id);
  }, [recorder]);

  // Kick off the first listening loop.
  useEffect(() => {
    scheduleListen(700);
    return () => clearListenTimer();
  }, [scheduleListen]);

  const isRecording = recorderState.isRecording || status === 'recording';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.title}>Language Practice</Text>
      <Text style={styles.subtitle}>
        Hands-free · “hey Alek” to start · “goodbye Alek” to end
      </Text>
      <Text style={styles.apiHint}>API: {API_BASE_URL}</Text>

      <View
        style={[
          styles.modePill,
          mode === 'session' ? styles.modePillActive : styles.modePillWaiting,
        ]}
      >
        <Text style={styles.modePillText}>
          {mode === 'session' ? 'Session active' : 'Waiting for “hey Alek”'}
        </Text>
      </View>

      <View
        style={[
          styles.micButton,
          isRecording && styles.micButtonActive,
          mode === 'session' && !isRecording && styles.micButtonSession,
          status === 'processing' && styles.micButtonBusy,
        ]}
      >
        {status === 'processing' ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.micText}>
            {isRecording ? 'Listening' : status === 'speaking' ? 'Speaking' : 'Ready'}
          </Text>
        )}
      </View>

      <Text style={styles.statusLabel}>
        {status === 'idle' &&
          (mode === 'session' ? 'Starting next turn…' : 'Starting mic…')}
        {status === 'recording' &&
          (mode === 'waiting'
            ? heardSpeech
              ? 'Heard you — listening for “hey Alek”'
              : 'Listening for “hey Alek”…'
            : heardSpeech
              ? 'Got it — pause when finished'
              : 'Your turn — speak now')}
        {status === 'processing' && 'Thinking…'}
        {status === 'speaking' && 'Tutor speaking…'}
      </Text>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  apiHint: {
    color: '#555',
    fontSize: 11,
    marginBottom: 16,
  },
  modePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 28,
  },
  modePillWaiting: {
    backgroundColor: '#1f2937',
  },
  modePillActive: {
    backgroundColor: '#14532d',
  },
  modePillText: {
    color: '#e5e7eb',
    fontSize: 13,
    fontWeight: '500',
  },
  micButton: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonActive: {
    backgroundColor: '#dc2626',
  },
  micButtonSession: {
    backgroundColor: '#16a34a',
  },
  micButtonBusy: {
    opacity: 0.7,
  },
  micText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  statusLabel: {
    color: '#aaa',
    marginTop: 20,
    marginBottom: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  meter: {
    color: '#555',
    fontSize: 12,
    marginBottom: 16,
  },
  bubble: {
    alignSelf: 'stretch',
    backgroundColor: '#1c1c1c',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  bubbleLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 4,
  },
  bubbleText: {
    color: '#fff',
    fontSize: 16,
  },
  error: {
    color: '#f87171',
    marginTop: 12,
    textAlign: 'center',
  },
});
