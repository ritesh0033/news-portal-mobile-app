import { create } from 'zustand';
import { kv } from '@/lib/storage';
import type { Edition } from '@/lib/edition';

export type ThemePreference = 'system' | 'light' | 'dark';

export const TEXT_SCALE_MIN = 0.85;
export const TEXT_SCALE_MAX = 1.6;
export const TEXT_SCALE_STEP = 0.1;

/** The reader's chosen ward, with names so it can be shown without a lookup. */
export interface SavedWard {
  id: number;
  wardNumber: number;
  municipality: { id: number; name: string; name_np: string };
  district: { id: number; name: string; name_np: string };
  province: { id: number; name: string; name_np: string };
}

interface PreferencesState {
  /** Null until the reader picks one during onboarding. */
  edition: Edition | null;
  ward: SavedWard | null;
  theme: ThemePreference;
  /** Multiplier for article text, 0.85–1.6. */
  textScale: number;
  onboardingDone: boolean;
  setEdition: (edition: Edition) => void;
  setWard: (ward: SavedWard | null) => void;
  setTheme: (theme: ThemePreference) => void;
  setTextScale: (scale: number) => void;
  completeOnboarding: () => void;
}

const KEY = 'prefs.v1';
type Persisted = Pick<PreferencesState, 'edition' | 'ward' | 'theme' | 'textScale'>;

const defaults: Persisted = { edition: null, ward: null, theme: 'system', textScale: 1 };

/** Read synchronously at startup, so the first frame already has the right edition/theme. */
const saved = kv.getJSON<Partial<Persisted>>(KEY) ?? {};
const initial: Persisted = {
  edition: saved.edition ?? defaults.edition,
  ward: saved.ward ?? defaults.ward,
  theme: saved.theme ?? defaults.theme,
  textScale: saved.textScale ?? defaults.textScale,
};

export const usePreferencesStore = create<PreferencesState>()((set, get) => {
  const persist = (patch: Partial<Persisted>) => {
    set(patch);
    const { edition, ward, theme, textScale } = get();
    kv.setJSON(KEY, { edition, ward, theme, textScale });
  };
  return {
    ...initial,
    // Reset on every app launch so the language selection screen opens before the homepage.
    onboardingDone: false,
    setEdition: (edition) => persist({ edition }),
    setWard: (ward) => persist({ ward }),
    setTheme: (theme) => persist({ theme }),
    setTextScale: (textScale) =>
      persist({ textScale: Math.round(Math.min(TEXT_SCALE_MAX, Math.max(TEXT_SCALE_MIN, textScale)) * 100) / 100 }),
    completeOnboarding: () => set({ onboardingDone: true }),
  };
});

/** The active edition. Before onboarding finishes, Nepali — the primary edition. */
export function useEdition(): Edition {
  return usePreferencesStore((s) => s.edition ?? 'ne');
}

export function currentEdition(): Edition {
  return usePreferencesStore.getState().edition ?? 'ne';
}
