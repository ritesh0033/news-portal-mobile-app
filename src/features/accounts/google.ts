import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { env } from '@/config/env';

function extractParam(url: string, key: string): string | null {
  const [, queryAndHash = ''] = url.split('?');
  const [queryPart = '', hashFromQuery = ''] = queryAndHash.split('#');
  const hashPart = url.includes('#') && !queryAndHash.includes('#') ? url.split('#')[1] ?? '' : hashFromQuery;
  for (const raw of [hashPart, queryPart]) {
    if (!raw) continue;
    const params = new URLSearchParams(raw);
    const val = params.get(key);
    if (val) return val;
  }
  return null;
}

/**
 * Starts an Expo Go-compatible Google OAuth prompt via `expo-web-browser` and returns
 * the Google ID token (`credential`) for `POST /auth/google/`, or `null` if cancelled.
 */
export async function promptGoogleIdToken(): Promise<string | null> {
  if (!env.googleWebClientId) {
    throw new Error('GOOGLE_CLIENT_ID_MISSING');
  }

  const redirectUri = Linking.createURL('/login');
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const authUrl =
    'https://accounts.google.com/o/oauth2/v2/auth?' +
    new URLSearchParams({
      client_id: env.googleWebClientId,
      redirect_uri: redirectUri,
      response_type: 'id_token',
      scope: 'openid email profile',
      nonce,
    }).toString();

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== 'success' || !result.url) return null;
  const token = extractParam(result.url, 'id_token');
  if (!token) throw new Error('GOOGLE_TOKEN_MISSING');
  return token;
}
