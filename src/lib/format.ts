/**
 * The only place presentation formatting happens (docs/ARCHITECTURE.md §2.1).
 * The API returns ISO timestamps and bilingual pairs; this file turns them into
 * what a reader sees.
 *
 * Nothing here relies on `Intl` — Hermes's Intl coverage (time zones, the `ne`
 * locale, RelativeTimeFormat) varies by platform and engine version, so Nepal
 * time and Nepali words are computed by hand.
 */
import NepaliDate, { NepalTimezoneDate } from 'nepali-datetime';
import type { Edition } from './edition';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toDevanagariDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
}

/** Digits in the edition's script. */
export function localDigits(value: string | number, edition: Edition): string {
  return edition === 'ne' ? toDevanagariDigits(value) : String(value);
}

/**
 * Picks the field to show. On the Nepali edition `title` already holds Nepali
 * text for most articles, so `_np` wins only when present — same rule as the web's
 * `pickBilingual`.
 */
export function pick(en: string | null | undefined, np: string | null | undefined, edition: Edition): string {
  if (edition === 'ne' && np) return np;
  return en ?? '';
}

type Unit = 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute';
const DIVISIONS: [Unit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];
const UNIT_NE: Record<Unit, string> = {
  year: 'वर्ष',
  month: 'महिना',
  week: 'हप्ता',
  day: 'दिन',
  hour: 'घण्टा',
  minute: 'मिनेट',
};

/** "5 minutes ago" / "५ मिनेट अगाडि". Future times (clock skew) read as "just now". */
export function relativeTime(iso: string | null | undefined, edition: Edition, now: number = Date.now()): string {
  if (!iso) return '';
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return '';
  if (seconds < 60) return edition === 'ne' ? 'भर्खरै' : 'just now';
  for (const [unit, size] of DIVISIONS) {
    if (seconds >= size) {
      const n = Math.floor(seconds / size);
      if (edition === 'ne') return `${toDevanagariDigits(n)} ${UNIT_NE[unit]} अगाडि`;
      return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
    }
  }
  return '';
}

/** Nepal is UTC+05:45 all year (no DST). */
export const NEPAL_OFFSET_SECONDS = (5 * 60 + 45) * 60;
const NEPAL_OFFSET_MS = NEPAL_OFFSET_SECONDS * 1000;

