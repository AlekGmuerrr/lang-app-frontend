import Constants from 'expo-constants';
import { NativeModules } from 'react-native';

function extractHost(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  const cleaned = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const host = cleaned.split(/[/:?]/)[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return host;
}

function getDevHost(): string | null {
  if (!__DEV__) return null;
  return (
    extractHost(Constants.expoConfig?.hostUri) ??
    extractHost(Constants.linkingUri) ??
    extractHost(NativeModules?.SourceCode?.scriptURL)
  );
}

function isLocalLanUrl(url: string): boolean {
  return /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?/i.test(
    url,
  );
}

function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const devHost = getDevHost();

  // If a public URL (ngrok / deployed Azure) is configured, always use it.
  if (configured && !isLocalLanUrl(configured)) {
    return configured.replace(/\/$/, '');
  }

  // In Expo dev on a physical phone, match Metro's current LAN IP automatically
  // so switching Wi-Fi networks doesn't break the backend URL.
  if (devHost) {
    return `http://${devHost}:7071/api`;
  }

  return (configured ?? 'http://localhost:7071/api').replace(/\/$/, '');
}

/** Base URL for the Azure Functions backend (no trailing slash). */
export const API_BASE_URL = resolveApiBaseUrl();

/** Practice language key accepted by the backend. */
export const PRACTICE_LANGUAGE = 'spanish';
