import { useQuery } from '@tanstack/react-query';
import { nepalTodayIso } from '@/lib/format';
import * as api from './api';
import type { RashifalPeriod } from './types';

export function useCalendarDay(bsDate: string) {
  return useQuery({
    queryKey: ['calendar', 'day', bsDate],
    queryFn: ({ signal }) => api.getCalendarDay(bsDate, signal),
    staleTime: 60 * 60_000,
    enabled: bsDate.length > 0,
  });
}

export function useCalendarDays(fromAdIso: string, toAdIso: string) {
  return useQuery({
    queryKey: ['calendar', 'range', fromAdIso, toAdIso],
    queryFn: ({ signal }) => api.getCalendarDays(fromAdIso, toAdIso, signal),
    staleTime: 60 * 60_000,
    enabled: Boolean(fromAdIso && toAdIso),
  });
}

/** Not edition-scoped: every reading carries both languages. Keyed by Nepal's date, not the device's. */
export function useRashifal(period: RashifalPeriod) {
  const date = nepalTodayIso();
  return useQuery({
    queryKey: ['rashifal', period, date],
    queryFn: async ({ signal }) => (await api.getRashifal({ period, date, signal })).results,
    staleTime: 30 * 60_000,
  });
}
