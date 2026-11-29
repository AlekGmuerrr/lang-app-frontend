/** Base URL for the Azure Functions backend (no trailing slash). */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:7071/api';

/** Practice language key accepted by the backend. */
export const PRACTICE_LANGUAGE = 'spanish';
