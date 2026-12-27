import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import NepaliDate from 'nepali-datetime';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { weatherIcon } from '@/components/locations/weather-icon';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useCalendarDay, useCalendarDays } from '@/features/calendar/hooks';
import { useReaderPlace } from '@/features/locations/hooks';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useT } from '@/i18n';
import {
  adPartsAtOffset,
  bsDateKey,
  englishWeekday,
  formatAdDateAtOffset,
  formatAdIsoDate,
  formatAdMonthTitle,
  formatBsDate,
  formatClockAtOffset,
  formatUtcOffsetLabel,
  getBsDateAtOffset,
  humidityLabel,
  nepaliWeekday,
  temperatureLabel,
  toDevanagariDigits,
  weatherLabel,
  windSpeedLabel,
} from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_NP = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिहि', 'शुक्र', 'शनि'];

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

export default function CalendarTabScreen() {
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
  const [bsCursor, setBsCursor] = useState<MonthCursor>(() => ({ year: todayBsYear, month: todayBsMonth }));
  const [adCursor, setAdCursor] = useState<MonthCursor>(() => ({ year: todayAd.year, month: todayAd.month }));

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

  const todayBsKey = bsDateKey(todayBs);
  const todayKey = isNepali ? todayBsKey : todayAd.iso;
  const todayInfo = useCalendarDay(todayBsKey);
  const rangeInfo = useCalendarDays(monthInfo.fromIso, monthInfo.toIso);
  const byDate = useMemo(() => {
    const map = new Map<string, { event: string; tithi: string; is_holiday: boolean }>();
    for (const row of rangeInfo.data ?? []) {
      map.set(isNepali ? row.bs_date : row.ad_date, row);
    }
    return map;
  }, [rangeInfo.data, isNepali]);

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

  const monthEvents = Array.from(byDate.entries()).filter(([, v]) => Boolean(v.event));
  const weekdays = isNepali ? WEEKDAYS_NP : WEEKDAYS_EN;
  const todayHeading = isNepali
    ? `${formatBsDate(todayBs, 'ne')} · ${nepaliWeekday(todayBs.getDay())}`
    : `${formatAdDateAtOffset(now, utcOffsetSeconds)} · ${englishWeekday(todayAd.weekday)}`;
  const clock = formatClockAtOffset(now, edition, utcOffsetSeconds);
  const isDay = place?.weather?.isDay ?? clock.isDay;
  const isAbroad = Boolean(place?.countryCode && place.countryCode !== 'np');
  const tzLabel = isAbroad ? formatUtcOffsetLabel(place?.utcOffsetSeconds, place?.timeZoneAbbr) : '';
  const liveTimeText = tzLabel ? `${clock.time} ${tzLabel}` : clock.time;
  const placeName = place ? (isNepali ? place.name : place.nameEn) || null : null;
  const weather = place?.weather ?? null;
  const weatherDetails = [
    weather?.feelsLikeC != null ? `${t('feelsLike')} ${temperatureLabel(weather.feelsLikeC, edition)}` : null,
    weather?.humidity != null ? `${t('humidity')} ${humidityLabel(weather.humidity, edition)}` : null,
    weather?.windSpeedKmh != null ? `${t('wind')} ${windSpeedLabel(weather.windSpeedKmh, edition)}` : null,
  ].filter((part): part is string => Boolean(part));

  const onPlacePress = () => {
    if (permission === 'granted') {
      void refreshReaderLocation();
    } else {
      void requestPreciseLocation();
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
      <View style={styles.inner}>
      {/* Today summary card */}
      <View style={[styles.todayCard, { borderColor: colors.brandBorder, backgroundColor: colors.brandSoft }]}>
        <View style={styles.todayTopRow}>
          <AppText variant="caption" style={[styles.todayKicker, { color: colors.brand }]}>
            {t('todaysCalendar').toUpperCase()}
          </AppText>
          <View style={styles.liveClockPill}>
            <Ionicons
              name={isDay ? 'sunny-outline' : 'moon-outline'}
              size={13}
              color={isDay ? colors.accent : colors.indigo}
            />
            <AppText variant="caption" style={styles.liveClockText}>
              {liveTimeText}
            </AppText>
          </View>
        </View>
        <AppText variant="heading">{todayHeading}</AppText>
        <AppText variant="caption" tone="muted">
          {isNepali ? formatAdDateAtOffset(now, utcOffsetSeconds) : formatBsDate(todayBs, 'en')}
        </AppText>
        {placeName || weather ? (
          <View style={[styles.weatherBox, { borderTopColor: colors.brandBorder }]}>
            {placeName ? (
              <Pressable accessibilityRole="button" onPress={onPlacePress} style={styles.placeRow}>
                <Ionicons name="location-outline" size={14} color={colors.brand} />
                <AppText variant="label" style={styles.placeText} numberOfLines={1}>
                  {placeName}
                </AppText>
              </Pressable>
            ) : null}
            {weather ? (
              <View style={styles.weatherMeta}>
                <View style={styles.weatherMainRow}>
                  <Ionicons name={weatherIcon(weather.weatherCode, isDay)} size={15} color={colors.brand} />
                  <AppText variant="label">
                    {`${temperatureLabel(weather.temperatureC, edition)} · ${weatherLabel(weather.weatherCode, edition)}`}
                  </AppText>
                </View>
                {weatherDetails.length > 0 ? (
                  <AppText variant="caption" tone="muted">
                    {weatherDetails.join(' · ')}
                  </AppText>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
        {todayInfo.data?.tithi ? (
          <AppText variant="label" tone="muted">
            {todayInfo.data.tithi}
          </AppText>
        ) : null}
        {todayInfo.data?.event ? (
          <AppText variant="body" style={{ color: colors.brand }}>
            {todayInfo.data.event}
          </AppText>
        ) : null}
      </View>

      <Button
        title={`${t('dateConverter')} (${t('serviceDateConverterSub')})`}
        icon="swap-horizontal-outline"
        variant="secondary"
        onPress={() => router.push('/date-converter')}
      />

      {/* Month header */}
      <View style={styles.monthBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => stepMonth(-1)}
          style={[styles.navBtn, { borderColor: colors.border }]}>
          <AppText variant="subheading">‹</AppText>
        </Pressable>
        <AppText variant="subheading">{monthInfo.title}</AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => stepMonth(1)}
          style={[styles.navBtn, { borderColor: colors.border }]}>
          <AppText variant="subheading">›</AppText>
        </Pressable>
      </View>

      {/* Weekday headers */}
      <View style={styles.gridRow}>
        {weekdays.map((day, idx) => (
          <View key={day} style={styles.cell}>
            <AppText
              variant="caption"
              style={[styles.weekdayText, idx === 6 ? { color: colors.brand } : { color: colors.textMuted }]}>
              {day}
            </AppText>
          </View>
        ))}
      </View>

      {/* Month grid */}
      <View style={styles.grid}>
        {cells.map((day, idx) => {
          if (day === null) return <View key={`empty-${idx}`} style={styles.cell} />;
          const key = toIsoDate(activeCursor.year, activeCursor.month, day);
          const row = byDate.get(key);
          const isToday = key === todayKey;
          const isSaturday = idx % 7 === 6;
          const holiday = row?.is_holiday || isSaturday;
          return (
            <View
              key={key}
              style={[
                styles.cell,
                styles.dayCell,
                isToday ? { backgroundColor: colors.brand, borderRadius: radius.sm } : null,
              ]}>
              <AppText
                style={[
                  styles.dayNum,
                  isToday
                    ? { color: '#FFFFFF', fontWeight: '800' }
                    : holiday
                      ? { color: colors.brand, fontWeight: '700' }
                      : { color: colors.text },
                ]}>
                {isNepali ? toDevanagariDigits(day) : String(day)}
              </AppText>
              {row?.event ? (
                <View style={[styles.eventDot, { backgroundColor: isToday ? '#FFFFFF' : colors.brand }]} />
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Events in month */}
      <View style={styles.eventsWrap}>
        {monthEvents.length === 0 ? (
          <AppText variant="caption" tone="muted">
            {t('noEventsToday')}
          </AppText>
        ) : (
          monthEvents.map(([dateKey, row]) => (
            <View key={dateKey} style={[styles.eventRow, { borderColor: colors.border }]}>
              <AppText variant="label" style={row.is_holiday ? { color: colors.brand } : undefined}>
                {isNepali ? toDevanagariDigits(dateKey) : formatAdIsoDate(dateKey)}
              </AppText>
              <AppText variant="body" tone="muted" style={styles.eventText}>
                {row.event}
              </AppText>
            </View>
          ))
        )}
      </View>
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  inner: { padding: spacing.lg, gap: spacing.lg },
  todayCard: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, gap: spacing.xs },
  todayTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  todayKicker: { fontWeight: '700', letterSpacing: 1 },
  liveClockPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  liveClockText: { fontWeight: '700' },
  weatherBox: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: spacing.xs, paddingTop: spacing.sm, gap: 4 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  placeText: { flexShrink: 1 },
  weatherMeta: { gap: 2 },
  weatherMainRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridRow: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  dayCell: { minHeight: 42 },
  weekdayText: { fontWeight: '700' },
  dayNum: { fontSize: 15, fontWeight: '600' },
  eventDot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  eventsWrap: { gap: spacing.sm, marginTop: spacing.sm },
  eventRow: { paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  eventText: { fontSize: 14 },
});
