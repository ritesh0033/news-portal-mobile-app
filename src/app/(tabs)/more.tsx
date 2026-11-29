import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ListRow } from '@/components/ui/ListRow';
import { useLogout, useMe } from '@/features/accounts/hooks';
import { useT } from '@/i18n';
import { localDigits, pick } from '@/lib/format';
import { useEdition, usePreferencesStore } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { radius, spacing, useTheme } from '@/theme';

function AccountCard() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const me = useMe();

  if (!signedIn) {
    return (
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <AppText variant="subheading">{t('guest')}</AppText>
        <AppText tone="muted">{t('guestHint')}</AppText>
        <View style={styles.buttons}>
          <Button title={t('signIn')} onPress={() => router.push('/(auth)/login')} style={styles.flex} />
          <Button title={t('register')} variant="secondary" onPress={() => router.push('/(auth)/register')} style={styles.flex} />
        </View>
      </View>
    );
  }

  const user = me.data;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <AppText variant="subheading">{user ? pick(user.full_name, user.full_name_np, edition) || user.email : t('loading')}</AppText>
      {user ? <AppText tone="muted">{user.email}</AppText> : null}
    </View>
  );
}

export default function MoreScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const ward = usePreferencesStore((s) => s.ward);
  const signedIn = useIsSignedIn(edition);
  const logout = useLogout();

  const wardLabel = ward
    ? `${t('wardN', { n: ward.wardNumber })}, ${pick(ward.municipality.name, ward.municipality.name_np, edition)}, ${pick(ward.district.name, ward.district.name_np, edition)}`
    : t('notSet');

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <AccountCard />
      <View style={styles.group}>
        <ListRow icon="location-outline" title={t('myLocation')} value={wardLabel} onPress={() => router.push('/me/location')} />
        <ListRow icon="bookmark-outline" title={t('savedArticles')} onPress={() => router.push('/me/saved')} />
        <ListRow icon="time-outline" title={t('history')} onPress={() => router.push('/me/history')} />
        <ListRow icon="settings-outline" title={t('settings')} onPress={() => router.push('/settings')} />
        {signedIn ? (
          <ListRow icon="log-out-outline" title={t('signOut')} destructive onPress={() => logout.mutate()} />
        ) : null}
      </View>
      <AppText variant="caption" tone="faint" style={styles.version}>
        {t('version', { v: localDigits(Constants.expoConfig?.version ?? '0.0.0', edition) })}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: spacing.xxl },
  card: { margin: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, gap: spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  flex: { flex: 1 },
  group: { marginTop: spacing.sm },
  version: { textAlign: 'center', marginTop: spacing.xl },
});
