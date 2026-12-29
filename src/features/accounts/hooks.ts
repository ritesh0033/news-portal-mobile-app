import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiErrorMessage } from '@/api/errors';
import { resolveWard } from '@/features/locations/hooks';
import { useT } from '@/i18n';
import type { Edition } from '@/lib/edition';
import { useEdition, usePreferencesStore } from '@/stores/preferences.store';
import { useIsSignedIn, useSessionStore } from '@/stores/session.store';
import * as api from './api';
import { promptGoogleIdToken, signOutGoogle } from './google';
import { capabilitiesOf, type Capabilities } from './roles';
import type { LoginPayload, MeUpdatePayload, RegisterPayload, User } from './types';

export const accountKeys = {
  me: (e: Edition) => [e, 'me'] as const,
};

/** The signed-in user for the active edition; disabled when signed out. */
export function useMe() {
  const edition = useEdition();
  const signedIn = useIsSignedIn(edition);
  return useQuery({
    queryKey: accountKeys.me(edition),
    queryFn: ({ signal }) => api.getMe(edition, signal),
    enabled: signedIn,
    staleTime: 0,
  });
}

/** Role-based capabilities of the signed-in account (guest while signed out or loading). */
export function useCapabilities(): Capabilities {
  const me = useMe();
  return capabilitiesOf(me.data);
}

async function finishTokenLogin(
  edition: Edition,
  tokens: { access: string; refresh: string },
  queryClient: ReturnType<typeof useQueryClient>,
) {
  await useSessionStore.getState().setTokens(edition, tokens);
  const user = await api.getMe(edition);
  queryClient.setQueryData(accountKeys.me(edition), user);
  // Signed-in responses differ (feed defaults to the saved ward).
  queryClient.invalidateQueries({ queryKey: [edition, 'news'] });
  return user;
}

export function useLogin() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const tokens = await api.login(edition, payload);
      return finishTokenLogin(edition, tokens, queryClient);
    },
  });
}

export function useGoogleLogin() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credential: string) => {
      const tokens = await api.googleLogin(edition, credential);
      return finishTokenLogin(edition, tokens, queryClient);
    },
  });
}

/** Syncs the user's saved ward onto the device if the device doesn't have one yet. */
export async function syncWardIfUnset(ward: number | null) {
  const prefs = usePreferencesStore.getState();
  if (ward && !prefs.ward) {
    await resolveWard(ward).then(prefs.setWard).catch(() => undefined);
  }
}

/** Shared Google OAuth launcher + mutation + localized error state for Login and Sign up. */
export function useGoogleAuth(onSuccess: (user: User) => void) {
  const t = useT();
  const edition = useEdition();
  const googleLogin = useGoogleLogin();
  const [prompting, setPrompting] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);

  const trigger = async () => {
    setPromptError(null);
    setPrompting(true);
    try {
      const idToken = await promptGoogleIdToken();
      if (!idToken) return;
      googleLogin.mutate(idToken, { onSuccess });
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'GOOGLE_CLIENT_ID_MISSING') setPromptError(t('googleSignInUnavailable'));
      else if (code === 'GOOGLE_NATIVE_MODULE_MISSING') setPromptError(t('googleSignInRebuildRequired'));
      else if (code === 'GOOGLE_PLAY_SERVICES_UNAVAILABLE') setPromptError(t('googlePlayServicesUnavailable'));
      else if (code === 'GOOGLE_DEVELOPER_ERROR') setPromptError(t('googleSignInMisconfigured'));
      else setPromptError(t('googleSignInFailed'));
    } finally {
      setPrompting(false);
    }
  };

  const clearError = () => setPromptError(null);
  const errorMessage =
    promptError ?? (googleLogin.isError ? apiErrorMessage(googleLogin.error, edition) : null);

  return {
    trigger,
    clearError,
    isPending: prompting || googleLogin.isPending,
    errorMessage,
  };
}

export function useRegister() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const { user, access, refresh } = await api.register(edition, payload);
      await useSessionStore.getState().setTokens(edition, { access, refresh });
      return user;
    },
    onSuccess: (user) => queryClient.setQueryData(accountKeys.me(edition), user),
  });
}

/** Signs out of the active edition. The server call is best-effort: the local session
 * ends even when offline. */
export function useLogout() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const pair = useSessionStore.getState().tokens[edition];
      if (pair) await api.logout(edition, pair.refresh).catch(() => undefined);
      await signOutGoogle();
      await useSessionStore.getState().setTokens(edition, null);
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: accountKeys.me(edition) });
      // Account-private data must not outlive the session.
      for (const scope of ['newsroom', 'admin', 'notifications']) queryClient.removeQueries({ queryKey: [edition, scope] });
      queryClient.invalidateQueries({ queryKey: [edition, 'news'] });
    },
  });
}

export function useUpdateMe() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: MeUpdatePayload) => api.updateMe(edition, payload),
    onSuccess: (user) => queryClient.setQueryData(accountKeys.me(edition), user),
  });
}
