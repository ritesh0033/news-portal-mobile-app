import { Stack } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AdminOnly } from '@/components/admin/AdminOnly';
import { BreakdownBar } from '@/components/dashboard/BreakdownBar';
import { StatCard } from '@/components/dashboard/StatCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { ErrorState, LoadingState } from '@/components/ui/States';
import type { RoleName } from '@/features/accounts/types';
import type { AdSlotName } from '@/features/ads/api';
import { useAdminOverview } from '@/features/admin/hooks';
import type { AdDisplayStatus } from '@/features/admin/types';
import type { CommentStatus, NewsStatus } from '@/features/news/types';
import { useT, type StringKey } from '@/i18n';
import { localDigits } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const STATUS_COLOR: Record<NewsStatus, string> = {
  draft: '#A8A29E',
  pending_review: '#F59E0B',
  published: '#10B981',
  rejected: '#EF4444',
  archived: '#94A3B8',
};

const STATUS_LABEL: Record<NewsStatus, StringKey> = {
  draft: 'statusDraft',
  pending_review: 'statusPending',
  published: 'statusPublished',
  rejected: 'statusRejected',
  archived: 'statusArchived',
};

const ROLE_COLOR: Record<RoleName, string> = {
  superadmin: '#BB1919',
  reporter: '#6366F1',
  reader: '#A8A29E',
};

const ROLE_LABEL: Record<RoleName, StringKey> = {
  superadmin: 'roleSuperadmin',
  reporter: 'roleReporter',
  reader: 'roleReader',
};

const COMMENT_COLOR: Record<CommentStatus, string> = {
  pending: '#F59E0B',
  approved: '#10B981',
  rejected: '#EF4444',
};

const COMMENT_LABEL: Record<CommentStatus, StringKey> = {
  pending: 'commentStatusPending',
  approved: 'commentApproved',
  rejected: 'commentRejected',
};

const SLOT_COLOR: Record<AdSlotName, string> = {
  home_top: '#BB1919',
  home_side: '#6366F1',
  article_inline: '#10B981',
  article_bottom: '#F59E0B',
};

const SLOT_LABEL: Record<AdSlotName, StringKey> = {
  home_top: 'slotHomeTop',
  home_side: 'slotHomeSide',
  article_inline: 'slotArticleInline',
  article_bottom: 'slotArticleBottom',
};

const AD_STATUS_ORDER: AdDisplayStatus[] = ['running', 'scheduled', 'paused', 'ended'];
const AD_STATUS_COLOR: Record<AdDisplayStatus, string> = {
  running: '#10B981',
  scheduled: '#0EA5E9',
  paused: '#F59E0B',
  ended: '#A8A29E',
};

const AD_STATUS_LABEL: Record<AdDisplayStatus, StringKey> = {
  running: 'adStatusRunning',
  scheduled: 'adStatusScheduled',
  paused: 'adStatusPaused',
  ended: 'adStatusEnded',
};

function countBy<T extends string>(items: T[]): Partial<Record<T, number>> {
  const counts: Partial<Record<T, number>> = {};
  for (const item of items) counts[item] = (counts[item] ?? 0) + 1;
  return counts;
}

