import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ChatMessage } from './api';
import type { TranscriptMessage } from './hooks/useTranscript';

/** A free conversation saved on this device so it can be picked up later. */
export type PausedConvo = {
  history: ChatMessage[];
  messages: TranscriptMessage[];
  /** Last tutor reply and the language it was spoken in — replayed on resume. */
  lastReply: string;
  lastLanguage: string;
  savedAt: number;
};

function key(uid: string) {
  return `paused_convo_v1:${uid}`;
}

export async function loadPausedConvo(uid: string): Promise<PausedConvo | null> {
  try {
    const raw = await AsyncStorage.getItem(key(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PausedConvo;
    if (!Array.isArray(parsed.history) || !Array.isArray(parsed.messages)) {
      return null;
    }
    if (parsed.messages.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function savePausedConvo(
  uid: string,
  convo: PausedConvo,
): Promise<void> {
  try {
    await AsyncStorage.setItem(key(uid), JSON.stringify(convo));
  } catch {
    // non-fatal
  }
}

export async function clearPausedConvo(uid: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key(uid));
  } catch {
    // non-fatal
  }
}
