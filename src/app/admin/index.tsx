import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { type Href, Stack, useRouter } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AdminOnly } from '@/components/admin/AdminOnly';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { LevelBadge } from '@/components/dashboard/LevelBadge';
import { StatCard } from '@/components/dashboard/StatCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useMe } from '@/features/accounts/hooks';
import { useAdminOverview } from '@/features/admin/hooks';
import { useT, type StringKey } from '@/i18n';
import { localDigits, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

interface ManageSection {
  href: Href;
  titleKey: StringKey;
  descKey: StringKey;
  icon: keyof typeof Ionicons.glyphMap;
}

const MANAGE_SECTIONS: ManageSection[] = [
  { href: '/admin/articles', titleKey: 'allArticles', descKey: 'allArticlesDesc', icon: 'newspaper-outline' },
  { href: '/newsroom', titleKey: 'myArticles', descKey: 'myArticlesDesc', icon: 'create-outline' },
  { href: '/newsroom/review', titleKey: 'reviewQueue', descKey: 'reviewQueueDesc', icon: 'checkmark-done-outline' },
  { href: '/admin/comments', titleKey: 'commentModeration', descKey: 'commentsDesc', icon: 'chatbubbles-outline' },
  { href: '/admin/users', titleKey: 'users', descKey: 'usersDesc', icon: 'people-outline' },
  { href: '/admin/ads', titleKey: 'adSlots', descKey: 'adSlotsDesc', icon: 'megaphone-outline' },
  { href: '/admin/enquiries', titleKey: 'enquiries', descKey: 'enquiriesDesc', icon: 'mail-outline' },
  { href: '/admin/analytics', titleKey: 'analytics', descKey: 'analyticsDesc', icon: 'bar-chart-outline' },
];

/** Mirrors the web's dashboard/superadmin/page.tsx (Overview, Reporters, Manage). */
export default function AdminScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors, dark } = useTheme();
  const me = useMe();
  const overview = useAdminOverview();

  const adminName = me.data ? pick(me.data.full_name, me.data.full_name_np, edition) || me.data.email : '';
  const adminPhoto = me.data?.avatar ?? null;

  const renderBody = () => {
    if (overview.isPending) return <LoadingState />;
    if (overview.isError) {
      return <ErrorState message={apiErrorMessage(overview.error, edition)} onRetry={() => void overview.refetch()} />;
    }

    const { articles, users, ads, comments, enquiries } = overview.data;
    const pendingArticles = articles.results.filter((a) => a.status === 'pending_review').length;
    const runningAds = ads.results.filter((a) => a.display_status === 'running').length;
    const pendingComments = comments.results.filter((c) => c.status === 'pending').length;
    const unreadEnquiries = enquiries.count;
    const reporters = users.results.filter((u) => u.role?.name === 'reporter');

    const articleCountByAuthor = new Map<number, number>();
    for (const article of articles.results) {
      articleCountByAuthor.set(article.author.id, (articleCountByAuthor.get(article.author.id) ?? 0) + 1);
    }

    return (
      <>
        <View style={styles.section}>
          <AppText variant="caption" tone="muted" style={styles.sectionTitle}>
            {t('overview')}
          </AppText>
          <View style={styles.statsGrid}>
            <StatCard
              label={t('allArticles')}
              value={localDigits(articles.count, edition)}
              hint={t('pendingReviewCount', { n: localDigits(pendingArticles, edition) })}
              accent="brand"
              onPress={() => router.push('/admin/articles')}
            />
            <StatCard
              label={t('reporters')}
              value={localDigits(reporters.length, edition)}
              hint={t('usersTotalHint', { n: localDigits(users.count, edition) })}
              accent="neutral"
              onPress={() => router.push('/admin/users')}
            />
            <StatCard
              label={t('runningAds')}
              value={localDigits(runningAds, edition)}
              hint={t('totalCountHint', { n: localDigits(ads.count, edition) })}
              accent="emerald"
              onPress={() => router.push('/admin/ads')}
            />
            <StatCard
              label={t('pendingComments')}
              value={localDigits(pendingComments, edition)}
              hint={t('totalCountHint', { n: localDigits(comments.count, edition) })}
              accent="amber"
              onPress={() => router.push('/admin/comments')}
            />
            <StatCard
              label={t('users')}
              value={localDigits(users.count, edition)}
              hint={t('usersRolesHint')}
              accent="neutral"
              onPress={() => router.push('/admin/users')}
            />
            <StatCard
              label={t('enquiries')}
              value={localDigits(unreadEnquiries, edition)}
              hint={t('unread')}
              accent={unreadEnquiries > 0 ? 'red' : 'neutral'}
              onPress={() => router.push('/admin/enquiries')}
            />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="caption" tone="muted" style={styles.sectionTitle}>
              {t('reporters')}
            </AppText>
            <Pressable onPress={() => router.push('/admin/users')}>
              <AppText variant="caption" tone="primary" style={styles.linkText}>
                {t('manageAllUsers')} →
              </AppText>
            </Pressable>
          </View>

          {reporters.length === 0 ? (
            <EmptyState icon="people-outline" message={t('noReportersYet')} />
          ) : (
            <View style={[styles.cardList, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
              {reporters.map((reporter, idx) => {
                const name = pick(reporter.full_name, reporter.full_name_np, edition) || reporter.email;
                const photo = reporter.avatar ?? reporter.reporter_profile?.photo ?? null;
                const count = articleCountByAuthor.get(reporter.id) ?? 0;
                const isLast = idx === reporters.length - 1;
                return (
                  <Pressable
                    key={reporter.id}
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: '/admin/users/[id]', params: { id: String(reporter.id) } })}
                    style={({ pressed }) => [
                      styles.reporterRow,
                      !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                      { opacity: pressed ? 0.72 : 1 },
                    ]}>
                    {photo ? (
                      <Image source={photo} style={[styles.avatar, { backgroundColor: colors.skeleton }]} contentFit="cover" />
                    ) : (
                      <View style={[styles.avatarFallback, { backgroundColor: dark ? 'rgba(239,68,68,0.18)' : 'rgba(187,25,25,0.1)' }]}>
                        <AppText variant="caption" style={{ color: colors.primary, fontWeight: '700' }}>
                          {name.charAt(0).toUpperCase()}
                        </AppText>
                      </View>
                    )}
                    <View style={styles.reporterInfo}>
                      <AppText variant="label" numberOfLines={1}>
                        {name}
                      </AppText>
                      <AppText variant="caption" tone="muted" numberOfLines={1}>
                        {reporter.reporter_profile?.designation || reporter.email}
                      </AppText>
                      <View style={styles.reporterMeta}>
                        {reporter.reporter_profile ? <LevelBadge level={reporter.reporter_profile.level} /> : null}
                        <AppText variant="caption" tone="faint">
                          {t('articlesCount', { n: localDigits(count, edition) })}
                        </AppText>
                        {reporter.ward ? (
                          <AppText variant="caption" tone="faint">
                            · {t('wardN', { n: localDigits(reporter.ward, edition) })}
                          </AppText>
                        ) : null}
                      </View>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor: reporter.is_active
                            ? dark
                              ? 'rgba(6,78,59,0.4)'
                              : '#D1FAE5'
                            : dark
                              ? '#292524'
                              : '#F5F5F4',
                        },
                      ]}>
                      <AppText
                        variant="caption"
                        style={{
                          color: reporter.is_active ? (dark ? '#34D399' : '#065F46') : colors.textMuted,
                          fontWeight: '600',
                        }}>
                        {reporter.is_active ? t('accountActive') : t('accountInactive')}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <AppText variant="caption" tone="muted" style={styles.sectionTitle}>
            {t('manage')}
          </AppText>
          <View style={styles.manageGrid}>
            {MANAGE_SECTIONS.map((sec) => (
              <Pressable
                key={String(sec.href)}
                accessibilityRole="button"
                onPress={() => router.push(sec.href)}
                style={({ pressed }) => [
                  styles.manageCard,
                  { backgroundColor: colors.surfaceRaised, borderColor: colors.border, opacity: pressed ? 0.78 : 1 },
                ]}>
                <View style={[styles.manageIcon, { backgroundColor: dark ? 'rgba(239,68,68,0.16)' : 'rgba(187,25,25,0.09)' }]}>
                  <Ionicons name={sec.icon} size={20} color={colors.primary} />
                </View>
                <View style={styles.manageText}>
                  <AppText variant="label">{t(sec.titleKey)}</AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={2}>
                    {t(sec.descKey)}
                  </AppText>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
              </Pressable>
            ))}
          </View>
          <AppText variant="caption" tone="faint" style={styles.hint}>
            {t('adminHint')}
          </AppText>
        </View>
      </>
    );
  };

  return (
    <AdminOnly>
      <Stack.Screen options={{ title: t('adminDashboard') }} />
      <ScrollView
        contentContainerStyle={styles.screen}
        refreshControl={<RefreshControl refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()} />}>
        <View style={styles.main}>
          <DashboardHeader
            title={t('adminDashboard')}
            badge={t('roleSuperadmin')}
            name={adminName}
            photo={adminPhoto}
          />
          <View style={styles.quickActions}>
            <Button title={`+ ${t('newArticle')}`} onPress={() => router.push('/newsroom/new')} style={styles.flex} />
            <Button
              title={`+ ${t('breakingHeadline')}`}
              variant="secondary"
              onPress={() => router.push('/newsroom/breaking')}
              style={styles.flex}
            />
          </View>
          <View style={styles.body}>{renderBody()}</View>
        </View>
        <SiteFooter />
      </ScrollView>
    </AdminOnly>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'space-between' },
  main: { flexGrow: 1 },
  quickActions: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  flex: { flex: 1 },
  body: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase' },
  linkText: { fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cardList: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  reporterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  avatar: { width: 38, height: 38, borderRadius: radius.pill },
  avatarFallback: { width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  reporterInfo: { flex: 1, gap: 3 },
  reporterMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs, marginTop: 2 },
  statusPill: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  manageGrid: { gap: spacing.sm },
  manageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  manageIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageText: { flex: 1, gap: 2 },
  hint: { marginTop: spacing.xs, textAlign: 'center' },
});
