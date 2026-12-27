import {
  bsFromIsoDate,
  compactNumber,
  englishWeekday,
  formatAdDate,
  formatAdIsoDate,
  formatAdMonthTitle,
  formatClockAtOffset,
  formatDateTime,
  formatDayDateShortAtOffset,
  formatDuration,
  formatHeaderAdDate,
  formatHeaderAdDateAtOffset,
  formatHeaderClock,
  formatPinnedDate,
  formatUtcOffsetLabel,
  humidityLabel,
  nepalAdParts,
  nepalTodayIso,
  parseIsoDate,
  pick,
  relativeTime,
  temperatureLabel,
  toDevanagariDigits,
  weatherLabel,
  windSpeedLabel,
} from './format';

describe('pick', () => {
  it('prefers the Nepali field on the Nepali edition when present', () => {
    expect(pick('Hello', 'नमस्ते', 'ne')).toBe('नमस्ते');
    expect(pick('Hello', '', 'ne')).toBe('Hello');
    expect(pick('Hello', 'नमस्ते', 'en')).toBe('Hello');
  });
});

describe('toDevanagariDigits', () => {
  it('converts every digit', () => {
    expect(toDevanagariDigits('2082-05-18')).toBe('२०८२-०५-१८');
  });
});

describe('relativeTime', () => {
  const now = Date.parse('2026-11-29T12:00:00Z');
  it('reads recent times as just now', () => {
    expect(relativeTime('2026-11-29T11:59:30Z', 'en', now)).toBe('just now');
    expect(relativeTime('2026-11-29T11:59:30Z', 'ne', now)).toBe('भर्खरै');
  });
  it('uses the largest whole unit', () => {
    expect(relativeTime('2026-11-29T11:55:00Z', 'en', now)).toBe('5 minutes ago');
    expect(relativeTime('2026-11-29T11:00:00Z', 'en', now)).toBe('1 hour ago');
    expect(relativeTime('2026-11-27T12:00:00Z', 'ne', now)).toBe('२ दिन अगाडि');
  });
  it('treats future timestamps (clock skew) as just now', () => {
    expect(relativeTime('2026-11-29T12:05:00Z', 'en', now)).toBe('just now');
  });
  it('is empty for missing or invalid input', () => {
    expect(relativeTime(null, 'en', now)).toBe('');
    expect(relativeTime('not a date', 'en', now)).toBe('');
  });
});

describe('Nepal time', () => {
  it('shifts by +05:45 across the date line', () => {
    // 18:20 UTC is 00:05 the next day in Nepal.
    expect(nepalTodayIso(new Date('2026-11-29T18:20:00Z'))).toBe('2026-11-30');
    expect(nepalTodayIso(new Date('2026-11-29T18:10:00Z'))).toBe('2026-11-29');
  });
  it('formats in Nepal time', () => {
    expect(formatDateTime('2026-10-05T11:00:00Z', 'en')).toBe('5 Oct 2026, 4:45 PM');
  });
});

describe('compactNumber', () => {
  it('uses K/M in English and hajar/lakh in Nepali', () => {
    expect(compactNumber(950, 'en')).toBe('950');
    expect(compactNumber(1200, 'en')).toBe('1.2K');
    expect(compactNumber(3_400_000, 'en')).toBe('3.4M');
    expect(compactNumber(1200, 'ne')).toBe('१.२ हजार');
    expect(compactNumber(250_000, 'ne')).toBe('२.५ लाख');
  });
});

