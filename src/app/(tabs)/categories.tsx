import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from 'expo-router';
import { Fragment, type ReactNode, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AdSlot } from '@/components/ads/AdSlot';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { BannerCarousel } from '@/components/news/BannerCarousel';
import { BlogSection } from '@/components/news/BlogSection';
import { CategoryRow } from '@/components/news/CategoryRow';
import { EditorialSection } from '@/components/news/EditorialSection';
import { FeedList } from '@/components/news/FeedList';
import { NewsAutoSlider } from '@/components/news/NewsAutoSlider';
import { OpinionSection } from '@/components/news/OpinionSection';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { FeedSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useBanner, useCategories, useFeed, useTrendingFeed } from '@/features/news/hooks';
import {
  DEDICATED_SECTION_SLUGS,
  WIDE_CATEGORY_SLUGS,
  rankByViews,
  sortByLatest,
  sortCategoriesByPriority,
} from '@/features/news/ranking';
import { useT } from '@/i18n';
import { useNewsTabStore } from '@/stores/news-tab.store';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

function LatestNewsView() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const query = useFeed({}, undefined, true);
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(() => {
    const all = query.data?.pages.flatMap((p) => p.results) ?? [];
    return sortByLatest(all);
  }, [query.data]);

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  if (query.isPending) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  }
  if (query.isError && items.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(query.error, edition)} onRetry={() => void query.refetch()} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <OfflineBanner />
      <FeedList
        items={items}
        empty={<EmptyState icon="flash-outline" message={t('feedEmpty')} />}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        loadingMore={query.isFetchingNextPage}
        loadMoreFailed={query.isFetchNextPageError}
        refreshing={refreshing}
        onRefresh={() => void onRefresh()}
        hero
        withAds
        showFooter
      />
    </View>
  );
}

function InternationalNewsView() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const query = useFeed({ scope_level: 'international' }, undefined, true);
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(
    () => query.data?.pages.flatMap((p) => p.results) ?? [],
    [query.data],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  if (query.isPending) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  }
  if (query.isError && items.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(query.error, edition)} onRetry={() => void query.refetch()} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <OfflineBanner />
      <FeedList
        items={items}
        empty={<EmptyState icon="globe-outline" message={t('noInternationalNews')} />}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        loadingMore={query.isFetchingNextPage}
        loadMoreFailed={query.isFetchNextPageError}
        refreshing={refreshing}
        onRefresh={() => void onRefresh()}
        hero
        withAds
        showFooter
      />
    </View>
  );
}

function TrendingNewsView() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const query = useTrendingFeed();
  const [refreshing, setRefreshing] = useState(false);

  const items = useMemo(() => rankByViews(query.data ?? []), [query.data]);

  const onRefresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  if (query.isPending) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  }
  if (query.isError && items.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(query.error, edition)} onRetry={() => void query.refetch()} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <OfflineBanner />
      <FeedList
        items={items}
        empty={<EmptyState icon="trending-up-outline" message={t('feedEmpty')} />}
        refreshing={refreshing}
        onRefresh={() => void onRefresh()}
        hero
        withAds
        showFooter
      />
    </View>
  );
}

/**
 * News tab: bottom bar swaps to Home | All | Latest | International | Trending.
 */
export default function CategoriesScreen() {
  const t = useT();
  const edition = useEdition();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const activeSubTab = useNewsTabStore((s) => s.activeSubTab);

  const banner = useBanner();
  const trendingFeed = useTrendingFeed();
  const categories = useCategories();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const title =
      activeSubTab === 'latest'
        ? t('latestNews')
        : activeSubTab === 'international'
          ? t('newsTabInternational')
          : activeSubTab === 'trending'
            ? t('trendingNow')
            : t('tabNews');
    navigation.setOptions({ title });
  }, [activeSubTab, navigation, t]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([
      banner.refetch(),
      trendingFeed.refetch(),
      categories.refetch(),
      queryClient.invalidateQueries({ queryKey: [edition, 'news', 'categoryRow'] }),
      queryClient.invalidateQueries({ queryKey: [edition, 'ads'] }),
    ]);
    setRefreshing(false);
  };

  const isInitialLoading = categories.isPending && banner.isPending && trendingFeed.isPending;
  const hasCoreData =
    (categories.data?.length ?? 0) > 0 ||
    (banner.data?.length ?? 0) > 0 ||
    (trendingFeed.data?.length ?? 0) > 0;
  const isInitialError = categories.isError && trendingFeed.isError && !hasCoreData;

  const allCategories = categories.data ?? [];
  const trending = rankByViews(trendingFeed.data ?? []).slice(0, 10);
  const sectionCategories = sortCategoriesByPriority(
    allCategories.filter((c) => !DEDICATED_SECTION_SLUGS.includes(c.slug)),
  );
  const wideCategories = sectionCategories.filter((c) => WIDE_CATEGORY_SLUGS.includes(c.slug));
  const mainCategories = sectionCategories.filter((c) => !WIDE_CATEGORY_SLUGS.includes(c.slug));
  const blogCategory = allCategories.find((c) => c.slug === 'blog');

  let content: ReactNode;
  if (activeSubTab === 'latest') {
    content = <LatestNewsView />;
  } else if (activeSubTab === 'international') {
    content = <InternationalNewsView />;
  } else if (activeSubTab === 'trending') {
    content = <TrendingNewsView />;
  } else if (isInitialLoading) {
    content = (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  } else if (isInitialError) {
    content = (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(categories.error ?? trendingFeed.error, edition)} onRetry={refresh} />
      </View>
    );
  } else {
    content = (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void refresh();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }>
          <View style={styles.topBand}>
            <EditorialSection variant="banner" />
            <BannerCarousel items={banner.data ?? []} />
          </View>

          <AdSlot slot="home_top" />

          <NewsAutoSlider items={trending} />

          {sectionCategories.length === 0 ? (
            <EmptyState message={t('feedEmpty')} />
          ) : (
            mainCategories.map((category) => (
              <Fragment key={category.id}>
                {category.slug === 'society' ? <AdSlot slot="home_top" index={1} /> : null}
                <CategoryRow category={category} />
              </Fragment>
            ))
          )}

          <AdSlot slot="home_top" index={2} />

          <EditorialSection variant="sidebar" />
          {blogCategory ? <BlogSection category={blogCategory} /> : null}
          <AdSlot slot="home_side" />
          <OpinionSection />

          {wideCategories.map((category) => (
            <CategoryRow key={category.id} category={category} columns={4} />
          ))}

          <SiteFooter />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBand: { paddingTop: spacing.sm },
  scrollContent: { paddingBottom: 0 },
});
