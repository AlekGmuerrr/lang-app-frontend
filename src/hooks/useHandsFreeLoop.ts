import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import {
  AudioModule,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';

import { textToSpeech, type SpeechSegment } from '../api';
import {
  AZURE_WAV_PRESET,
  MAX_RECORDING_MS,
  MIN_RECORDING_MS_BEFORE_SILENCE_STOP,
  SILENCE_DURATION_MS,
  SPEECH_METERING_THRESHOLD_DB,
} from '../recordingPreset';

export type LoopStatus = 'idle' | 'recording' | 'processing' | 'speaking';

type Options = {
  active: boolean;
  onClip: (uri: string) => Promise<void>;
};

export function useHandsFreeLoop({ active, onClip }: Options) {
  const recorder = useAudioRecorder(AZURE_WAV_PRESET);
  const recorderState = useAudioRecorderState(recorder, 100);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [status, setStatus] = useState<LoopStatus>('idle');
  const [meterLabel, setMeterLabel] = useState('');
  const [heardSpeech, setHeardSpeech] = useState(false);
  const [error, setError] = useState('');

  const activeRef = useRef(active);
  const statusRef = useRef<LoopStatus>('idle');
  const onClipRef = useRef(onClip);
  const heardSpeechRef = useRef(false);
  const silenceStartedAtRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const processingRef = useRef(false);
  const awaitingPlaybackEndRef = useRef(false);
  const wasPlayingRef = useRef(false);
  const spokeThisTurnRef = useRef(false);
  const listenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startListeningRef = useRef<() => Promise<void>>(async () => {});
  const stopAndProcessRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    onClipRef.current = onClip;
  }, [onClip]);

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
        Alert.alert('Microphone permission is required for speaking practice.');
        setError('Microphone permission denied.');
        return;
      }
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    })();
  }, []);

  const startListening = useCallback(async () => {
    if (!activeRef.current) return;
    if (processingRef.current) return;
    if (awaitingPlaybackEndRef.current) return;
    if (recorder.isRecording || statusRef.current === 'recording') return;
    if (statusRef.current === 'speaking' || statusRef.current === 'processing') return;

    try {
      setError('');
      heardSpeechRef.current = false;
      setHeardSpeech(false);
      silenceStartedAtRef.current = null;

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
      if (activeRef.current) scheduleListen(1200);
    }
  }, [player, recorder, scheduleListen]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const resumeAfterSpeech = useCallback(() => {
    awaitingPlaybackEndRef.current = false;
    wasPlayingRef.current = false;
    setStatus('idle');
    if (activeRef.current) scheduleListen(500);
  }, [scheduleListen]);

  const speak = useCallback(
    async (input: string | SpeechSegment[], language = 'spanish') => {
      const segments: SpeechSegment[] = Array.isArray(input)
        ? input
        : [{ text: input, language }];
      const display = segments.map((s) => s.text).join(' ');
      spokeThisTurnRef.current = true;
      const audioUri = await textToSpeech(segments);
      awaitingPlaybackEndRef.current = true;
      wasPlayingRef.current = false;
      player.replace(audioUri);
      player.play();
      setStatus('speaking');

      const estimatedMs = Math.min(20000, Math.max(3000, display.length * 90));
      setTimeout(() => {
        if (awaitingPlaybackEndRef.current) resumeAfterSpeech();
      }, estimatedMs);

      return display;
    },
    [player, resumeAfterSpeech],
  );

  const stopAndProcess = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    clearListenTimer();
    spokeThisTurnRef.current = false;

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

      await onClipRef.current(uri);

      // If speak() already started playback, it owns the resume cycle.
      if (!spokeThisTurnRef.current && activeRef.current) {
        setStatus('idle');
        scheduleListen(350);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      if (activeRef.current) {
        setStatus('idle');
        scheduleListen(800);
      } else {
        setStatus('idle');
      }
    } finally {
      processingRef.current = false;
    }
  }, [recorder, scheduleListen]);

  useEffect(() => {
    stopAndProcessRef.current = stopAndProcess;
  }, [stopAndProcess]);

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

  useEffect(() => {
    if (playerStatus.playing) {
      wasPlayingRef.current = true;
      return;
    }
    if (awaitingPlaybackEndRef.current && wasPlayingRef.current && !playerStatus.playing) {
      resumeAfterSpeech();
    }
  }, [playerStatus.playing, resumeAfterSpeech]);

  useEffect(() => {
    if (!active) {
      clearListenTimer();
      processingRef.current = false;
      awaitingPlaybackEndRef.current = false;
      wasPlayingRef.current = false;
      try {
        if (recorder.isRecording) void recorder.stop();
      } catch {
        // ignore
      }
      try {
        player.pause();
      } catch {
        // ignore
      }
      setStatus('idle');
      setMeterLabel('');
      setHeardSpeech(false);
      return;
    }

    scheduleListen(500);
    const id = setInterval(() => {
      if (!activeRef.current) return;
      if (processingRef.current) return;
      if (awaitingPlaybackEndRef.current) return;
      if (recorder.isRecording) return;
      if (statusRef.current === 'idle') {
        void startListeningRef.current();
      }
    }, 1500);

    return () => {
      clearInterval(id);
      clearListenTimer();
    };
  }, [active, player, recorder, scheduleListen]);

  return {
    status,
    meterLabel,
    heardSpeech,
    error,
    setError,
    isRecording: recorderState.isRecording || status === 'recording',
    speak,
  };
}
