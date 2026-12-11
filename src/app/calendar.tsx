import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import NepaliDate from 'nepali-datetime';
import { AppText } from '@/components/ui/AppText';
import { useCalendarDay, useCalendarDays } from '@/features/calendar/hooks';
import { useT } from '@/i18n';
import { bsDateKey, formatBsDate, getTodayBs, localDigits, nepaliWeekday, toDevanagariDigits } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_NP = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिहि', 'शुक्र', 'शनि'];

export default function CalendarScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const todayBs = useMemo(() => getTodayBs(), []);
  const [cursor, setCursor] = useState(() => ({ year: todayBs.getYear(), month: todayBs.getMonth() }));

  const monthInfo = useMemo(() => {
    const first = new NepaliDate(cursor.year, cursor.month, 1);
    const totalDays = NepaliDate.getDaysOfMonth(cursor.year, cursor.month);
    const last = new NepaliDate(cursor.year, cursor.month, totalDays);
    const startDow = first.getDay();
    const toIso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const title = edition === 'ne' ? first.formatNepali('MMMM YYYY') : first.format('MMMM YYYY');
    return {
      title,
      totalDays,
      startDow,
      fromIso: toIso(first.getDateObject()),
      toIso: toIso(last.getDateObject()),
    };
  }, [cursor, edition]);

  const todayKey = bsDateKey(todayBs);
  const todayInfo = useCalendarDay(todayKey);
  const rangeInfo = useCalendarDays(monthInfo.fromIso, monthInfo.toIso);
  const byBsDate = useMemo(() => {
    const map = new Map<string, { event: string; tithi: string; is_holiday: boolean }>();
    for (const row of rangeInfo.data ?? []) map.set(row.bs_date, row);
    return map;
  }, [rangeInfo.data]);

  const stepMonth = (delta: number) => {
    setCursor((prev) => {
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
    });
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: monthInfo.startDow }, () => null),
    ...Array.from({ length: monthInfo.totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthEvents = Array.from(byBsDate.entries()).filter(([, v]) => Boolean(v.event));
  const weekdays = edition === 'ne' ? WEEKDAYS_NP : WEEKDAYS_EN;

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('calendar') }} />

      {/* Today summary card */}
      <View style={[styles.todayCard, { borderColor: colors.brandBorder, backgroundColor: colors.brandSoft }]}>
        <AppText variant="caption" style={[styles.todayKicker, { color: colors.brand }]}>
          {t('todaysCalendar').toUpperCase()}
        </AppText>
        <AppText variant="heading">
          {formatBsDate(todayBs, 'ne')} · {nepaliWeekday(todayBs.getDay())}
        </AppText>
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
          const key = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const row = byBsDate.get(key);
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
                {edition === 'ne' ? toDevanagariDigits(day) : localDigits(day, edition)}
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
          monthEvents.map(([bsDate, row]) => (
            <View key={bsDate} style={[styles.eventRow, { borderColor: colors.border }]}>
              <AppText variant="label" style={row.is_holiday ? { color: colors.brand } : undefined}>
                {edition === 'ne' ? toDevanagariDigits(bsDate) : bsDate}
              </AppText>
              <AppText variant="body" tone="muted" style={styles.eventText}>
                {row.event}
              </AppText>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  todayCard: { padding: spacing.lg, borderRadius: radius.md, borderWidth: 1, gap: spacing.xs },
  todayKicker: { fontWeight: '700', letterSpacing: 1 },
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
