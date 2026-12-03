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
  NO_METERING_FALLBACK_MS,
  SILENCE_DURATION_MS,
  SPEECH_METERING_THRESHOLD_DB,
  SPEECH_PEAK_DROP_DB,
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
  const speechPeakDbRef = useRef(-160);
  const lastLoudAtRef = useRef<number | null>(null);
  const silenceStartedAtRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const idleStartedAtRef = useRef<number | null>(null);
  const processingRef = useRef(false);
  const awaitingPlaybackEndRef = useRef(false);
  const wasPlayingRef = useRef(false);
  const spokeThisTurnRef = useRef(false);
  const listenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playbackWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playbackPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startListeningRef = useRef<() => Promise<void>>(async () => {});
  const stopAndProcessRef = useRef<() => Promise<void>>(async () => {});
  const playerRef = useRef(player);
  playerRef.current = player;

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    statusRef.current = status;
    if (status === 'idle' && activeRef.current) {
      if (idleStartedAtRef.current == null) idleStartedAtRef.current = Date.now();
    } else {
      idleStartedAtRef.current = null;
    }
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

  const clearPlaybackWatchdog = () => {
    if (playbackWatchdogRef.current) {
      clearTimeout(playbackWatchdogRef.current);
      playbackWatchdogRef.current = null;
    }
    if (playbackPollRef.current) {
      clearInterval(playbackPollRef.current);
      playbackPollRef.current = null;
    }
  };

  const scheduleListen = useCallback((delayMs = 250) => {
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

  const resetSpeechDetection = () => {
    heardSpeechRef.current = false;
    speechPeakDbRef.current = -160;
    lastLoudAtRef.current = null;
    silenceStartedAtRef.current = null;
    setHeardSpeech(false);
    setMeterLabel('');
  };

  const startListening = useCallback(async () => {
    if (!activeRef.current) return;
    if (processingRef.current) return;
    if (awaitingPlaybackEndRef.current) return;
    if (recorder.isRecording || statusRef.current === 'recording') return;
    if (statusRef.current === 'speaking' || statusRef.current === 'processing') return;

    try {
      setError('');
      resetSpeechDetection();

      // Ensure tutor audio is fully stopped before opening the mic.
      try {
        if (playerRef.current.playing) {
          playerRef.current.pause();
        }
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
      idleStartedAtRef.current = null;
      setStatus('recording');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start listening.');
      setStatus('idle');
      if (activeRef.current) scheduleListen(800);
    }
  }, [recorder, scheduleListen]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const resumeAfterSpeech = useCallback(() => {
    clearPlaybackWatchdog();
    awaitingPlaybackEndRef.current = false;
    wasPlayingRef.current = false;
    try {
      if (playerRef.current.playing) playerRef.current.pause();
    } catch {
      // ignore
    }
    setStatus('idle');
    if (activeRef.current) scheduleListen(400);
  }, [scheduleListen]);

  const speak = useCallback(
    async (input: string | SpeechSegment[], language = 'spanish') => {
      const segments: SpeechSegment[] = Array.isArray(input)
        ? input
        : [{ text: input, language }];
      const display = segments.map((s) => s.text).join(' ');
      spokeThisTurnRef.current = true;

      // Block mic immediately — including during TTS network fetch.
      clearListenTimer();
      clearPlaybackWatchdog();
      awaitingPlaybackEndRef.current = true;
      wasPlayingRef.current = false;
      setStatus('speaking');

      try {
        if (recorder.isRecording) {
          await recorder.stop();
        }
      } catch {
        // ignore
      }

      const audioUri = await textToSpeech(segments);
      if (!activeRef.current) {
        awaitingPlaybackEndRef.current = false;
        return display;
      }

      player.replace(audioUri);
      player.play();

      // Poll playback directly — playerStatus alone can miss end events.
      let sawPlay = false;
      playbackPollRef.current = setInterval(() => {
        if (!awaitingPlaybackEndRef.current) return;
        let playing = false;
        try {
          playing = Boolean(playerRef.current.playing);
        } catch {
          playing = false;
        }
        if (playing) {
          sawPlay = true;
          wasPlayingRef.current = true;
          return;
        }
        if (sawPlay) {
          resumeAfterSpeech();
        }
      }, 150);

      // Hard ceiling so a stuck player never blocks lessons forever.
      const estimatedMs = Math.min(45000, Math.max(10000, display.length * 120));
      playbackWatchdogRef.current = setTimeout(() => {
        if (awaitingPlaybackEndRef.current) {
          resumeAfterSpeech();
        }
      }, estimatedMs);

      return display;
    },
    [player, recorder, resumeAfterSpeech],
  );

  const stopAndProcess = useCallback(async () => {
    if (processingRef.current) return;
    if (statusRef.current !== 'recording' && !recorder.isRecording) return;

    processingRef.current = true;
    clearListenTimer();
    spokeThisTurnRef.current = false;

    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
      setStatus('processing');
      resetSpeechDetection();
      recordingStartedAtRef.current = null;

      const uri = recorder.uri;
      if (!uri) {
        throw new Error('No recording URI available.');
      }

      await onClipRef.current(uri);

      // If speak() already started playback, it owns the resume cycle.
      if (!spokeThisTurnRef.current && activeRef.current) {
        setStatus('idle');
        scheduleListen(220);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      if (activeRef.current) {
        setStatus('idle');
        scheduleListen(500);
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

  // Dedicated silence / max-duration watchdog while recording.
  useEffect(() => {
    if (status !== 'recording') return;

    const id = setInterval(() => {
      if (!activeRef.current) return;
      if (processingRef.current) return;
      if (statusRef.current !== 'recording') return;

      const now = Date.now();
      const elapsed = recordingStartedAtRef.current
        ? now - recordingStartedAtRef.current
        : 0;

      if (elapsed >= MAX_RECORDING_MS) {
        void stopAndProcessRef.current();
        return;
      }

      let metering: number | undefined;
      let isRecording = false;
      try {
        const snap = recorder.getStatus();
        isRecording = Boolean(snap.isRecording);
        metering =
          typeof snap.metering === 'number' ? snap.metering : undefined;
      } catch {
        isRecording = recorder.isRecording;
      }

      if (!isRecording && elapsed >= NO_METERING_FALLBACK_MS) {
        void stopAndProcessRef.current();
        return;
      }

      if (typeof metering !== 'number') {
        if (elapsed >= NO_METERING_FALLBACK_MS) {
          void stopAndProcessRef.current();
        }
        return;
      }

      setMeterLabel(`${metering.toFixed(0)} dB`);

      if (metering > SPEECH_METERING_THRESHOLD_DB) {
        heardSpeechRef.current = true;
        setHeardSpeech(true);
        speechPeakDbRef.current = Math.max(speechPeakDbRef.current, metering);
        lastLoudAtRef.current = now;
        silenceStartedAtRef.current = null;
        return;
      }

      if (!heardSpeechRef.current) {
        if (elapsed >= NO_METERING_FALLBACK_MS + 1000) {
          void stopAndProcessRef.current();
        }
        return;
      }

      if (elapsed < MIN_RECORDING_MS_BEFORE_SILENCE_STOP) return;

      const isSilent =
        metering <= SPEECH_METERING_THRESHOLD_DB ||
        metering <= speechPeakDbRef.current - SPEECH_PEAK_DROP_DB;

      if (!isSilent) {
        silenceStartedAtRef.current = null;
        return;
      }

      if (silenceStartedAtRef.current == null) {
        silenceStartedAtRef.current = now;
      }

      const silentFor = now - silenceStartedAtRef.current;
      const sinceLoud =
        lastLoudAtRef.current != null ? now - lastLoudAtRef.current : 0;

      if (
        silentFor >= SILENCE_DURATION_MS ||
        sinceLoud >= SILENCE_DURATION_MS + 200
      ) {
        void stopAndProcessRef.current();
      }
    }, 120);

    return () => clearInterval(id);
  }, [status, recorder]);

  // Backup: player status hook (in addition to playback poll).
  useEffect(() => {
    if (playerStatus.playing) {
      wasPlayingRef.current = true;
      return;
    }
    if (
      awaitingPlaybackEndRef.current &&
      wasPlayingRef.current &&
      !playerStatus.playing
    ) {
      resumeAfterSpeech();
    }
  }, [playerStatus.playing, resumeAfterSpeech]);

  useEffect(() => {
    if (!active) {
      clearListenTimer();
      clearPlaybackWatchdog();
      processingRef.current = false;
      awaitingPlaybackEndRef.current = false;
      wasPlayingRef.current = false;
      idleStartedAtRef.current = null;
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
      resetSpeechDetection();
      return;
    }

    // Soft start for free-convo wake listening. Lesson openers call speak()
    // immediately and clear this timer so the mic stays closed during TTS.
    scheduleListen(600);

    const id = setInterval(() => {
      if (!activeRef.current) return;
      if (processingRef.current) return;
      if (recorder.isRecording) return;
      if (statusRef.current === 'recording') return;
      if (statusRef.current === 'speaking') return;
      if (statusRef.current === 'processing') return;

      // If playback flag got stuck, clear it after a short idle stall.
      if (awaitingPlaybackEndRef.current) {
        const idleFor = idleStartedAtRef.current
          ? Date.now() - idleStartedAtRef.current
          : 0;
        if (statusRef.current === 'idle' && idleFor > 2500) {
          awaitingPlaybackEndRef.current = false;
          wasPlayingRef.current = false;
          clearPlaybackWatchdog();
        } else {
          return;
        }
      }

      if (statusRef.current === 'idle') {
        void startListeningRef.current();
      }
    }, 700);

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
