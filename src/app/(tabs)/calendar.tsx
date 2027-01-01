import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import NepaliDate from 'nepali-datetime';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  CalendarScopeToggle,
  UKCalendarEventRow,
  UKCategoryLegend,
  UKRegionFilterBar,
} from '@/components/calendar/UKCalendarControls';
import { weatherIcon } from '@/components/locations/weather-icon';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useCalendarDay, useCalendarDays, useUKCalendarEvents } from '@/features/calendar/hooks';
import type { CalendarScope, UKRegionFilter } from '@/features/calendar/types';
import { expandUKEventDates, getUKDayDots, isUKDayOff } from '@/features/calendar/uk-utils';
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

function bsToAdIso(bsYear: number, bsMonthIndex: number, bsDay: number): string {
  const d = new NepaliDate(bsYear, bsMonthIndex, bsDay).getDateObject();
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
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

  const [manualScope, setManualScope] = useState<CalendarScope | null>(null);
  const [ukRegion, setUkRegion] = useState<UKRegionFilter>('all');
  const scope: CalendarScope = manualScope ?? (place?.countryCode === 'gb' ? 'uk' : 'nepal');

  const showNepal = scope === 'nepal' || scope === 'both';
  const showUk = scope === 'uk' || scope === 'both';
  // Pure UK mode always renders a Gregorian (AD) grid regardless of edition.
  const useBsGrid = isNepali && scope !== 'uk';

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

  const activeCursor = useBsGrid ? bsCursor : adCursor;

  const monthInfo = useMemo(() => {
    if (useBsGrid) {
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
  }, [useBsGrid, bsCursor, adCursor]);

  const todayBsKey = bsDateKey(todayBs);
  const todayKey = useBsGrid ? todayBsKey : todayAd.iso;
  const todayInfo = useCalendarDay(todayBsKey);
  const rangeInfo = useCalendarDays(monthInfo.fromIso, monthInfo.toIso, showNepal);
  const ukInfo = useUKCalendarEvents({
    fromAdIso: monthInfo.fromIso,
    toAdIso: monthInfo.toIso,
    region: ukRegion,
    enabled: showUk,
  });

  const nepalByDate = useMemo(() => {
    const map = new Map<string, { event: string; tithi: string; is_holiday: boolean }>();
    for (const row of rangeInfo.data ?? []) {
      map.set(useBsGrid ? row.bs_date : row.ad_date, row);
    }
    return map;
  }, [rangeInfo.data, useBsGrid]);

  const ukByAdDate = useMemo(
    () => expandUKEventDates(ukInfo.data ?? [], monthInfo.fromIso, monthInfo.toIso),
    [ukInfo.data, monthInfo.fromIso, monthInfo.toIso],
  );

  const stepMonth = (delta: number) => {
    manualMonthRef.current = true;
    if (useBsGrid) setBsCursor((prev) => shiftMonth(prev, delta));
    else setAdCursor((prev) => shiftMonth(prev, delta));
  };

  const onScopeChange = (next: CalendarScope) => {
    setManualScope(next);
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: monthInfo.startDow }, () => null),
    ...Array.from({ length: monthInfo.totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const nepalMonthEvents = showNepal
    ? Array.from(nepalByDate.entries()).filter(([, v]) => Boolean(v.event))
    : [];
  const ukMonthEvents = showUk ? (ukInfo.data ?? []) : [];

  const weekdays = useBsGrid ? WEEKDAYS_NP : WEEKDAYS_EN;
  const todayHeading = isNepali && scope !== 'uk'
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
      {/* Calendar scope toggle (Nepal | UK | Both) */}
      <CalendarScopeToggle value={scope} onChange={onScopeChange} />

      {/* One-tap UK region filter pills */}
      {showUk ? <UKRegionFilterBar value={ukRegion} onChange={setUkRegion} /> : null}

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
          {isNepali && scope !== 'uk'
            ? formatAdDateAtOffset(now, utcOffsetSeconds)
            : formatBsDate(todayBs, isNepali ? 'ne' : 'en')}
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
        {showNepal && todayInfo.data?.tithi ? (
          <AppText variant="label" tone="muted">
            {todayInfo.data.tithi}
          </AppText>
        ) : null}
        {showNepal && todayInfo.data?.event ? (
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

      {showUk ? <UKCategoryLegend /> : null}

      {/* Weekday headers */}
      <View style={styles.gridRow}>
        {weekdays.map((day, idx) => {
          const isNepalSatHeader = showNepal && idx === 6;
          const isUkWeekendHeader = scope === 'uk' && (idx === 0 || idx === 6);
          return (
            <View key={day} style={styles.cell}>
              <AppText
                variant="caption"
                style={[
                  styles.weekdayText,
                  isNepalSatHeader
                    ? { color: colors.brand }
                    : isUkWeekendHeader
                      ? { color: colors.textMuted, opacity: 0.75 }
                      : { color: colors.textMuted },
                ]}>
                {day}
              </AppText>
            </View>
          );
        })}
      </View>

      {/* Month grid */}
      <View style={styles.grid}>
        {cells.map((day, idx) => {
          if (day === null) return <View key={`empty-${idx}`} style={styles.cell} />;
          const key = toIsoDate(activeCursor.year, activeCursor.month, day);
          const adKey = useBsGrid ? bsToAdIso(activeCursor.year, activeCursor.month, day) : key;
          const nepalRow = showNepal ? nepalByDate.get(key) : undefined;
          const ukDayEvents = showUk ? ukByAdDate.get(adKey) : undefined;
          const isToday = key === todayKey;
          const dow = idx % 7;
          const isSaturday = dow === 6;
          const isUkWeekend = scope === 'uk' && (dow === 0 || dow === 6);
          const holiday =
            (showNepal && (nepalRow?.is_holiday || (scope === 'nepal' && isSaturday) || (scope === 'both' && isSaturday))) ||
            (showUk && isUKDayOff(ukDayEvents));

          const dotColors: string[] = [];
          if (showNepal && nepalRow?.event) dotColors.push(colors.brand);
          if (showUk) {
            for (const c of getUKDayDots(ukDayEvents, 3 - dotColors.length)) {
              if (!dotColors.includes(c)) dotColors.push(c);
            }
          }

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
                      : isUkWeekend
                        ? { color: colors.textMuted, fontWeight: '600' }
                        : { color: colors.text },
                ]}>
                {useBsGrid ? toDevanagariDigits(day) : String(day)}
              </AppText>
              {dotColors.length > 0 ? (
                <View style={styles.dotsRow}>
                  {dotColors.map((dotColor, dotIdx) => (
                    <View
                      key={`${key}-dot-${dotIdx}`}
                      style={[
                        styles.eventDot,
                        { backgroundColor: isToday ? '#FFFFFF' : dotColor },
                      ]}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* UK Events section */}
      {showUk ? (
        <View style={styles.eventsWrap}>
          {scope === 'both' ? (
            <AppText variant="label" tone="muted" style={styles.sectionHeading}>
              {t('ukEventsHeading')}
            </AppText>
          ) : null}
          {ukInfo.isLoading ? (
            <View style={styles.stateRow}>
              <ActivityIndicator size="small" color={colors.brand} />
              <AppText variant="caption" tone="muted">
                {t('loading')}
              </AppText>
            </View>
          ) : ukInfo.isError ? (
            <View style={styles.errorBox}>
              <AppText variant="caption" style={{ color: colors.brand }}>
                {t('ukLoadError')}
              </AppText>
              <Button title={t('retry')} variant="secondary" onPress={() => void ukInfo.refetch()} />
            </View>
          ) : ukMonthEvents.length === 0 ? (
            <AppText variant="caption" tone="muted">
              {t('ukNoEvents')}
            </AppText>
          ) : (
            ukMonthEvents.map((ev) => <UKCalendarEventRow key={ev.id} event={ev} />)
          )}
          <AppText variant="caption" tone="muted" style={styles.attribution}>
            {t('ukCalendarAttribution')}
          </AppText>
        </View>
      ) : null}

      {/* Nepal Events section */}
      {showNepal ? (
        <View style={styles.eventsWrap}>
          {scope === 'both' ? (
            <AppText variant="label" tone="muted" style={styles.sectionHeading}>
              {t('nepalEventsHeading')}
            </AppText>
          ) : null}
          {nepalMonthEvents.length === 0 ? (
            <AppText variant="caption" tone="muted">
              {t('noEventsToday')}
            </AppText>
          ) : (
            nepalMonthEvents.map(([dateKey, row]) => (
              <View key={dateKey} style={[styles.eventRow, { borderColor: colors.border }]}>
                <AppText variant="label" style={row.is_holiday ? { color: colors.brand } : undefined}>
                  {useBsGrid ? toDevanagariDigits(dateKey) : formatAdIsoDate(dateKey)}
                </AppText>
                <AppText variant="body" tone="muted" style={styles.eventText}>
                  {row.event}
                </AppText>
              </View>
            ))
          )}
        </View>
      ) : null}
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
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  eventDot: { width: 5, height: 5, borderRadius: 3 },
  eventsWrap: { gap: spacing.sm, marginTop: spacing.xs },
  sectionHeading: { textTransform: 'uppercase', letterSpacing: 0.6 },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  errorBox: { gap: spacing.sm, paddingVertical: spacing.xs },
  attribution: { marginTop: spacing.xs, fontSize: 11.5, lineHeight: 16 },
  eventRow: { paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  eventText: { fontSize: 14 },
});
