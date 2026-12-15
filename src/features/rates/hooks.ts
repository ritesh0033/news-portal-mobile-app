import { useQuery } from '@tanstack/react-query';
import { kv } from '@/lib/storage';
import * as api from './api';
import type { BullionPayload, ForexPayload } from './types';

const FOREX_CACHE_KEY = 'rates.forex.latest.v1';
const BULLION_CACHE_KEY = 'rates.bullion.latest.v1';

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
      if (!date) kv.setJSON(FOREX_CACHE_KEY, data);
      return data;
    },
    initialData: !date ? () => kv.getJSON<ForexPayload>(FOREX_CACHE_KEY) ?? undefined : undefined,
    staleTime: 15 * 60_000,
  });
}

export function useBullionRates(date?: string) {
  return useQuery({
    queryKey: ratesKeys.bullion(date),
    queryFn: async ({ signal }) => {
      const data = await api.getBullionRates(date, signal);
      if (!date) kv.setJSON(BULLION_CACHE_KEY, data);
      return data;
    },
    initialData: !date ? () => kv.getJSON<BullionPayload>(BULLION_CACHE_KEY) ?? undefined : undefined,
    staleTime: 15 * 60_000,
  });
}
