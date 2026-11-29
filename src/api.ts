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

export type SpeechSegment = {
  text: string;
  language: string;
};

async function fetchWithTimeout(
  input: RequestInfo,
  init: RequestInit = {},
  timeoutMs = 15000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        `Request timed out talking to ${API_BASE_URL}. Check Wi-Fi / API IP.`,
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function speechToText(
  audioUri: string,
  language: string = PRACTICE_LANGUAGE,
): Promise<SpeechToTextResponse> {
  const audioResponse = await fetch(audioUri);
  const audioBuffer = await audioResponse.arrayBuffer();

  const response = await fetchWithTimeout(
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
  const response = await fetchWithTimeout(`${API_BASE_URL}/chat`, {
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
export async function textToSpeech(
  input: string | SpeechSegment[],
  language: string = PRACTICE_LANGUAGE,
): Promise<string> {
  const body = Array.isArray(input)
    ? { segments: input }
    : { text: input, language };

  const response = await fetchWithTimeout(`${API_BASE_URL}/textToSpeech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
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
