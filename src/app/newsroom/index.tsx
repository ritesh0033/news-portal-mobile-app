import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { BreakdownBar } from '@/components/dashboard/BreakdownBar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { LevelBadge } from '@/components/dashboard/LevelBadge';
import { StatCard } from '@/components/dashboard/StatCard';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { authorName } from '@/components/news/byline';
import { ArticleRow } from '@/components/newsroom/ArticleRow';
import { NewsroomOnly } from '@/components/newsroom/NewsroomOnly';
import { SCOPE_LABEL, STATUS_LABEL } from '@/components/newsroom/labels';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chips } from '@/components/ui/Chips';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useCapabilities, useMe } from '@/features/accounts/hooks';
import { useResolvedWard } from '@/features/locations/hooks';
import { useBreaking, useCategories } from '@/features/news/hooks';
import type { NewsListItem, NewsStatus, ScopeLevel } from '@/features/news/types';
import { useMyArticles, useReviewQueue, useSubmitDraft } from '@/features/newsroom/hooks';
import { useT } from '@/i18n';
import { localDigits, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

type Tab = 'district' | 'mine';
type StatusFilter = NewsStatus | 'all';
const STATUS_FILTERS: StatusFilter[] = ['all', 'draft', 'pending_review', 'published', 'rejected'];

const SCOPE_COLOR: Record<ScopeLevel, string> = {
  ward: '#10B981',
  district: '#14B8A6',
  province: '#0EA5E9',
  national: '#6366F1',
  international: '#94A3B8',
};

const STATUS_COLOR: Record<NewsStatus, string> = {
  draft: '#A8A29E',
  pending_review: '#F59E0B',
  published: '#10B981',
  rejected: '#EF4444',
  archived: '#94A3B8',
};

const STATUS_ORDER: NewsStatus[] = ['draft', 'pending_review', 'published', 'rejected', 'archived'];
const SCOPE_ORDER: ScopeLevel[] = ['ward', 'district', 'province', 'national', 'international'];

function groupBy<T, K>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}

