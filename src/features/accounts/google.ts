import { Platform, TurboModuleRegistry } from 'react-native';
import { env } from '@/config/env';

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

let cachedModule: GoogleSignInModule | null = null;
let configuredKey: string | null = null;

function isConfiguredClientId(value: string): boolean {
  return Boolean(value) && !value.includes('paste-your-client-id-here');
}

function getGoogleSignInModule(): GoogleSignInModule | null {
  if (Platform.OS === 'web') return null;
  if (cachedModule) return cachedModule;
  // Native module uses TurboModuleRegistry.getEnforcing('RNGoogleSignin'), so check first
  // to avoid crashing when opened in Expo Go or an older binary before rebuilding.
  if (!TurboModuleRegistry.get('RNGoogleSignin')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require('@react-native-google-signin/google-signin') as GoogleSignInModule;
    return cachedModule;
  } catch {
    return null;
  }
}

function ensureConfigured(mod: GoogleSignInModule): void {
  const key = `${env.googleWebClientId}|${env.googleIosClientId}`;
  if (configuredKey === key) return;
  mod.GoogleSignin.configure({
    webClientId: env.googleWebClientId,
    ...(env.googleIosClientId ? { iosClientId: env.googleIosClientId } : {}),
  });
  configuredKey = key;
}

/**
 * Prompts native Google Sign-In and returns the Google ID token (`credential`)
 * for `POST /auth/google/`, or `null` if the user cancels.
 *
 * Uses the same Web OAuth Client ID (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`) as the
 * backend's `GOOGLE_CLIENT_ID` so the issued ID token's `aud` claim matches.
 */
export async function promptGoogleIdToken(): Promise<string | null> {
  if (!isConfiguredClientId(env.googleWebClientId)) {
    throw new Error('GOOGLE_CLIENT_ID_MISSING');
  }

  const mod = getGoogleSignInModule();
  if (!mod) {
    throw new Error('GOOGLE_NATIVE_MODULE_MISSING');
  }

  ensureConfigured(mod);

  try {
    if (Platform.OS === 'android') {
      await mod.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const response = await mod.GoogleSignin.signIn();
    if (mod.isCancelledResponse(response)) return null;
    if (!mod.isSuccessResponse(response)) return null;
    const idToken = response.data.idToken;
    if (!idToken) throw new Error('GOOGLE_TOKEN_MISSING');
    return idToken;
  } catch (err) {
    if (err instanceof Error && err.message === 'GOOGLE_TOKEN_MISSING') throw err;
    if (mod.isErrorWithCode(err)) {
      if (err.code === mod.statusCodes.SIGN_IN_CANCELLED || err.code === mod.statusCodes.IN_PROGRESS) {
        return null;
      }
      if (err.code === mod.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('GOOGLE_PLAY_SERVICES_UNAVAILABLE');
      }
      // Android DEVELOPER_ERROR (10): package name, SHA-1, or webClientId mismatch.
      if (String(err.code) === '10' || String(err.code) === 'DEVELOPER_ERROR') {
        throw new Error('GOOGLE_DEVELOPER_ERROR');
      }
    }
    throw err;
  }
}

/** Best-effort Google Sign-Out so the next sign-in shows the account picker again. */
export async function signOutGoogle(): Promise<void> {
  const mod = getGoogleSignInModule();
  if (!mod) return;
  try {
    if (mod.GoogleSignin.hasPreviousSignIn()) {
      await mod.GoogleSignin.signOut();
    }
  } catch {
    // Ignore Google sign-out errors during local logout.
  }
}
