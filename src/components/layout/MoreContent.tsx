import Constants from 'expo-constants';
import { type Href, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LEVEL_LABEL, ROLE_LABEL } from '@/components/newsroom/labels';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ListRow } from '@/components/ui/ListRow';
import { useCapabilities, useLogout, useMe } from '@/features/accounts/hooks';
import { useT } from '@/i18n';
import { localDigits, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { radius, spacing, useTheme } from '@/theme';
import { SiteFooter } from './SiteFooter';

function AccountCard({ onBeforeNavigate }: { onBeforeNavigate?: () => void }) {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const me = useMe();

  const go = (href: Href) => {
    onBeforeNavigate?.();
    router.push(href);
  };

  if (!signedIn) {
    return (
      <View style={styles.signInWrap}>
        <Button title={t('signIn')} onPress={() => go('/(auth)/login')} />
      </View>
    );
  }

  const user = me.data;
  const role = user?.role?.name;
  const level = user?.reporter_profile?.level;
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <AppText variant="subheading">{user ? pick(user.full_name, user.full_name_np, edition) || user.email : t('loading')}</AppText>
      {user ? <AppText tone="muted">{user.email}</AppText> : null}
      {role && role !== 'reader' ? (
        <AppText variant="label" tone="primary">
          {[t(ROLE_LABEL[role]), role === 'reporter' && level ? t(LEVEL_LABEL[level]) : null].filter(Boolean).join(' · ')}
        </AppText>
      ) : null}
    </View>
  );
}

/** Shared body for the More drawer in `HomeHeader`, `/more`, and the bottom More tab. */
export function MoreContent({
  onNavigate,
  onClose,
  showServices = false,
  showFooter = false,
}: {
  onNavigate?: () => void;
  onClose?: () => void;
  showServices?: boolean;
  showFooter?: boolean;
}) {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const signedIn = useIsSignedIn(edition);
  const logout = useLogout();
  const caps = useCapabilities();

  const go = (href: Href) => {
    (onNavigate ?? onClose)?.();
    router.push(href);
  };

  return (
    <ScrollView contentContainerStyle={showFooter ? styles.screenWithFooter : styles.screen}>
      <AccountCard onBeforeNavigate={onNavigate ?? onClose} />
      {caps.canWrite ? (
        <View style={styles.group}>
          <ListRow icon="create-outline" title={t('tabNewsroom')} onPress={() => go('/(tabs)/newsroom')} />
          {caps.canReview ? (
            <ListRow icon="checkmark-done-outline" title={t('reviewQueue')} onPress={() => go('/newsroom/review')} />
          ) : null}
          {caps.isSuperadmin ? <ListRow icon="shield-checkmark-outline" title={t('admin')} onPress={() => go('/admin')} /> : null}
        </View>
      ) : null}
      <View style={styles.group}>
        {signedIn ? (
          <ListRow icon="notifications-outline" title={t('notifications')} onPress={() => go('/me/notifications')} />
        ) : null}
        <ListRow icon="bookmark-outline" title={t('savedArticles')} onPress={() => go('/me/saved')} />
        <ListRow icon="time-outline" title={t('history')} onPress={() => go('/me/history')} />
        <ListRow icon="moon-outline" title={t('rashifal')} onPress={() => go('/rashifal')} />
      </View>
      {showServices ? (
        <View style={styles.group}>
          <ListRow icon="cash-outline" title={t('serviceForex')} onPress={() => go('/forex')} />
          <ListRow icon="diamond-outline" title={t('serviceGold')} onPress={() => go('/gold-silver')} />
          <ListRow icon="swap-horizontal-outline" title={t('dateConverter')} onPress={() => go('/date-converter')} />
          <ListRow icon="receipt-outline" title={t('vatCalculator')} onPress={() => go('/vat-calculator')} />
          <ListRow icon="calculator-outline" title={t('emiCalculator')} onPress={() => go('/emi-calculator')} />
        </View>
      ) : null}
      <View style={styles.group}>
        <ListRow icon="information-circle-outline" title={t('about')} onPress={() => go('/about')} />
        <ListRow icon="shield-checkmark-outline" title={t('privacyPolicy')} onPress={() => go('/privacy')} />
        <ListRow icon="document-text-outline" title={t('termsOfUse')} onPress={() => go('/terms')} />
        <ListRow icon="mail-outline" title={t('contactUs')} onPress={() => go('/contact')} />
        <ListRow icon="people-outline" title={t('ourTeam')} onPress={() => go('/team')} />
      </View>
      <View style={styles.group}>
        <ListRow icon="chatbox-ellipses-outline" title={t('sendFeedback')} onPress={() => go('/feedback')} />
        <ListRow icon="create-outline" title={t('notes')} onPress={() => go('/me/notes/index')} />
        <ListRow icon="settings-outline" title={t('settings')} onPress={() => go('/settings')} />
        {signedIn ? (
          <ListRow
            icon="log-out-outline"
            title={t('signOut')}
            destructive
            onPress={() => {
              onClose?.();
              logout.mutate();
            }}
          />
        ) : null}
      </View>
      <AppText variant="caption" tone="faint" style={styles.version}>
        {t('version', { v: localDigits(Constants.expoConfig?.version ?? '0.0.0', edition) })}
      </AppText>
      {showFooter ? (
        <View style={styles.footerWrap}>
          <SiteFooter />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: spacing.xxl },
  screenWithFooter: { flexGrow: 1 },
  footerWrap: { marginTop: spacing.xl },
  signInWrap: { marginHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.sm },
  card: { margin: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, gap: spacing.sm },
  group: { marginTop: spacing.sm },
  version: { textAlign: 'center', marginTop: spacing.xl },
});
