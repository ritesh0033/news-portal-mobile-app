/** Public build-time configuration. Values come from `EXPO_PUBLIC_*` variables in `.env`
 * (inlined by Metro), so nothing here may be secret. */

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export const env = {
  apiBaseUrl: trimSlash(process.env.EXPO_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'),
  webBaseUrl: trimSlash(process.env.EXPO_PUBLIC_WEB_BASE_URL || 'https://nepaliawaz.com'),
  googleWebClientId: (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '').trim(),
} as const;
