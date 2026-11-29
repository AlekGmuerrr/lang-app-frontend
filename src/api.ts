import { File, Paths } from 'expo-file-system';

import { API_BASE_URL, PRACTICE_LANGUAGE } from './config';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatResponse = {
  endSession: boolean;
  reply: string;
};

export type SpeechToTextResponse = {
  transcript: string;
  recognized: boolean;
};

export async function speechToText(
  audioUri: string,
  language: string = PRACTICE_LANGUAGE,
): Promise<SpeechToTextResponse> {
  const audioResponse = await fetch(audioUri);
  const audioBuffer = await audioResponse.arrayBuffer();

  const response = await fetch(
    `${API_BASE_URL}/speechToText?language=${encodeURIComponent(language)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000',
        Accept: 'application/json',
      },
      body: audioBuffer,
    },
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`STT failed (${response.status}): ${errText}`);
  }

  return (await response.json()) as SpeechToTextResponse;
}

export async function chat(
  message: string,
  history: ChatMessage[] = [],
): Promise<ChatResponse> {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language: 'Spanish', history }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Chat failed (${response.status}): ${errText}`);
  }

  return (await response.json()) as ChatResponse;
}

/** Downloads TTS audio to a cache file and returns its URI for playback. */
export async function textToSpeech(text: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/textToSpeech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language: PRACTICE_LANGUAGE }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`TTS failed (${response.status}): ${errText}`);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const file = new File(Paths.cache, `tts-${Date.now()}.mp3`);
  file.create();
  file.write(bytes);
  return file.uri;
}
