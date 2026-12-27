import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { type SelectOption, SelectSheet } from '@/components/ui/SelectSheet';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useCalendarDay } from '@/features/calendar/hooks';
import { useReaderPlace } from '@/features/locations/hooks';
import { useT } from '@/i18n';
import { adPartsAtOffset, getBsDateAtOffset, localDigits } from '@/lib/format';
import {
  AD_MONTHS,
  BS_MONTHS,
  convertAdToBs,
  convertBsToAd,
  getAdDaysInMonth,
  getAdYearBounds,
  getBsDaysInMonth,
  getBsYearBounds,
} from '@/lib/rates';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

type Direction = 'bs-to-ad' | 'ad-to-bs';

export default function DateConverterScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const { place } = useReaderPlace();
  const utcOffsetSeconds = place?.utcOffsetSeconds ?? null;

  const initialBs = useMemo(() => getBsDateAtOffset(new Date(), utcOffsetSeconds), [utcOffsetSeconds]);
  const initialAd = useMemo(() => adPartsAtOffset(new Date(), utcOffsetSeconds), [utcOffsetSeconds]);

  const [direction, setDirection] = useState<Direction>('bs-to-ad');
  const [year, setYear] = useState<number>(() => initialBs.getYear());
  const [month, setMonth] = useState<number>(() => initialBs.getMonth());
  const [day, setDay] = useState<number>(() => initialBs.getDate());

  const bsBounds = useMemo(() => getBsYearBounds(), []);
  const adBounds = useMemo(() => getAdYearBounds(), []);

  const switchDirection = (next: Direction) => {
    if (next === direction) return;
    const current = direction === 'bs-to-ad' ? convertBsToAd(year, month, day) : convertAdToBs(year, month, day);
    setDirection(next);
    if (current) {
      if (next === 'ad-to-bs') {
        setYear(current.adYear);
        setMonth(current.adMonthIndex);
        setDay(current.adDay);
      } else {
        setYear(current.bsYear);
        setMonth(current.bsMonthIndex);
        setDay(current.bsDay);
      }
      return;
    }
    if (next === 'ad-to-bs') {
      setYear(initialAd.year);
      setMonth(initialAd.month);
      setDay(initialAd.day);
    } else {
      setYear(initialBs.getYear());
      setMonth(initialBs.getMonth());
      setDay(initialBs.getDate());
    }
  };

  const resetToday = () => {
    const now = new Date();
    const todayBs = getBsDateAtOffset(now, utcOffsetSeconds);
    const todayAd = adPartsAtOffset(now, utcOffsetSeconds);
    if (direction === 'bs-to-ad') {
      setYear(todayBs.getYear());
      setMonth(todayBs.getMonth());
      setDay(todayBs.getDate());
    } else {
      setYear(todayAd.year);
      setMonth(todayAd.month);
      setDay(todayAd.day);
    }
  };

  const yearOptions: SelectOption<number>[] = useMemo(() => {
    const bounds = direction === 'bs-to-ad' ? bsBounds : adBounds;
    const list: SelectOption<number>[] = [];
    for (let y = bounds.maxYear; y >= bounds.minYear; y -= 1) {
      list.push({ value: y, label: localDigits(y, edition) });
    }
    return list;
  }, [direction, bsBounds, adBounds, edition]);

  const monthOptions: SelectOption<number>[] = useMemo(() => {
    const source = direction === 'bs-to-ad' ? BS_MONTHS : AD_MONTHS;
    return source.map((m) => ({
      value: m.index,
      label: edition === 'ne' ? `${localDigits(m.index + 1, 'ne')} · ${m.np}` : `${m.index + 1} · ${m.en}`,
    }));
  }, [direction, edition]);

  const maxDay = useMemo(
    () => (direction === 'bs-to-ad' ? getBsDaysInMonth(year, month) : getAdDaysInMonth(year, month)),
    [direction, year, month],
  );

  const clampedDay = Math.min(day, maxDay);

  const dayOptions: SelectOption<number>[] = useMemo(
    () =>
      Array.from({ length: maxDay }, (_, i) => {
        const d = i + 1;
        return { value: d, label: localDigits(d, edition) };
      }),
    [maxDay, edition],
  );

  const converted = useMemo(
    () =>
      direction === 'bs-to-ad'
        ? convertBsToAd(year, month, clampedDay)
        : convertAdToBs(year, month, clampedDay),
    [direction, year, month, clampedDay],
  );

  const calendarDay = useCalendarDay(converted?.bsKey ?? '');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('dateConverter') }} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.topRow}>
            <View style={styles.segWrap}>
              <Segmented
                options={[
                  { value: 'bs-to-ad', label: t('bsToAd') },
                  { value: 'ad-to-bs', label: t('adToBs') },
                ]}
                value={direction}
                onChange={switchDirection}
              />
            </View>
            <Button title={t('setToday')} variant="secondary" onPress={resetToday} style={styles.todayBtn} />
          </View>

          <View style={styles.fieldsRow}>
            <View style={styles.colYear}>
              <SelectSheet
                label={t('year')}
                placeholder={t('year')}
                options={yearOptions}
                value={year}
                onChange={setYear}
                searchable
              />
            </View>
            <View style={styles.colMonth}>
              <SelectSheet
                label={t('month')}
                placeholder={t('month')}
                options={monthOptions}
                value={month}
                onChange={setMonth}
              />
            </View>
            <View style={styles.colDay}>
              <SelectSheet
                label={t('day')}
                placeholder={t('day')}
                options={dayOptions}
                value={clampedDay}
                onChange={setDay}
              />
            </View>
          </View>
        </View>

        {converted ? (
          <View style={[styles.resultCard, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
            <View style={styles.resultHeader}>
              <Ionicons name="calendar-outline" size={20} color={colors.brand} />
              <AppText variant="caption" style={{ color: colors.brand, fontWeight: '700' }}>
                {t('convertedDate').toUpperCase()}
              </AppText>
            </View>

            <AppText variant="heading" style={styles.primaryResult}>
              {direction === 'bs-to-ad'
                ? edition === 'ne'
                  ? converted.adLabelNp
                  : converted.adLabelEn
                : edition === 'ne'
                  ? converted.bsLabelNp
                  : converted.bsLabelEn}
            </AppText>

            <AppText variant="label" tone="muted">
              {edition === 'ne' ? converted.weekdayNp : converted.weekdayEn}
            </AppText>

            <View style={[styles.detailGrid, { borderTopColor: colors.brandBorder }]}>
              <View style={styles.detailRow}>
                <AppText variant="caption" tone="muted">
                  {t('nepaliDateBs')}
                </AppText>
                <AppText variant="label">
                  {edition === 'ne' ? converted.bsLabelNp : converted.bsLabelEn} ({localDigits(converted.bsKey, edition)})
                </AppText>
              </View>
              <View style={styles.detailRow}>
                <AppText variant="caption" tone="muted">
                  {t('englishDateAd')}
                </AppText>
                <AppText variant="label">
                  {edition === 'ne' ? converted.adLabelNp : converted.adLabelEn} ({localDigits(converted.adIso, edition)})
                </AppText>
              </View>
            </View>

            {calendarDay.data ? (
              <View style={[styles.detailGrid, { borderTopColor: colors.brandBorder }]}>
                {calendarDay.data.tithi ? (
                  <View style={styles.detailRow}>
                    <AppText variant="caption" tone="muted">
                      {t('tithi')}
                    </AppText>
                    <AppText variant="label">{calendarDay.data.tithi}</AppText>
                  </View>
                ) : null}
                {calendarDay.data.event ? (
                  <View style={styles.detailRow}>
                    <AppText variant="caption" tone="muted">
                      {t('eventLabel')}
                    </AppText>
                    <AppText variant="label" style={calendarDay.data.is_holiday ? { color: colors.brand } : undefined}>
                      {calendarDay.data.event}
                    </AppText>
                  </View>
                ) : null}
                {calendarDay.data.is_holiday ? (
                  <AppText variant="caption" style={{ color: colors.brand, fontWeight: '700' }}>
                    {t('publicHoliday')}
                  </AppText>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppText tone="primary">{t('invalidDate')}</AppText>
          </View>
        )}
        </View>
        <SiteFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.lg },
  card: { padding: spacing.lg, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, gap: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  segWrap: { flex: 1 },
  todayBtn: { minHeight: 40, paddingHorizontal: spacing.md },
  fieldsRow: { flexDirection: 'row', gap: spacing.sm },
  colYear: { flex: 1.05 },
  colMonth: { flex: 1.45 },
  colDay: { flex: 0.85 },
  resultCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
  },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  primaryResult: { marginTop: spacing.xs },
  detailGrid: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  detailRow: { gap: 2 },
});
