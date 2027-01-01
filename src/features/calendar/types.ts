// Mirrors backend/calendar_app/serializers.py — CalendarDaySerializer, RashifalSerializer & UKCalendarEventSerializer.

export interface CalendarDay {
  id: number;
  bs_date: string; // e.g. "2082-05-18"
  ad_date: string; // Gregorian ISO date
  tithi: string;
  event: string;
  is_holiday: boolean;
}

export type UKRegion = 'uk-wide' | 'england' | 'scotland' | 'wales' | 'northern-ireland';
export type UKRegionFilter = 'all' | 'england' | 'scotland' | 'wales' | 'northern-ireland';
export type UKEventCategory = 'bank_holiday' | 'observance' | 'civic' | 'school_holiday';
export type UKCalendarSource = 'gov_uk' | 'nager_date' | 'computed' | 'housemait' | 'manual';

export interface UKCalendarEvent {
  id: number;
  date: string; // Gregorian ISO start date (YYYY-MM-DD)
  end_date: string | null; // Optional inclusive end date for multi-day events
  title: string;
  category: UKEventCategory;
  regions: UKRegion[];
  notes: string;
  is_day_off: boolean;
  color: string;
  source: UKCalendarSource;
}

export const UK_REGION_FILTERS: UKRegionFilter[] = [
  'all',
  'england',
  'scotland',
  'wales',
  'northern-ireland',
];

export const UK_CATEGORY_COLORS: Record<UKEventCategory, string> = {
  bank_holiday: '#D32F2F',
  observance: '#388E3C',
  civic: '#F57C00',
  school_holiday: '#1976D2',
};

export type CalendarScope = 'nepal' | 'uk' | 'both';

export type RashifalSign =
  | 'mesh'
  | 'brish'
  | 'mithun'
  | 'karkat'
  | 'simha'
  | 'kanya'
  | 'tula'
  | 'brischik'
  | 'dhanu'
  | 'makar'
  | 'kumbha'
  | 'meen';

export type RashifalPeriod = 'daily' | 'weekly' | 'monthly';

export interface Rashifal {
  id: number;
  sign: RashifalSign;
  period: RashifalPeriod;
  /** Nepal-local date, YYYY-MM-DD. */
  date: string;
  prediction_np: string;
  /** May be blank: then the Nepali text is shown. */
  prediction_en: string;
  source: string;
}

/** Display order and names (calendar_app.models.Rashifal.Sign). */
export const RASHIFAL_SIGNS: { sign: RashifalSign; name: string; name_np: string }[] = [
  { sign: 'mesh', name: 'Aries', name_np: 'मेष' },
  { sign: 'brish', name: 'Taurus', name_np: 'वृष' },
  { sign: 'mithun', name: 'Gemini', name_np: 'मिथुन' },
  { sign: 'karkat', name: 'Cancer', name_np: 'कर्कट' },
  { sign: 'simha', name: 'Leo', name_np: 'सिंह' },
  { sign: 'kanya', name: 'Virgo', name_np: 'कन्या' },
  { sign: 'tula', name: 'Libra', name_np: 'तुला' },
  { sign: 'brischik', name: 'Scorpio', name_np: 'वृश्चिक' },
  { sign: 'dhanu', name: 'Sagittarius', name_np: 'धनु' },
  { sign: 'makar', name: 'Capricorn', name_np: 'मकर' },
  { sign: 'kumbha', name: 'Aquarius', name_np: 'कुम्भ' },
  { sign: 'meen', name: 'Pisces', name_np: 'मीन' },
];
