import { AudioQuality, IOSOutputFormat, type RecordingOptions } from 'expo-audio';

/**
 * 16 kHz mono PCM WAV — matches what the Azure STT REST endpoint expects.
 * Tuned for iOS first; Android WAV support varies by device.
 */
export const AZURE_WAV_PRESET: RecordingOptions = {
  extension: '.wav',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  isMeteringEnabled: true,
  android: {
    extension: '.wav',
    outputFormat: 'default',
    audioEncoder: 'default',
  },
  ios: {
    extension: '.wav',
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/webm',
    bitsPerSecond: 128000,
  },
};

/** Metering is in dB (roughly -160 quiet → 0 loud). Above this counts as speech. */
export const SPEECH_METERING_THRESHOLD_DB = -45;
/** Auto-stop after this much continuous silence once speech was heard. */
export const SILENCE_DURATION_MS = 1500;
/** Ignore silence until the clip is at least this long (avoids instant stop). */
export const MIN_RECORDING_MS_BEFORE_SILENCE_STOP = 600;
/** Hard cap so a turn never hangs waiting for silence / a button press. */
export const MAX_RECORDING_MS = 10000;
