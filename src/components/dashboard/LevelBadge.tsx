import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { ReporterLevel } from '@/features/accounts/types';
import { useT, type StringKey } from '@/i18n';
import { radius, spacing, useTheme } from '@/theme';

const LEVEL_KEYS: Record<ReporterLevel, StringKey> = {
  ward: 'wardReporter',
  district: 'districtReporter',
  national: 'nationalReporter',
  international: 'internationalReporter',
};

const LIGHT_COLORS: Record<ReporterLevel, { bg: string; text: string }> = {
  international: { bg: '#E0F2FE', text: '#075985' },
  national: { bg: '#FEF3C7', text: '#92400E' },
  district: { bg: '#E0E7FF', text: '#3730A3' },
  ward: { bg: '#F5F5F4', text: '#57534E' },
};

const DARK_COLORS: Record<ReporterLevel, { bg: string; text: string }> = {
  international: { bg: '#082F49', text: '#7DD3FC' },
  national: { bg: '#451A03', text: '#FCD34D' },
  district: { bg: '#1E1B4B', text: '#A5B4FC' },
  ward: { bg: '#292524', text: '#D6D3D1' },
};

/** Mirrors the web dashboard's ReporterLevelBadge. */
export function LevelBadge({ level }: { level: ReporterLevel }) {
  const t = useT();
  const { dark } = useTheme();
  const palette = (dark ? DARK_COLORS : LIGHT_COLORS)[level];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <AppText variant="caption" style={[styles.text, { color: palette.text }]}>
        {t(LEVEL_KEYS[level])}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  text: {
    fontWeight: '600',
  },
});
