import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

/** Returns a trimmed `http://` or `https://` URL, or `null` for disallowed or invalid schemes. */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : null;
  } catch {
    return null;
  }
}

/** Opens an external `http(s)://` URL via the OS (`system`) or in-app browser (`browser`). */
export async function openSafeUrl(
  raw: string | null | undefined,
  mode: 'system' | 'browser' = 'browser',
): Promise<boolean> {
  const url = safeHttpUrl(raw);
  if (!url) return false;
  try {
    if (mode === 'system') await Linking.openURL(url);
    else await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    return false;
  }
}