describe('weather formatting', () => {
  it('formats weather codes and temperatures in both editions', () => {
    expect(weatherLabel(0, 'en')).toBe('Clear');
    expect(weatherLabel(0, 'ne')).toBe('सफा');
    expect(weatherLabel(63, 'en')).toBe('Rain');
    expect(weatherLabel(63, 'ne')).toBe('वर्षा');
    expect(temperatureLabel(24.4, 'en')).toBe('24°C');
    expect(temperatureLabel(24.4, 'ne')).toBe('२४°C');
    expect(humidityLabel(72.6, 'en')).toBe('73%');
    expect(humidityLabel(72.6, 'ne')).toBe('७३%');
    expect(windSpeedLabel(14.2, 'en')).toBe('14 km/h');
    expect(windSpeedLabel(14.2, 'ne')).toBe('१४ कि.मि./घण्टा');
  });

  it('formats short timezone labels without Intl', () => {
    expect(formatUtcOffsetLabel(0, 'GMT')).toBe('GMT');
    expect(formatUtcOffsetLabel(3600, 'BST')).toBe('BST');
    expect(formatUtcOffsetLabel(0, 'GMT+0')).toBe('GMT');
    expect(formatUtcOffsetLabel(20700, 'GMT+5:45')).toBe('UTC+05:45');
    expect(formatUtcOffsetLabel(-18000, null)).toBe('UTC-05:00');
    expect(formatUtcOffsetLabel(null, null)).toBe('');
  });
});

describe('header and media formatting', () => {
  it('formats compact header AD date and clock in Nepal time', () => {
    const sample = new Date('2026-10-05T11:00:00Z'); // Mon, 5 Oct 2026, 4:45 PM NPT
    expect(formatHeaderAdDate(sample)).toBe('Mon, Oct 5');
    expect(formatHeaderClock(sample, 'en')).toEqual({ time: '4:45 PM', isDay: true });
    expect(formatHeaderClock(sample, 'ne')).toEqual({ time: '४:४५ PM', isDay: true });
  });

  it('formats media durations and live badges', () => {
    expect(formatDuration(null, 'en')).toBe('Live');
    expect(formatDuration(null, 'ne')).toBe('लाइभ');
    expect(formatDuration(750, 'en')).toBe('12:30');
    expect(formatDuration(3725, 'ne')).toBe('१:०२:०५');
  });

  it('formats AD calendar dates in Nepal time', () => {
    const sample = new Date('2026-10-05T11:00:00Z'); // Mon, Oct 5, 2026 NPT
    expect(nepalAdParts(sample)).toEqual({
      year: 2026,
      month: 9,
      day: 5,
      weekday: 1,
      iso: '2026-10-05',
    });
    expect(formatAdDate(sample)).toBe('October 5, 2026');
    expect(englishWeekday(1)).toBe('Monday');
    expect(formatAdMonthTitle(2026, 11)).toBe('December 2026');
    expect(formatAdIsoDate('2026-12-13')).toBe('Dec 13, 2026');
  });

  it('formats live date and clock according to country UTC offset (no Intl)', () => {
    // 2026-12-22 19:30 UTC -> UK GMT (0): Tue 22 Dec 2026, 7:30 PM; Nepal (+5:45): Wed 23 Dec 2026, 1:15 AM
    const sample = new Date('2026-12-22T19:30:00Z');
    expect(formatDayDateShortAtOffset(sample, 0)).toBe('Tuesday 22 Dec 2026');
    expect(formatHeaderAdDateAtOffset(sample, 0)).toBe('Tue, Dec 22');
    expect(formatClockAtOffset(sample, 'en', 0)).toEqual({ time: '7:30 PM', isDay: false });
    expect(formatDayDateShortAtOffset(sample, 20700)).toBe('Wednesday 23 Dec 2026');
    expect(formatClockAtOffset(sample, 'en', 20700)).toEqual({ time: '1:15 AM', isDay: false });
    // Falls back to Nepal when offset is null
    expect(formatClockAtOffset(sample, 'ne', null)).toEqual({ time: '१:१५ AM', isDay: false });
  });

  it('validates and formats pinned note dates in both editions', () => {
    expect(parseIsoDate('2026-12-14')).toBe('2026-12-14');
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('not-a-date')).toBeNull();
    expect(bsFromIsoDate('2026-12-14')).not.toBeNull();
    expect(formatPinnedDate('2026-12-14', 'en')).toBe('Dec 14, 2026');
    expect(formatPinnedDate('2026-12-14', 'ne')).toContain('२०८३');
  });
});
