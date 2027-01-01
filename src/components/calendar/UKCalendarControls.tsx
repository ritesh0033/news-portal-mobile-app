import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import {
  UK_CATEGORY_COLORS,
  UK_REGION_FILTERS,
  type CalendarScope,
  type UKCalendarEvent,
  type UKEventCategory,
  type UKRegion,
  type UKRegionFilter,
} from '@/features/calendar/types';
import { formatUKEventDateRange } from '@/features/calendar/uk-utils';
import { useT } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { radius, spacing, useTheme } from '@/theme';

const SCOPE_OPTIONS: { value: CalendarScope; labelKey: StringKey }[] = [
  { value: 'nepal', labelKey: 'calendarScopeNepal' },
  { value: 'uk', labelKey: 'calendarScopeUk' },
  { value: 'both', labelKey: 'calendarScopeBoth' },
];

const REGION_LABEL_KEYS: Record<UKRegionFilter | UKRegion, StringKey> = {
  all: 'ukRegionAll',
  'uk-wide': 'ukRegionWide',
  england: 'ukRegionEngland',
  scotland: 'ukRegionScotland',
  wales: 'ukRegionWales',
  'northern-ireland': 'ukRegionNorthernIreland',
};

const CATEGORY_LABEL_KEYS: Record<UKEventCategory, StringKey> = {
  bank_holiday: 'ukCategoryBankHoliday',
  observance: 'ukCategoryObservance',
  civic: 'ukCategoryCivic',
  school_holiday: 'ukCategorySchoolHoliday',
};

export function CalendarScopeToggle({
  value,
  onChange,
}: {
  value: CalendarScope;
  onChange: (next: CalendarScope) => void;
}) {
  const t = useT();
  const { colors } = useTheme();

  return (
    <View style={[styles.segmented, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {SCOPE_OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={[
              styles.segmentBtn,
              active ? { backgroundColor: colors.brand } : null,
            ]}>
            <AppText
              variant="label"
              style={active ? { color: '#FFFFFF', fontWeight: '700' } : { color: colors.textMuted }}>
              {t(opt.labelKey)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function UKRegionFilterBar({
  value,
  onChange,
}: {
  value: UKRegionFilter;
  onChange: (next: UKRegionFilter) => void;
}) {
  const t = useT();
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.pillRow}>
      {UK_REGION_FILTERS.map((region) => {
        const active = region === value;
        return (
          <Pressable
            key={region}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(region)}
            style={[
              styles.pill,
              {
                backgroundColor: active ? colors.brandSoft : colors.surface,
                borderColor: active ? colors.brand : colors.border,
              },
            ]}>
            <AppText
              variant="caption"
              style={[
                styles.pillText,
                { color: active ? colors.brand : colors.text },
              ]}>
              {t(REGION_LABEL_KEYS[region])}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function UKCategoryLegend() {
  const t = useT();
  const { colors } = useTheme();
  const categories: UKEventCategory[] = ['bank_holiday', 'observance', 'civic', 'school_holiday'];

  return (
    <View style={styles.legendRow}>
      {categories.map((cat) => (
        <View key={cat} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: UK_CATEGORY_COLORS[cat] }]} />
          <AppText variant="caption" style={{ color: colors.textMuted }}>
            {t(CATEGORY_LABEL_KEYS[cat])}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export function UKCalendarEventRow({ event }: { event: UKCalendarEvent }) {
  const t = useT();
  const { colors } = useTheme();
  const accent = event.color || UK_CATEGORY_COLORS[event.category];
  const regions = event.regions.length > 0 ? event.regions : (['uk-wide'] as UKRegion[]);

  return (
    <View style={[styles.eventRow, { borderBottomColor: colors.border }]}>
      <View style={styles.eventTop}>
        <View style={styles.eventDateWrap}>
          <View style={[styles.categoryDot, { backgroundColor: accent }]} />
          <AppText variant="label" style={event.is_day_off ? { color: accent } : undefined}>
            {formatUKEventDateRange(event)}
          </AppText>
        </View>
        <View style={[styles.categoryBadge, { borderColor: accent }]}>
          <AppText variant="caption" style={[styles.badgeText, { color: accent }]}>
            {t(CATEGORY_LABEL_KEYS[event.category])}
          </AppText>
        </View>
      </View>

      <AppText variant="body" style={styles.eventTitle}>
        {event.title}
      </AppText>

      <View style={styles.metaRow}>
        {regions.map((region) => (
          <View
            key={`${event.id}-${region}`}
            style={[styles.regionBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppText variant="caption" style={[styles.regionText, { color: colors.textMuted }]}>
              {t(REGION_LABEL_KEYS[region])}
            </AppText>
          </View>
        ))}
        {event.notes ? (
          <AppText variant="caption" tone="muted" style={styles.notesText}>
            {event.notes}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pillText: {
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  eventRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  eventTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  eventDateWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryBadge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  regionBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  regionText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  notesText: {
    flexShrink: 1,
  },
});
