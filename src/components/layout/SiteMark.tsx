import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const ICON_NP = require('../../../assets/images/icon-np-256.png');

/**
 * Miniature masthead mark used when an article is credited to the site desk (`is_superadmin`),
 * matching `frontend/src/components/layout/SiteMark.tsx`.
 */
export function SiteMark({ subtitle, date }: { subtitle?: ReactNode; date?: ReactNode }) {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const { data: company } = useCompanyDetails();
  const name = company ? pick(company.name, company.name_np, edition) || t('appName') : t('appName');

  return (
    <View style={styles.row}>
      <View style={[styles.badge, { borderColor: colors.border, backgroundColor: '#FFFFFF' }]}>
        <Image source={ICON_NP} style={styles.icon} contentFit="contain" />
      </View>
      <View style={styles.textWrap}>
        <View style={styles.nameRow}>
          <AppText style={styles.name} numberOfLines={1}>
            {name}
          </AppText>
          {date}
        </View>
        {subtitle}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  badge: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: '100%', height: '100%' },
  textWrap: { flexShrink: 1, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm + 2,
    rowGap: 2,
  },
  name: { fontSize: 14, fontWeight: '400', letterSpacing: -0.2, lineHeight: 18 },
});