/** Mirrors the web's dashboard/superadmin/analytics/page.tsx. */
export default function AdminAnalyticsScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const overview = useAdminOverview();

  const renderContent = () => {
    if (overview.isPending) return <LoadingState />;
    if (overview.isError) {
      return <ErrorState message={apiErrorMessage(overview.error, edition)} onRetry={() => void overview.refetch()} />;
    }

    const { articles, users, ads, comments } = overview.data;
    const articlesByStatus = countBy(articles.results.map((a) => a.status));
    const usersByRole = countBy(users.results.map((u) => (u.role?.name ?? 'reader') as RoleName));
    const commentsByStatus = countBy(comments.results.map((c) => c.status));
    const adsBySlot = countBy(ads.results.map((a) => a.slot));
    const adsByStatus = countBy(ads.results.map((a) => a.display_status));

    const totalImpressions = ads.results.reduce((sum, ad) => sum + ad.impressions, 0);
    const totalClicks = ads.results.reduce((sum, ad) => sum + ad.clicks, 0);
    const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';

    const panelStyle = [styles.panel, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }];

    return (
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={overview.isRefetching} onRefresh={() => void overview.refetch()} />}>
        <View style={styles.content}>
          <View style={styles.statsRow}>
          <StatCard label={t('adImpressions')} value={localDigits(totalImpressions, edition)} accent="neutral" />
          <StatCard label={t('adClicks')} value={localDigits(totalClicks, edition)} accent="neutral" />
          <StatCard label={t('clickThroughRate')} value={`${localDigits(ctr, edition)}%`} accent="brand" fullWidth />
        </View>

        <View style={panelStyle}>
          <AppText variant="caption" tone="muted" style={styles.panelTitle}>
            {t('articlesByStatus')}
          </AppText>
          {(Object.keys(STATUS_COLOR) as NewsStatus[]).map((status) => {
            const val = articlesByStatus[status] ?? 0;
            return (
              <BreakdownBar
                key={status}
                label={t(STATUS_LABEL[status])}
                value={val}
                displayValue={localDigits(val, edition)}
                total={articles.count}
                color={STATUS_COLOR[status]}
              />
            );
          })}
        </View>

        <View style={panelStyle}>
          <AppText variant="caption" tone="muted" style={styles.panelTitle}>
            {t('usersByRole')}
          </AppText>
          {(Object.keys(ROLE_COLOR) as RoleName[]).map((role) => {
            const val = usersByRole[role] ?? 0;
            return (
              <BreakdownBar
                key={role}
                label={t(ROLE_LABEL[role])}
                value={val}
                displayValue={localDigits(val, edition)}
                total={users.count}
                color={ROLE_COLOR[role]}
              />
            );
          })}
        </View>

        <View style={panelStyle}>
          <AppText variant="caption" tone="muted" style={styles.panelTitle}>
            {t('commentsByStatus')}
          </AppText>
          {(Object.keys(COMMENT_COLOR) as CommentStatus[]).map((status) => {
            const val = commentsByStatus[status] ?? 0;
            return (
              <BreakdownBar
                key={status}
                label={t(COMMENT_LABEL[status])}
                value={val}
                displayValue={localDigits(val, edition)}
                total={comments.count}
                color={COMMENT_COLOR[status]}
              />
            );
          })}
        </View>

        <View style={panelStyle}>
          <AppText variant="caption" tone="muted" style={styles.panelTitle}>
            {t('adsBySlot')}
          </AppText>
          {(Object.keys(SLOT_COLOR) as AdSlotName[]).map((slot) => {
            const val = adsBySlot[slot] ?? 0;
            return (
              <BreakdownBar
                key={slot}
                label={t(SLOT_LABEL[slot])}
                value={val}
                displayValue={localDigits(val, edition)}
                total={ads.count}
                color={SLOT_COLOR[slot]}
              />
            );
          })}
        </View>

        <View style={panelStyle}>
          <AppText variant="caption" tone="muted" style={styles.panelTitle}>
            {t('adsByStatus')}
          </AppText>
          {AD_STATUS_ORDER.map((status) => {
            const val = adsByStatus[status] ?? 0;
            return (
              <BreakdownBar
                key={status}
                label={t(AD_STATUS_LABEL[status])}
                value={val}
                displayValue={localDigits(val, edition)}
                total={ads.count}
                color={AD_STATUS_COLOR[status]}
              />
            );
          })}
        </View>
        </View>
        <SiteFooter />
      </ScrollView>
    );
  };

  return (
    <AdminOnly>
      <Stack.Screen options={{ title: t('analytics') }} />
      {renderContent()}
    </AdminOnly>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.lg },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  panel: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  panelTitle: {
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
});
