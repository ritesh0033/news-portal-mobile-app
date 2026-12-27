import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import NepaliDate from 'nepali-datetime';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { weatherIcon } from '@/components/locations/weather-icon';
import { AppText } from '@/components/ui/AppText';
import { useCalendarDay, useCalendarDays } from '@/features/calendar/hooks';
import { useReaderPlace } from '@/features/locations/hooks';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useT } from '@/i18n';
import {
  adPartsAtOffset,
  bsDateKey,
  formatAdDateAtOffset,
  formatAdMonthTitle,
  formatBsDate,
  formatClockAtOffset,
  formatDayDateShortAtOffset,
  formatUtcOffsetLabel,
  getBsDateAtOffset,
  nepaliWeekday,
  temperatureLabel,
  toDevanagariDigits,
  weatherLabel,
} from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const WEEKDAYS_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_NP = ['आ', 'सो', 'मं', 'बु', 'बि', 'शु', 'श'];

interface MonthCursor {
  year: number;
  month: number;
}

function shiftMonth(prev: MonthCursor, delta: number): MonthCursor {
  let m = prev.month + delta;
  let y = prev.year;
  if (m < 0) {
    m = 11;
    y -= 1;
  } else if (m > 11) {
    m = 0;
    y += 1;
  }
  return { year: y, month: m };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Ratopati-style compact homepage calendar widget displayed below BreakingBar:
 * today's weekday/date summary on the left side, paired with a small full
 * one-month grid on the right side. Tapping opens the full Calendar tab.
 */
export function HomeCalendarBar() {
  const t = useT();
  const router = useRouter();
  const edition = useEdition();
  const { colors } = useTheme();
  const isNepali = edition === 'ne';

  const { place, permission, requestPreciseLocation, refreshReaderLocation } = useReaderPlace();
  const utcOffsetSeconds = place?.utcOffsetSeconds ?? null;
  const now = useLiveClock();

  const todayAd = adPartsAtOffset(now, utcOffsetSeconds);
  const todayAdIso = todayAd.iso;
  const todayBs = useMemo(
    () => getBsDateAtOffset(new Date(`${todayAdIso}T12:00:00Z`), 0),
    [todayAdIso],
  );
  const todayBsYear = todayBs.getYear();
  const todayBsMonth = todayBs.getMonth();

  const manualMonthRef = useRef(false);
  const [bsCursor, setBsCursor] = useState<MonthCursor>(() => ({
    year: todayBsYear,
    month: todayBsMonth,
  }));
  const [adCursor, setAdCursor] = useState<MonthCursor>(() => ({
    year: todayAd.year,
    month: todayAd.month,
  }));

  // Keep the displayed month synced to the reader's country once its timezone offset arrives.
  useEffect(() => {
    if (manualMonthRef.current) return;
    setBsCursor((prev) =>
      prev.year === todayBsYear && prev.month === todayBsMonth
        ? prev
        : { year: todayBsYear, month: todayBsMonth },
    );
    setAdCursor((prev) =>
      prev.year === todayAd.year && prev.month === todayAd.month
        ? prev
        : { year: todayAd.year, month: todayAd.month },
    );
  }, [todayBsYear, todayBsMonth, todayAd.year, todayAd.month]);

  const activeCursor = isNepali ? bsCursor : adCursor;

  const monthInfo = useMemo(() => {
    if (isNepali) {
      const first = new NepaliDate(bsCursor.year, bsCursor.month, 1);
      const totalDays = NepaliDate.getDaysOfMonth(bsCursor.year, bsCursor.month);
      const last = new NepaliDate(bsCursor.year, bsCursor.month, totalDays);
      const toLocalIso = (d: Date) => toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
      return {
        title: first.formatNepali('MMMM YYYY'),
        totalDays,
        startDow: first.getDay(),
        fromIso: toLocalIso(first.getDateObject()),
        toIso: toLocalIso(last.getDateObject()),
      };
    }

    const totalDays = new Date(Date.UTC(adCursor.year, adCursor.month + 1, 0)).getUTCDate();
    const startDow = new Date(Date.UTC(adCursor.year, adCursor.month, 1)).getUTCDay();
    return {
      title: formatAdMonthTitle(adCursor.year, adCursor.month),
      totalDays,
      startDow,
      fromIso: toIsoDate(adCursor.year, adCursor.month, 1),
      toIso: toIsoDate(adCursor.year, adCursor.month, totalDays),
    };
  }, [isNepali, bsCursor, adCursor]);

  const todayBsKey = useMemo(() => bsDateKey(todayBs), [todayBs]);
  const todayKey = isNepali ? todayBsKey : todayAd.iso;
  const { data: todayInfo } = useCalendarDay(todayBsKey);
  const { data: rangeData } = useCalendarDays(monthInfo.fromIso, monthInfo.toIso);

  const byDate = useMemo(() => {
    const map = new Map<string, { event: string; tithi: string; is_holiday: boolean }>();
    for (const row of rangeData ?? []) {
      map.set(isNepali ? row.bs_date : row.ad_date, row);
    }
    return map;
  }, [rangeData, isNepali]);

  const stepMonth = (delta: number) => {
    manualMonthRef.current = true;
    if (isNepali) setBsCursor((prev) => shiftMonth(prev, delta));
    else setAdCursor((prev) => shiftMonth(prev, delta));
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: monthInfo.startDow }, () => null),
    ...Array.from({ length: monthInfo.totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weekdays = isNepali ? WEEKDAYS_NP : WEEKDAYS_EN;
  const isTodaySaturday = (isNepali ? todayBs.getDay() : todayAd.weekday) === 6;
  const isTodayHoliday = Boolean(todayInfo?.is_holiday || isTodaySaturday);

  const primaryDate = isNepali
    ? `${nepaliWeekday(todayBs.getDay())} ${todayBs.formatNepali('D MMMM YYYY')}`
    : formatDayDateShortAtOffset(now, utcOffsetSeconds);
  const secondaryDate = isNepali
    ? formatAdDateAtOffset(now, utcOffsetSeconds)
    : formatBsDate(todayBs, 'en');
  const detailLine = [todayInfo?.tithi, todayInfo?.event].filter(Boolean).join(' · ');
  const clock = formatClockAtOffset(now, edition, utcOffsetSeconds);
  const isDay = place?.weather?.isDay ?? clock.isDay;
  const isAbroad = Boolean(place?.countryCode && place.countryCode !== 'np');
  const tzLabel = isAbroad ? formatUtcOffsetLabel(place?.utcOffsetSeconds, place?.timeZoneAbbr) : '';
  const liveTime = tzLabel ? `${clock.time} ${tzLabel}` : clock.time;
  const placeName = place ? (isNepali ? place.name : place.nameEn) || null : null;
  const weatherLine = place?.weather
    ? `${temperatureLabel(place.weather.temperatureC, edition)} · ${weatherLabel(place.weather.weatherCode, edition)}`
    : null;

  const openFullCalendar = () => router.push('/(tabs)/calendar');
  const onPlacePress = () => {
    if (permission === 'granted') {
      void refreshReaderLocation();
    } else {
      void requestPreciseLocation();
    }
  };

  return (
    <View style={styles.row}>
      {/* Left side: live location, live temperature, and today summary outside the calendar container */}
      <View style={styles.leftToday}>
        {placeName ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={placeName}
            onPress={onPlacePress}
            style={styles.metaRow}>
            <Ionicons name="location-outline" size={11} color={colors.brand} />
            <AppText style={[styles.placeText, { color: colors.text }]} numberOfLines={1}>
              {placeName}
            </AppText>
          </Pressable>
        ) : null}

        {weatherLine && place?.weather ? (
          <View style={styles.metaRow}>
            <Ionicons
              name={weatherIcon(place.weather.weatherCode, isDay)}
              size={11}
              color={colors.textMuted}
            />
            <AppText style={[styles.tempText, { color: colors.textMuted }]} numberOfLines={1}>
              {weatherLine}
            </AppText>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('todaysCalendar')}
          onPress={openFullCalendar}
          style={[styles.todayBlock, (placeName || weatherLine) ? styles.todaySpaced : null]}>
          <AppText
            style={[styles.todayPrimary, { color: isTodayHoliday ? colors.brand : colors.text }]}
            numberOfLines={2}>
            {primaryDate}
          </AppText>
          <AppText style={[styles.todaySecondary, styles.alignRight, { color: colors.textMuted }]} numberOfLines={1}>
            {secondaryDate}
          </AppText>
          {detailLine ? (
            <AppText style={[styles.detailText, styles.alignRight, { color: colors.brand }]} numberOfLines={2}>
              {detailLine}
            </AppText>
          ) : null}

          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={11} color={colors.brand} />
            <AppText style={[styles.timeText, { color: colors.text }]} numberOfLines={1}>
              {liveTime}
            </AppText>
          </View>
        </Pressable>
      </View>

      {/* Right side: compact full one-month calendar inside its own container */}
      <View style={[styles.calendarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <Pressable accessibilityRole="button" onPress={openFullCalendar} style={styles.titleWrap}>
            <AppText style={[styles.monthTitle, { color: colors.text }]} numberOfLines={1}>
              {monthInfo.title}
            </AppText>
          </Pressable>

          <View style={styles.navGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={6}
              onPress={() => stepMonth(-1)}
              style={[styles.navBtn, { borderColor: colors.brandBorder, backgroundColor: colors.background }]}>
              <Ionicons name="chevron-back" size={11} color={colors.brand} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={6}
              onPress={() => stepMonth(1)}
              style={[styles.navBtn, { borderColor: colors.brandBorder, backgroundColor: colors.background }]}>
              <Ionicons name="chevron-forward" size={11} color={colors.brand} />
            </Pressable>
          </View>
        </View>

        <View style={styles.gridWrap}>
          <View style={styles.weekRow}>
            {weekdays.map((day, idx) => (
              <View key={`${day}-${idx}`} style={styles.cell}>
                <AppText
                  style={[styles.weekdayText, { color: idx === 6 ? colors.brand : colors.textMuted }]}
                  numberOfLines={1}>
                  {day}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (day === null) return <View key={`empty-${idx}`} style={styles.cell} />;
              const key = toIsoDate(activeCursor.year, activeCursor.month, day);
              const row = byDate.get(key);
              const isToday = key === todayKey;
              const isSaturday = idx % 7 === 6;
              const isHoliday = Boolean(row?.is_holiday || isSaturday);
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  onPress={openFullCalendar}
                  style={styles.cell}>
                  <View style={[styles.dayBubble, isToday ? { backgroundColor: colors.brand } : null]}>
                    <AppText
                      style={[
                        styles.dayNum,
                        isToday
                          ? { color: '#FFFFFF', fontWeight: '800' }
                          : isHoliday
                            ? { color: colors.brand, fontWeight: '700' }
                            : { color: colors.text },
                      ]}>
                      {isNepali ? toDevanagariDigits(day) : String(day)}
                    </AppText>
                    {row?.event ? (
                      <View
                        style={[
                          styles.eventDot,
                          { backgroundColor: isToday ? '#FFFFFF' : colors.brand },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  calendarCard: {
    width: 196,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs + 3,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  monthTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    lineHeight: 14,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  navBtn: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridWrap: {
    paddingHorizontal: 5,
    paddingTop: 3,
    paddingBottom: 4,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    fontSize: 8.5,
    fontWeight: '700',
    lineHeight: 12,
  },
  dayBubble: {
    width: 23,
    height: 19,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 9.5,
    fontWeight: '600',
    lineHeight: 11,
  },
  eventDot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 1.5,
    marginTop: 1,
  },
  leftToday: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  placeText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  tempText: {
    flexShrink: 1,
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 13,
  },
  todayBlock: {
    alignItems: 'flex-end',
    gap: 1,
  },
  todaySpaced: {
    marginTop: 5,
  },
  todayPrimary: {
    fontSize: 13.5,
    fontWeight: '800',
    lineHeight: 18,
    textAlign: 'right',
  },
  alignRight: {
    textAlign: 'right',
  },
  todaySecondary: {
    fontSize: 9.5,
    fontWeight: '500',
    lineHeight: 13,
  },
  detailText: {
    fontSize: 9.5,
    fontWeight: '600',
    lineHeight: 12,
    marginTop: 2,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
});