/** Wall-clock date/time parts at a given UTC offset in seconds (defaults to Nepal time, no Intl). */
export function adPartsAtOffset(
  now: Date = new Date(),
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
  iso: string;
} {
  const offsetMs = (utcOffsetSeconds ?? NEPAL_OFFSET_SECONDS) * 1000;
  const shifted = new Date(now.getTime() + offsetMs);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  return {
    year,
    month,
    day,
    weekday: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

/** BS date corresponding to the reader's local calendar day at `utcOffsetSeconds`. */
export function getBsDateAtOffset(
  now: Date = new Date(),
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): NepaliDate {
  const p = adPartsAtOffset(now, utcOffsetSeconds);
  try {
    return NepaliDate.fromEnglishDate(p.year, p.month, p.day);
  } catch {
    return new NepaliDate(new NepalTimezoneDate());
  }
}

/** The wall-clock parts of an instant in Nepal time. */
export function nepalParts(date: Date): { year: number; month: number; day: number; hour: number; minute: number } {
  const shifted = new Date(date.getTime() + NEPAL_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(), // 0-based
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** Today's date in Nepal as `YYYY-MM-DD` — what the API means by "today" (rashifal, calendar). */
export function nepalTodayIso(now: Date = new Date()): string {
  const p = nepalParts(now);
  return `${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "5 Oct 2026" / "२०२६-१०-०५" in Nepal time (AD calendar, date only). */
export function formatDate(iso: string | null | undefined, edition: Edition): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const p = nepalParts(date);
  if (edition === 'ne') {
    return `${toDevanagariDigits(p.year)}-${toDevanagariDigits(String(p.month + 1).padStart(2, '0'))}-${toDevanagariDigits(String(p.day).padStart(2, '0'))}`;
  }
  return `${p.day} ${MONTHS_EN[p.month]} ${p.year}`;
}

/** "5 Oct 2026, 4:45 PM" in Nepal time (AD calendar; Devanagari digits on the Nepali edition). */
export function formatDateTime(iso: string | null | undefined, edition: Edition): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const p = nepalParts(date);
  const hour12 = p.hour % 12 || 12;
  const minute = String(p.minute).padStart(2, '0');
  if (edition === 'ne') {
    const period = p.hour < 12 ? 'बिहान' : p.hour < 17 ? 'दिउँसो' : 'साँझ';
    return `${toDevanagariDigits(p.year)}-${toDevanagariDigits(String(p.month + 1).padStart(2, '0'))}-${toDevanagariDigits(String(p.day).padStart(2, '0'))}, ${period} ${toDevanagariDigits(`${hour12}:${minute}`)}`;
  }
  return `${p.day} ${MONTHS_EN[p.month]} ${p.year}, ${hour12}:${minute} ${p.hour < 12 ? 'AM' : 'PM'}`;
}

const oneDecimal = (n: number) => n.toFixed(1).replace(/\.0$/, '');

/** Compact count for views: 1.2K · 3.4M / १.२ हजार · ३.४ लाख (Nepali counts in lakhs). */
export function compactNumber(n: number, edition: Edition): string {
  if (n < 1000) return localDigits(n, edition);
  if (edition === 'ne') {
    return n >= 100_000
      ? `${toDevanagariDigits(oneDecimal(n / 100_000))} लाख`
      : `${toDevanagariDigits(oneDecimal(n / 1000))} हजार`;
  }
  return n >= 1_000_000 ? `${oneDecimal(n / 1_000_000)}M` : `${oneDecimal(n / 1000)}K`;
}

/** WMO weather interpretation code (Open-Meteo `weather_code`) in the edition's language. */
export function weatherLabel(code: number, edition: Edition): string {
  if (code === 0) return edition === 'ne' ? 'सफा' : 'Clear';
  if (code >= 1 && code <= 3) return edition === 'ne' ? 'बादल लागेको' : 'Cloudy';
  if (code === 45 || code === 48) return edition === 'ne' ? 'कुहिरो' : 'Fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return edition === 'ne' ? 'वर्षा' : 'Rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return edition === 'ne' ? 'हिउँ' : 'Snow';
  if (code >= 95) return edition === 'ne' ? 'चट्याङसहित वर्षा' : 'Thunderstorm';
  return edition === 'ne' ? 'मौसम' : 'Weather';
}

/** Rounded temperature formatted in the edition's digits (e.g. "24°C" / "२४°C"). */
export function temperatureLabel(temperatureC: number, edition: Edition): string {
  return `${localDigits(Math.round(temperatureC), edition)}°C`;
}

/** Rounded humidity formatted in the edition's digits (e.g. "62%" / "६२%"). */
export function humidityLabel(humidity: number, edition: Edition): string {
  return `${localDigits(Math.round(humidity), edition)}%`;
}

/** Wind speed formatted in km/h (e.g. "12 km/h" / "१२ कि.मि./घण्टा"). */
export function windSpeedLabel(windSpeedKmh: number, edition: Edition): string {
  const unit = edition === 'ne' ? 'कि.मि./घण्टा' : 'km/h';
  return `${localDigits(Math.round(windSpeedKmh), edition)} ${unit}`;
}

/**
 * Short timezone label without using `Intl` (e.g. "GMT", "BST", "EST", or "UTC+05:45").
 */
export function formatUtcOffsetLabel(
  utcOffsetSeconds: number | null | undefined,
  timeZoneAbbr?: string | null,
): string {
  const abbr = timeZoneAbbr?.trim() ?? '';
  if (/^[A-Z]{2,5}$/.test(abbr)) return abbr;
  if (utcOffsetSeconds == null || !Number.isFinite(utcOffsetSeconds)) return '';
  if (utcOffsetSeconds === 0) return abbr.startsWith('GMT') ? 'GMT' : 'UTC';
  const sign = utcOffsetSeconds >= 0 ? '+' : '-';
  const abs = Math.abs(Math.round(utcOffsetSeconds));
  const hours = Math.floor(abs / 3600);
  const minutes = Math.floor((abs % 3600) / 60);
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NEPALI_WEEKDAYS = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहिबार', 'शुक्रबार', 'शनिबार'];

/** Today's BS date in Nepal time (UTC+05:45), using nepali-datetime. */
export function getTodayBs(): NepaliDate {
  return new NepaliDate(new NepalTimezoneDate());
}

/** `YYYY-MM-DD` BS key for `/calendar/{bsDate}/`. */
export function bsDateKey(date: NepaliDate): string {
  return date.format('YYYY-MM-DD');
}

/** Long-form BS date, e.g. "भाद्र २४, २०८३" or "Bhadra 24, 2083". */
export function formatBsDate(date: NepaliDate, edition: Edition = 'ne'): string {
  return edition === 'ne' ? date.formatNepali('MMMM D, YYYY') : date.format('MMMM D, YYYY');
}

/** Nepali weekday name for a JS weekday index (0 = Sunday). */
export function nepaliWeekday(weekday: number): string {
  return NEPALI_WEEKDAYS[weekday] ?? '';
}

/** English weekday name for a JS weekday index (0 = Sunday). */
export function englishWeekday(weekday: number): string {
  return WEEKDAYS_LONG_EN[weekday] ?? '';
}

/** Nepal-local Gregorian date parts (`month` is 0-based). */
export function nepalAdParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  iso: string;
} {
  const shifted = new Date(now.getTime() + NEPAL_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  return {
    year,
    month,
    day,
    weekday: shifted.getUTCDay(),
    iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

/** Long-form AD date at a given UTC offset (defaults to Nepal time). */
export function formatAdDateAtOffset(
  now: Date = new Date(),
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): string {
  const p = adPartsAtOffset(now, utcOffsetSeconds);
  return `${MONTHS_LONG_EN[p.month]} ${p.day}, ${p.year}`;
}

/** Weekday + day + short month + year at a given UTC offset, e.g. "Tuesday 22 Dec 2026". */
export function formatDayDateShortAtOffset(
  now: Date = new Date(),
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): string {
  const p = adPartsAtOffset(now, utcOffsetSeconds);
  return `${WEEKDAYS_LONG_EN[p.weekday]} ${p.day} ${MONTHS_EN[p.month]} ${p.year}`;
}

/** Compact AD date for the masthead header at a given UTC offset, e.g. "Thu, Dec 11". */
export function formatHeaderAdDateAtOffset(
  now: Date = new Date(),
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): string {
  const p = adPartsAtOffset(now, utcOffsetSeconds);
  return `${WEEKDAYS_SHORT_EN[p.weekday]}, ${MONTHS_EN[p.month]} ${p.day}`;
}

/** Wall-clock time at a given UTC offset (defaults to Nepal time, no Intl). */
export function formatClockAtOffset(
  now: Date = new Date(),
  edition: Edition = 'en',
  utcOffsetSeconds: number | null = NEPAL_OFFSET_SECONDS,
): { time: string; isDay: boolean } {
  const p = adPartsAtOffset(now, utcOffsetSeconds);
  const isDay = p.hour >= 6 && p.hour < 18;
  const hour12 = p.hour % 12 || 12;
  const minute = String(p.minute).padStart(2, '0');
  const suffix = p.hour < 12 ? 'AM' : 'PM';
  const raw = `${hour12}:${minute} ${suffix}`;
  return {
    time: edition === 'ne' ? toDevanagariDigits(raw) : raw,
    isDay,
  };
}

/** Long-form AD date in Nepal time, e.g. "December 13, 2026". */
export function formatAdDate(now: Date = new Date()): string {
  const p = nepalAdParts(now);
  return `${MONTHS_LONG_EN[p.month]} ${p.day}, ${p.year}`;
}

/** Weekday + day + short month + year in Nepal time, e.g. "Tuesday 22 Dec 2026". */
export function formatDayDateShort(now: Date = new Date()): string {
  const p = nepalAdParts(now);
  return `${WEEKDAYS_LONG_EN[p.weekday]} ${p.day} ${MONTHS_EN[p.month]} ${p.year}`;
}

/** AD month title for calendar headers, e.g. "December 2026". */
export function formatAdMonthTitle(year: number, monthIndex: number): string {
  return `${MONTHS_LONG_EN[monthIndex] ?? ''} ${year}`;
}

/** Parses a strict `YYYY-MM-DD` AD date into a validated `YYYY-MM-DD` string, or null. */
export function parseIsoDate(isoDate: string): string | null {
  const trimmed = isoDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

/** An AD `YYYY-MM-DD` date as a NepaliDate, or null if invalid or outside BS range. */
export function bsFromIsoDate(isoDate: string): NepaliDate | null {
  const valid = parseIsoDate(isoDate);
  if (!valid) return null;
  const [year, month, day] = valid.split('-').map(Number);
  try {
    return NepaliDate.fromEnglishDate(year, month - 1, day);
  } catch {
    return null;
  }
}

/** Formats an ISO `YYYY-MM-DD` AD date as "Dec 13, 2026". */
export function formatAdIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTHS_EN[month];
  return monthName ? `${monthName} ${day}, ${year}` : isoDate;
}

/** A calendar-pinned AD `YYYY-MM-DD` date in the active edition (BS in Nepali, AD in English). */
export function formatPinnedDate(isoDate: string, edition: Edition): string {
  if (edition === 'ne') {
    const bs = bsFromIsoDate(isoDate);
    if (bs) return formatBsDate(bs, 'ne');
  }
  return formatAdIsoDate(isoDate);
}

/** Compact AD date for the mobile masthead header, e.g. "Thu, Dec 11". */
export function formatHeaderAdDate(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + NEPAL_OFFSET_MS);
  const weekday = WEEKDAYS_SHORT_EN[shifted.getUTCDay()];
  const month = MONTHS_EN[shifted.getUTCMonth()];
  const day = shifted.getUTCDate();
  return `${weekday}, ${month} ${day}`;
}

/** Compact wall-clock time for the mobile masthead header (Nepal time, no Intl). */
export function formatHeaderClock(now: Date = new Date(), edition: Edition = 'en'): { time: string; isDay: boolean } {
  const p = nepalParts(now);
  const isDay = p.hour >= 6 && p.hour < 18;
  const hour12 = p.hour % 12 || 12;
  const minute = String(p.minute).padStart(2, '0');
  const suffix = p.hour < 12 ? 'AM' : 'PM';
  const raw = `${hour12}:${minute} ${suffix}`;
  return {
    time: edition === 'ne' ? toDevanagariDigits(raw) : raw,
    isDay,
  };
}

/** Media duration badge, e.g. "12:30", "1:02:05", or "Live". */
export function formatDuration(seconds: number | null, edition: Edition = 'en'): string {
  if (seconds === null) return edition === 'ne' ? 'लाइभ' : 'Live';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const parts = hrs > 0 ? [hrs, mins, secs] : [mins, secs];
  const formatted = parts.map((part, i) => (i === 0 ? String(part) : String(part).padStart(2, '0'))).join(':');
  return localDigits(formatted, edition);
}
