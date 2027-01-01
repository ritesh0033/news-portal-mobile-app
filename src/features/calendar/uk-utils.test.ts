import type { UKCalendarEvent } from './types';
import { expandUKEventDates, formatUKEventDateRange, getUKDayDots, isUKDayOff } from './uk-utils';

const bankHoliday: UKCalendarEvent = {
  id: 1,
  date: '2027-08-02',
  end_date: null,
  title: 'Summer bank holiday',
  category: 'bank_holiday',
  regions: ['scotland'],
  notes: '',
  is_day_off: true,
  color: '#D32F2F',
  source: 'gov_uk',
};

const schoolHoliday: UKCalendarEvent = {
  id: 2,
  date: '2027-07-23',
  end_date: '2027-08-03',
  title: 'Summer School Holidays',
  category: 'school_holiday',
  regions: ['england', 'wales'],
  notes: '',
  is_day_off: false,
  color: '#1976D2',
  source: 'manual',
};

const civicEvent: UKCalendarEvent = {
  id: 3,
  date: '2027-08-02',
  end_date: null,
  title: 'Civic Notice',
  category: 'civic',
  regions: ['uk-wide'],
  notes: '',
  is_day_off: false,
  color: '#F57C00',
  source: 'computed',
};

describe('uk-utils', () => {
  it('expands multi-day school holiday clipped to the visible month range', () => {
    const map = expandUKEventDates([bankHoliday, schoolHoliday], '2027-08-01', '2027-08-31');
    expect(map.has('2027-07-31')).toBe(false);
    expect(map.get('2027-08-01')?.map((e) => e.id)).toEqual([2]);
    expect(map.get('2027-08-02')?.map((e) => e.id)).toEqual([1, 2]);
    expect(map.get('2027-08-03')?.map((e) => e.id)).toEqual([2]);
    expect(map.has('2027-08-04')).toBe(false);
  });

  it('marks only bank holidays as day off', () => {
    expect(isUKDayOff([schoolHoliday, civicEvent])).toBe(false);
    expect(isUKDayOff([schoolHoliday, bankHoliday])).toBe(true);
  });

  it('returns prioritized unique category dot colors', () => {
    expect(getUKDayDots([civicEvent, schoolHoliday, bankHoliday])).toEqual([
      '#D32F2F',
      '#1976D2',
      '#F57C00',
    ]);
  });

  it('formats single and multi-day event ranges', () => {
    expect(formatUKEventDateRange(bankHoliday)).toBe('Aug 2, 2027');
    expect(formatUKEventDateRange(schoolHoliday)).toBe('Jul 23, 2027 – Aug 3, 2027');
  });
});
