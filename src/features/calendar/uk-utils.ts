import { formatAdIsoDate } from '@/lib/format';
import { UK_CATEGORY_COLORS, type UKCalendarEvent, type UKEventCategory } from './types';

const CATEGORY_DOT_ORDER: UKEventCategory[] = [
  'bank_holiday',
  'observance',
  'school_holiday',
  'civic',
];

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

/** Expand single-day and multi-day UK events onto every covered AD ISO date in [rangeStartIso, rangeEndIso]. */
export function expandUKEventDates(
  events: UKCalendarEvent[],
  rangeStartIso: string,
  rangeEndIso: string,
): Map<string, UKCalendarEvent[]> {
  const map = new Map<string, UKCalendarEvent[]>();
  for (const event of events) {
    const start = event.date > rangeStartIso ? event.date : rangeStartIso;
    const rawEnd = event.end_date && event.end_date >= event.date ? event.end_date : event.date;
    const end = rawEnd < rangeEndIso ? rawEnd : rangeEndIso;
    if (start > end) continue;

    let cursor = start;
    let safety = 0;
    while (cursor <= end && safety < 70) {
      const existing = map.get(cursor);
      if (existing) existing.push(event);
      else map.set(cursor, [event]);
      cursor = addDaysIso(cursor, 1);
      safety += 1;
    }
  }
  return map;
}

/** Strictly true only for official bank holidays, never school holidays or civic dates. */
export function isUKDayOff(events: UKCalendarEvent[] | undefined): boolean {
  return Boolean(events?.some((e) => e.is_day_off));
}

/** Up to `maxDots` distinct category colors ordered by priority for a compact calendar cell. */
export function getUKDayDots(events: UKCalendarEvent[] | undefined, maxDots = 3): string[] {
  if (!events || events.length === 0) return [];
  const present = new Set<UKEventCategory>(events.map((e) => e.category));
  const colors: string[] = [];
  for (const category of CATEGORY_DOT_ORDER) {
    if (present.has(category)) {
      const match = events.find((e) => e.category === category);
      colors.push(match?.color || UK_CATEGORY_COLORS[category]);
    }
    if (colors.length >= maxDots) break;
  }
  return colors;
}

export function formatUKEventDateRange(event: Pick<UKCalendarEvent, 'date' | 'end_date'>): string {
  const startLabel = formatAdIsoDate(event.date);
  if (!event.end_date || event.end_date === event.date) return startLabel;
  return `${startLabel} – ${formatAdIsoDate(event.end_date)}`;
}
