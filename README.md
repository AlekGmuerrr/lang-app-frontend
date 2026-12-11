# lang-app-frontend

Hands-free Spanish language-learning mobile app (Expo SDK 58 / React Native).

Practice while driving: after an initial arm tap, control the session with voice phrases like **“hey Alek”**, **“goodbye Alek”**, **“pause Alek”**, **“start lesson”**, **“next lesson”**, and **“end lesson”**.

## Features

- **Free Conversation** — open-ended Spanish practice with an AI tutor (Claude via the backend)
- **Lessons** — 16 structured phrase lessons with coaching, near-match pronunciation feedback, and a lesson picker
- **Pause / resume** — free conversations autosave on device and can be resumed by voice or button
- **Firebase Auth + Firestore** — email/password accounts, native-language onboarding, lesson progress sync
- **Multilingual coaching** — native language: English, French, German, Portuguese, or Spanish

## Pair with

Backend API: [lang-app-backend](https://github.com/AlekGmuerrr/lang-app-backend)  
Endpoints used: `speechToText`, `textToSpeech`, `chat`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` in this directory (gitignored) with:

```bash
EXPO_PUBLIC_API_BASE_URL=http://YOUR_LAN_IP:7071/api
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
```

In development, if `EXPO_PUBLIC_API_BASE_URL` is a LAN/private address, the app prefers the Metro host IP from Expo so the phone keeps working when your Mac changes networks.

3. Start the backend (see backend README), then:

```bash
npx expo start
```

Phone and computer must be on the same network for local Functions.

## Main folders

| Path | Purpose |
|---|---|
| `src/screens/` | Convo, Lessons, Settings, Login, Onboarding |
| `src/hooks/useHandsFreeLoop.ts` | Shared mic / silence / TTS playback loop |
| `src/hooks/useTranscript.ts` | Scrollable session transcript |
| `src/lessons.ts` | Lesson content + coaching copy |
| `src/pronunciation.ts` | Word-level pass / close / miss scoring |
| `src/phrases.ts` | STT-tolerant wake and command matchers |
| `src/api.ts` | Backend client |
| `src/auth/` | Firebase auth context |

## Notes

- Do not commit `.env`.
- Friends tab is still a placeholder.
- Backend endpoints are currently open for local demos; lock them down before any public deploy.
