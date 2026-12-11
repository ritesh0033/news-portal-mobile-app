import { apiFetch } from '@/api/client';
import { isNotFound } from '@/api/errors';
import type { Paginated } from '@/types/api';
import type { CalendarDay, Rashifal, RashifalPeriod } from './types';

export async function getCalendarDay(bsDate: string, signal?: AbortSignal): Promise<CalendarDay | null> {
  try {
    return await apiFetch<CalendarDay>(`/calendar/${encodeURIComponent(bsDate)}/`, { signal });
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export function getCalendarDays(fromAdIso: string, toAdIso: string, signal?: AbortSignal): Promise<CalendarDay[]> {
  return apiFetch('/calendar/', {
    signal,
    query: { from: fromAdIso, to: toAdIso },
  });
}

/** GET /rashifal/?period=&date= — today's 12 readings always exist (the server fills gaps). */
export function getRashifal(params: { period: RashifalPeriod; date: string; signal?: AbortSignal }): Promise<Paginated<Rashifal>> {
  return apiFetch('/rashifal/', {
    signal: params.signal,
    query: { period: params.period, date: params.date, page_size: 12 },
  });
}
