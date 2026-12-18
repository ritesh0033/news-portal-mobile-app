import { useQuery } from '@tanstack/react-query';
import { kv } from '@/lib/storage';
import * as api from './api';
import type { BullionPayload, ForexPayload } from './types';

const FOREX_CACHE_KEY = 'rates.forex.latest.v1';
const BULLION_CACHE_KEY = 'rates.bullion.latest.v1';
const RATES_STALE_MS = 15 * 60_000;

interface CachedRate<T> {
  data: T;
  savedAt: number;
}

function readCachedRate<T>(key: string): CachedRate<T> | undefined {
  const raw = kv.getJSON<CachedRate<T> | T>(key);
  if (!raw || typeof raw !== 'object') return undefined;
  if ('data' in raw && 'savedAt' in raw && typeof raw.savedAt === 'number') {
    return raw as CachedRate<T>;
  }
  // Legacy un-timestamped cache: render immediately, but let TanStack Query revalidate right away.
  return { data: raw as T, savedAt: 0 };
}

function writeCachedRate<T>(key: string, data: T): void {
  const payload: CachedRate<T> = { data, savedAt: Date.now() };
  kv.setJSON(key, payload);
}

export const ratesKeys = {
  forex: (date?: string) => ['rates', 'forex', date ?? 'latest'] as const,
  bullion: (date?: string) => ['rates', 'bullion', date ?? 'latest'] as const,
  summary: () => ['rates', 'today'] as const,
};

export function useForexRates(date?: string) {
  return useQuery({
    queryKey: ratesKeys.forex(date),
    queryFn: async ({ signal }) => {
      const data = await api.getForexRates(date, signal);
      if (!date) writeCachedRate(FOREX_CACHE_KEY, data);
      return data;
    },
    initialData: !date ? () => readCachedRate<ForexPayload>(FOREX_CACHE_KEY)?.data : undefined,
    initialDataUpdatedAt: !date ? () => readCachedRate<ForexPayload>(FOREX_CACHE_KEY)?.savedAt : undefined,
    staleTime: RATES_STALE_MS,
  });
}

export function useBullionRates(date?: string) {
  return useQuery({
    queryKey: ratesKeys.bullion(date),
    queryFn: async ({ signal }) => {
      const data = await api.getBullionRates(date, signal);
      if (!date) writeCachedRate(BULLION_CACHE_KEY, data);
      return data;
    },
    initialData: !date ? () => readCachedRate<BullionPayload>(BULLION_CACHE_KEY)?.data : undefined,
    initialDataUpdatedAt: !date ? () => readCachedRate<BullionPayload>(BULLION_CACHE_KEY)?.savedAt : undefined,
    staleTime: RATES_STALE_MS,
  });
}
