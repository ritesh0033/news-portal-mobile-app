import { env } from '@/config/env';
import type { Edition } from '@/lib/edition';
import { currentEdition } from '@/stores/preferences.store';
import { getAccessToken } from './auth-refresh';
import { AuthRequiredError } from './errors';
import { fetchWithTimeout, readEnvelope } from './http';

type QueryValue = string | number | boolean | null | undefined;

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** JSON-serialisable value, or FormData for multipart (image uploads). */
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** `optional` sends the token when there is one (responses differ when signed in). */
  auth?: 'none' | 'optional' | 'required';
  /** Adds `?edition=` — required by every edition-scoped endpoint. */
  editioned?: boolean;
  /** Defaults to the reader's active edition. */
  edition?: Edition;
  signal?: AbortSignal;
}

function buildUrl(path: string, query: Record<string, QueryValue>): string {
  const params = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${env.apiBaseUrl}${path}${params ? `?${params}` : ''}`;
}

/**
 * The only function in the app that talks to Django (CLAUDE.md rule 2). Adds the
 * edition, the bearer token (refreshing it single-flight), encodes the body,
 * unwraps the envelope and throws ApiError / NetworkError / AuthRequiredError.
 */
export async function apiFetch<T>(path: string, options: ApiOptions = {}, retried = false): Promise<T> {
  const { method = 'GET', body, query = {}, auth = 'none', editioned = false, signal } = options;
  const edition = options.edition ?? currentEdition();
  const url = buildUrl(path, editioned ? { ...query, edition } : query);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (auth !== 'none') {
    const token = await getAccessToken(edition, retried);
    if (token) headers.Authorization = `Bearer ${token}`;
    else if (auth === 'required') throw new AuthRequiredError();
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // fetch sets the multipart boundary itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetchWithTimeout(url, { method, headers, body: payload }, signal);

  // An expired/revoked access token: refresh once and replay once.
  if (res.status === 401 && headers.Authorization && !retried) {
    return apiFetch<T>(path, { ...options, edition }, true);
  }
  return readEnvelope<T>(res);
}
