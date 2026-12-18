import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useAppNotice } from '@/features/appconfig/hooks';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { openSafeUrl, safeHttpUrl } from '@/lib/url';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

/** Home-screen notices from the app config: a maintenance message, and "new version
 * available" (the blocking case is AppGate's). Renders nothing when there is nothing to say. */
export function AppNoticeBanner() {
  const notice = useAppNotice();
  const edition = useEdition();
  const t = useT();
  const { colors } = useTheme();

  const message = notice.maintenance ? pick(notice.maintenance.en, notice.maintenance.ne, edition) : '';
  const url = safeHttpUrl(notice.updateUrl);
  const showUpdate = notice.update === 'available' && url !== null;
  if (!message && !showUpdate) return null;

  const box = [styles.box, { backgroundColor: colors.surface, borderColor: colors.border }];
  return (
    <View style={styles.wrap}>
      {message ? (
        <View style={box}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <AppText variant="label" style={styles.text}>
            {message}
          </AppText>
        </View>
      ) : null}
      {showUpdate ? (
        <Pressable accessibilityRole="link" onPress={() => void openSafeUrl(url, 'system')} style={box}>
          <Ionicons name="arrow-up-circle-outline" size={20} color={colors.primary} />
          <AppText variant="label" style={styles.text}>
            {t('updateAvailable')}
          </AppText>
          <AppText variant="label" tone="primary">
            {t('updateNow')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1 },
});
