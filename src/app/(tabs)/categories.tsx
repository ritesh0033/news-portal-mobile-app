import { useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AdSlot } from '@/components/ads/AdSlot';
import { BannerCarousel } from '@/components/news/BannerCarousel';
import { BlogSection } from '@/components/news/BlogSection';
import { CategoryRow } from '@/components/news/CategoryRow';
import { EditorialSection } from '@/components/news/EditorialSection';
import { NewsAutoSlider } from '@/components/news/NewsAutoSlider';
import { OpinionSection } from '@/components/news/OpinionSection';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { FeedSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useBanner, useCategories, useTrendingFeed } from '@/features/news/hooks';
import {
  DEDICATED_SECTION_SLUGS,
  WIDE_CATEGORY_SLUGS,
  rankByViews,
  sortCategoriesByPriority,
} from '@/features/news/ranking';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

/**
 * News tab: displays banner news, trending slider, and every news category section
 * (`EditorialSection`, `BannerCarousel`, `NewsAutoSlider`, `CategoryRow`, `BlogSection`, `OpinionSection`).
 */
export default function CategoriesScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const banner = useBanner();
  const trendingFeed = useTrendingFeed();
  const categories = useCategories();
  const [refreshing, setRefreshing] = useState(false);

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

  if (isInitialLoading) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  }

  if (isInitialError) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(categories.error ?? trendingFeed.error, edition)} onRetry={refresh} />
      </View>
    );
  }

  const allCategories = categories.data ?? [];
  const trending = rankByViews(trendingFeed.data ?? []).slice(0, 10);
  const sectionCategories = sortCategoriesByPriority(
    allCategories.filter((c) => !DEDICATED_SECTION_SLUGS.includes(c.slug)),
  );
  const wideCategories = sectionCategories.filter((c) => WIDE_CATEGORY_SLUGS.includes(c.slug));
  const mainCategories = sectionCategories.filter((c) => !WIDE_CATEGORY_SLUGS.includes(c.slug));
  const blogCategory = allCategories.find((c) => c.slug === 'blog');

  return (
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBand: { paddingTop: spacing.sm },
  scrollContent: { paddingBottom: spacing.xxl + spacing.lg },
});
