import { create } from 'zustand';

export interface RadioStation {
  id: string;
  nameEn: string;
  nameNp: string;
  taglineEn: string;
  taglineNp: string;
  streamUrl: string;
}

export const CHANDRASURYA_RADIO: RadioStation = {
  id: 'chandrasurya',
  nameEn: 'Chandrasurya FM',
  nameNp: 'चन्द्रसूर्य एफएम',
  taglineEn: 'Live Radio Stream',
  taglineNp: 'प्रत्यक्ष रेडियो प्रसारण',
  streamUrl: 'https://s7.everestcast.com:3680/stream',
};

export type RadioPlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

interface PlayerState {
  station: RadioStation | null;
  status: RadioPlaybackStatus;
  error: string | null;
  setPlayback: (patch: Partial<Pick<PlayerState, 'station' | 'status' | 'error'>>) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  station: null,
  status: 'idle',
  error: null,
  setPlayback: (patch) => set((state) => ({ ...state, ...patch })),
  reset: () => set({ station: null, status: 'idle', error: null }),
}));
