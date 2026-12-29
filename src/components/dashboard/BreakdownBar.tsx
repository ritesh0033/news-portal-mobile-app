import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  label: string;
  value: number;
  displayValue?: string;
  total: number;
  color: string;
}

/** Mirrors the web dashboard's horizontal proportional BreakdownBar. */
export function BreakdownBar({ label, value, displayValue, total, color }: Props) {
  const { dark } = useTheme();
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <View style={styles.row}>
      <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.label}>
        {label}
      </AppText>
      <View style={[styles.track, { backgroundColor: dark ? '#292524' : '#F5F5F4' }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <AppText variant="caption" style={styles.value}>
        {displayValue ?? String(value)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    width: 112,
    textTransform: 'capitalize',
  },
  track: {
    flex: 1,
    height: 10,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  value: {
    width: 36,
    textAlign: 'right',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