/** Reporter & district/national reporter dashboard mirroring the web's Reporter & District dashboards. */
export default function NewsroomScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors, dark } = useTheme();
  const me = useMe();
  const caps = useCapabilities();

  const [tab, setTab] = useState<Tab>(caps.canReview ? 'district' : 'mine');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [detailsOnly, setDetailsOnly] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingSlug, setSubmittingSlug] = useState<string | null>(null);

  const activeTab: Tab = caps.canReview ? tab : 'mine';

  const mine = useMyArticles(null, 100);
  const queue = useReviewQueue(caps.canReview, 100);
  const submitDraft = useSubmitDraft();
  const breaking = useBreaking();
  const categories = useCategories();

  const level = me.data?.reporter_profile?.level;
  const needsWardName = !caps.isSuperadmin && me.data?.ward != null && (level === undefined || level === 'ward' || level === 'district');
  const resolvedWard = useResolvedWard(needsWardName ? (me.data?.ward ?? null) : null);

  const myArticles = useMemo(() => {
    const all = mine.data?.pages.flatMap((p) => p.results) ?? [];
    // Mirror the web reporter dashboard: scope to the active edition.
    return all.filter((a) => a.edition === edition);
  }, [mine.data, edition]);

  const queueItems = useMemo(() => {
    const all = queue.data?.pages.flatMap((p) => p.results) ?? [];
    return all.filter((a) => a.edition === edition);
  }, [queue.data, edition]);

  const onBarIds = useMemo(() => new Set((breaking.data ?? []).map((a) => a.id)), [breaking.data]);

  const needsDetails = useCallback(
    (a: NewsListItem) => Boolean(a.breaking_at) && a.status === 'published' && !a.excerpt,
    [],
  );

  const isOffBar = useCallback(
    (a: NewsListItem) => breaking.data !== undefined && !onBarIds.has(a.id),
    [breaking.data, onBarIds],
  );

  const detailsLeft = useMemo(
    () => myArticles.filter((a) => needsDetails(a) && a.details_status !== 'pending_review'),
    [myArticles, needsDetails],
  );
  const hiddenCount = useMemo(() => detailsLeft.filter(isOffBar).length, [detailsLeft, isOffBar]);

  const draftCount = useMemo(() => myArticles.filter((a) => a.status === 'draft').length, [myArticles]);
  const pendingCount = useMemo(() => myArticles.filter((a) => a.status === 'pending_review').length, [myArticles]);
  const publishedArticles = useMemo(() => myArticles.filter((a) => a.status === 'published'), [myArticles]);
  const myViews = useMemo(() => publishedArticles.reduce((sum, a) => sum + a.views, 0), [publishedArticles]);

  const visibleArticles = useMemo(() => {
    if (detailsOnly) return detailsLeft;
    return myArticles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (categoryId != null && a.category.id !== categoryId && a.category.parent !== categoryId) return false;
      return true;
    });
  }, [detailsOnly, detailsLeft, myArticles, statusFilter, categoryId]);

  const queueByScope = useMemo(() => groupBy(queueItems, (a) => a.scope_level), [queueItems]);
  const queueByReporter = useMemo(() => {
    return [...groupBy(queueItems, (a) => a.author.id).values()]
      .map((list) => ({ author: list[0].author, count: list.length }))
      .sort((a, b) => b.count - a.count);
  }, [queueItems]);
  const myByStatus = useMemo(() => groupBy(myArticles, (a) => a.status), [myArticles]);

  const openEdit = useCallback(
    (item: NewsListItem) =>
      router.push({ pathname: '/newsroom/[slug]/edit', params: { slug: item.slug, edition: item.edition } }),
    [router],
  );

  const openReview = useCallback(
    (item: NewsListItem) =>
      router.push({ pathname: '/newsroom/review/[slug]', params: { slug: item.slug, edition: item.edition } }),
    [router],
  );

  const quickSubmitDraft = useCallback(
    (item: NewsListItem) => {
      setActionError(null);
      setSubmittingSlug(item.slug);
      submitDraft.mutate(
        { slug: item.slug, articleEdition: item.edition },
        {
          onError: (err) => setActionError(apiErrorMessage(err, edition)),
          onSettled: () => setSubmittingSlug(null),
        },
      );
    },
    [submitDraft, edition],
  );

  if (!caps.canWrite) {
    return (
      <>
        <Stack.Screen options={{ title: t('tabNewsroom') }} />
        <NewsroomOnly>
          <View />
        </NewsroomOnly>
      </>
    );
  }

  const user = me.data;
  const displayName = user ? pick(user.full_name, user.full_name_np, edition) || user.email : '';
  const photo = user ? (user.avatar ?? user.reporter_profile?.photo ?? null) : null;
  const levelLabel =
    level === 'international'
      ? t('internationalReporter')
      : level === 'national'
        ? t('nationalReporter')
        : level === 'district'
          ? t('districtReporter')
          : t('wardReporter');

  const headerTitle = caps.isSuperadmin
    ? t('superadminDashboard')
    : t('reporterDashboard', { level: levelLabel });

  const coverageText = (() => {
    if (caps.isSuperadmin) return undefined;
    if (level === 'international') return t('scopeInternational');
    if (level === 'national') return t('scopeNational');
    const w = resolvedWard.data;
    if (!w) return undefined;
    if (level === 'district') return pick(w.district.name, w.district.name_np, edition);
    return `${pick(w.municipality.name, w.municipality.name_np, edition)} · ${t('wardN', { n: localDigits(w.wardNumber, edition) })}`;
  })();

  const refresh = () => {
    void mine.refetch();
    void breaking.refetch();
    if (caps.canReview) void queue.refetch();
  };
  const isRefreshing = mine.isRefetching || queue.isRefetching;

  const topCategories = categories.data ?? [];
  const categoryOptions = [
    { value: 'all', label: t('statusAll') },
    ...topCategories.map((c) => ({ value: String(c.id), label: pick(c.name, c.name_np, edition) })),
  ];

  const dashboardTop = (
    <View style={styles.top}>
      <DashboardHeader
        title={headerTitle}
        name={displayName}
        photo={photo}
        badge={caps.isSuperadmin ? t('roleSuperadmin') : undefined}
        badgeNode={!caps.isSuperadmin && level ? <LevelBadge level={level} /> : undefined}
        subtitle={coverageText}
      />

      <View style={styles.navArea}>
        {caps.canReview ? (
          <Segmented<Tab>
            value={activeTab}
            onChange={(next) => {
              setTab(next);
              setDetailsOnly(false);
            }}
            options={[
              { value: 'district', label: t('districtDashboard') },
              { value: 'mine', label: t('myArticles') },
            ]}
          />
        ) : null}

        {caps.isSuperadmin ? (
          <Button
            title={`← ${t('superadminDashboard')}`}
            variant="secondary"
            icon="shield-checkmark-outline"
            onPress={() => router.push('/admin')}
          />
        ) : null}

        <View style={styles.actions}>
          <Button title={`+ ${t('newArticle')}`} onPress={() => router.push('/newsroom/new')} style={styles.flex} />
          <Button
            title={`+ ${t('breakingHeadline')}`}
            variant="secondary"
            onPress={() => router.push('/newsroom/breaking')}
            style={styles.flex}
          />
        </View>
      </View>

      {activeTab === 'mine' && caps.canReview && queueItems.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setTab('district')}
          style={[
            styles.amberBanner,
            {
              backgroundColor: dark ? 'rgba(120,53,15,0.35)' : '#FFFBEB',
              borderColor: dark ? '#78350F' : '#FCD34D',
            },
          ]}>
          <AppText variant="label" style={{ color: dark ? '#FDE68A' : '#78350F', flex: 1 }}>
            {t('submissionsWaiting', { n: localDigits(queueItems.length, edition) })}
          </AppText>
          <AppText variant="caption" style={{ color: dark ? '#FCD34D' : '#B45309', fontWeight: '700' }}>
            {t('reviewAndPublish')} →
          </AppText>
        </Pressable>
      ) : null}

      {activeTab === 'district' ? (
        <View style={styles.sectionPad}>
          <View style={styles.statsGrid}>
            <StatCard
              label={t('statusPending')}
              value={localDigits(queueItems.length, edition)}
              hint={t('waitingDecisionHint')}
              accent="amber"
            />
            <StatCard
              label={t('reportersWaiting')}
              value={localDigits(queueByReporter.length, edition)}
              hint={t('reportersWaitingHint')}
              accent="brand"
            />
            <StatCard
              label={t('yourPublished')}
              value={localDigits(publishedArticles.length, edition)}
              hint={t('ofArticlesWritten', { n: localDigits(myArticles.length, edition) })}
              accent="emerald"
              onPress={() => setTab('mine')}
            />
            <StatCard
              label={t('yourViews')}
              value={localDigits(myViews, edition)}
              hint={t('acrossPublishedHint')}
              accent="neutral"
            />
          </View>

          <View style={[styles.panel, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
            <AppText variant="caption" tone="muted" style={styles.panelTitle}>
              {t('queueByScope')}
            </AppText>
            {SCOPE_ORDER.map((scope) => (
              <BreakdownBar
                key={scope}
                label={t(SCOPE_LABEL[scope])}
                value={queueByScope.get(scope)?.length ?? 0}
                displayValue={localDigits(queueByScope.get(scope)?.length ?? 0, edition)}
                total={queueItems.length}
                color={SCOPE_COLOR[scope]}
              />
            ))}
          </View>

          <View style={[styles.panel, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
            <AppText variant="caption" tone="muted" style={styles.panelTitle}>
              {t('queueByReporter')}
            </AppText>
            {queueByReporter.length === 0 ? (
              <AppText variant="caption" tone="muted">
                {t('noSubmissionsWaiting')}
              </AppText>
            ) : (
              queueByReporter.slice(0, 5).map(({ author, count }) => (
                <BreakdownBar
                  key={author.id}
                  label={authorName(author, edition)}
                  value={count}
                  displayValue={localDigits(count, edition)}
                  total={queueItems.length}
                  color={colors.primary}
                />
              ))
            )}
          </View>

          <View style={[styles.panel, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
            <View style={styles.panelHeader}>
              <AppText variant="caption" tone="muted" style={styles.panelTitle}>
                {t('yourArticles')}
              </AppText>
              <Pressable onPress={() => setTab('mine')}>
                <AppText variant="caption" tone="primary" style={{ fontWeight: '600' }}>
                  {t('viewAll')} →
                </AppText>
              </Pressable>
            </View>
            {STATUS_ORDER.map((status) => (
              <BreakdownBar
                key={status}
                label={t(STATUS_LABEL[status])}
                value={myByStatus.get(status)?.length ?? 0}
                displayValue={localDigits(myByStatus.get(status)?.length ?? 0, edition)}
                total={myArticles.length}
                color={STATUS_COLOR[status]}
              />
            ))}
          </View>

          <AppText variant="subheading" style={styles.queueHeading}>
            {t('reviewQueueCount', { n: localDigits(queueItems.length, edition) })}
          </AppText>
        </View>
      ) : (
        <View style={styles.mineHeader}>
          <View style={[styles.statsGrid, styles.padH]}>
            <StatCard
              label={t('totalArticles')}
              value={localDigits(myArticles.length, edition)}
              accent="brand"
              onPress={() => {
                setDetailsOnly(false);
                setStatusFilter('all');
              }}
              active={!detailsOnly && statusFilter === 'all'}
            />
            <StatCard
              label={t('statusDraft')}
              value={localDigits(draftCount, edition)}
              accent="neutral"
              onPress={() => {
                setDetailsOnly(false);
                setStatusFilter('draft');
              }}
              active={!detailsOnly && statusFilter === 'draft'}
            />
            <StatCard
              label={t('statusPending')}
              value={localDigits(pendingCount, edition)}
              accent="amber"
              onPress={() => {
                setDetailsOnly(false);
                setStatusFilter('pending_review');
              }}
              active={!detailsOnly && statusFilter === 'pending_review'}
            />
            <StatCard
              label={t('statusPublished')}
              value={localDigits(publishedArticles.length, edition)}
              accent="emerald"
              onPress={() => {
                setDetailsOnly(false);
                setStatusFilter('published');
              }}
              active={!detailsOnly && statusFilter === 'published'}
            />
            <StatCard
              label={t('breakingDetailsLeft')}
              value={localDigits(detailsLeft.length, edition)}
              hint={
                hiddenCount > 0
                  ? t('breakingHiddenHint', { n: localDigits(hiddenCount, edition) })
                  : detailsLeft.length > 0
                    ? t('breakingOnBarHint')
                    : t('nothingWaiting')
              }
              accent={detailsLeft.length > 0 ? 'red' : 'neutral'}
              onPress={() => setDetailsOnly((prev) => !prev)}
              active={detailsOnly}
              fullWidth
            />
          </View>

          <AppText variant="subheading" style={[styles.padH, { marginTop: spacing.xs }]}>
            {t('yourArticles')}
          </AppText>

          <Chips
            options={STATUS_FILTERS.map((f) => ({ value: f, label: f === 'all' ? t('statusAll') : t(STATUS_LABEL[f]) }))}
            value={detailsOnly ? 'all' : statusFilter}
            onChange={(val) => {
              setDetailsOnly(false);
              setStatusFilter(val);
            }}
          />

          {topCategories.length > 0 ? (
            <Chips
              options={categoryOptions}
              value={categoryId == null ? 'all' : String(categoryId)}
              onChange={(val) => {
                setDetailsOnly(false);
                setCategoryId(val === 'all' ? null : Number(val));
              }}
            />
          ) : null}

          {actionError ? (
            <AppText tone="primary" style={styles.padH}>
              {actionError}
            </AppText>
          ) : null}
        </View>
      )}
    </View>
  );

  if (activeTab === 'district') {
    return (
      <>
        <Stack.Screen options={{ title: t('tabNewsroom') }} />
        <FlatList
          data={queueItems}
          keyExtractor={(a) => `${a.edition}-${a.id}`}
          ListHeaderComponent={dashboardTop}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
          renderItem={({ item }) => (
            <ArticleRow
              item={item}
              edition={edition}
              onPress={openReview}
              showAuthor
              showScope
              showEdition={caps.isSuperadmin}
            />
          )}
          ListEmptyComponent={
            queue.isPending ? (
              <LoadingState />
            ) : queue.isError ? (
              <ErrorState message={apiErrorMessage(queue.error, edition)} onRetry={() => void queue.refetch()} />
            ) : (
              <EmptyState icon="checkmark-done-outline" message={t('reviewQueueEmpty')} />
            )
          }
          ListFooterComponent={<SiteFooter />}
        />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: t('tabNewsroom') }} />
      <FlatList
        data={visibleArticles}
        keyExtractor={(a) => `${a.edition}-${a.id}`}
        ListHeaderComponent={dashboardTop}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
        renderItem={({ item }) => {
          const itemNeedsDetails = needsDetails(item) && item.details_status !== 'pending_review';
          const hint = itemNeedsDetails ? (isOffBar(item) ? 'off_bar' : 'on_bar') : null;
          return (
            <ArticleRow
              item={item}
              edition={edition}
              onPress={openEdit}
              showScope
              showEdition={caps.isSuperadmin}
              breakingHint={hint}
              actions={
                itemNeedsDetails || item.status === 'draft' ? (
                  <>
                    {itemNeedsDetails ? (
                      <Button
                        title={item.details_status === 'rejected' ? t('rewriteDetails') : t('writeDetails')}
                        onPress={() => openEdit(item)}
                        style={styles.smallBtn}
                      />
                    ) : null}
                    {item.status === 'draft' ? (
                      <Button
                        title={t('submitForReview')}
                        variant="secondary"
                        loading={submittingSlug === item.slug}
                        onPress={() => quickSubmitDraft(item)}
                        style={styles.smallBtn}
                      />
                    ) : null}
                  </>
                ) : null
              }
            />
          );
        }}
        ListEmptyComponent={
          mine.isPending ? (
            <LoadingState />
          ) : mine.isError ? (
            <ErrorState message={apiErrorMessage(mine.error, edition)} onRetry={() => void mine.refetch()} />
          ) : detailsOnly ? (
            <EmptyState icon="checkmark-circle-outline" message={t('noBreakingDetailsLeft')} />
          ) : (
            <EmptyState icon="document-text-outline" message={t('myArticlesEmpty')} />
          )
        }
        ListFooterComponent={<SiteFooter />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  top: { gap: spacing.md, paddingBottom: spacing.sm },
  navArea: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  amberBanner: {
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionPad: { paddingHorizontal: spacing.lg, gap: spacing.md },
  mineHeader: { gap: spacing.sm },
  padH: { paddingHorizontal: spacing.lg },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  panel: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  panelTitle: { fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase' },
  queueHeading: { marginTop: spacing.xs },
  smallBtn: { minHeight: 38, paddingHorizontal: spacing.md },
});
