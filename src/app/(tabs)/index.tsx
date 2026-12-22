import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { AppNoticeBanner } from '@/components/app/AppNoticeBanner';
import { HomeCalendarBar } from '@/components/calendar/HomeCalendarBar';
import { HomeHeader } from '@/components/layout/HomeHeader';
import { MediaSlider } from '@/components/media/MediaSlider';
import { PhotoOfTheDayCard } from '@/components/media/PhotoOfTheDayCard';
import { BreakingBar } from '@/components/news/BreakingBar';
import { HomeBannerNewsStrip } from '@/components/news/HomeBannerNewsStrip';
import { HomeTrendingList } from '@/components/news/HomeTrendingList';
import { ServicesSection } from '@/components/services/ServicesSection';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { useMediaList, usePhotoOfTheDay } from '@/features/media/hooks';
import { useBanner, useBreaking, useTrendingFeed } from '@/features/news/hooks';
import { rankByViews } from '@/features/news/ranking';
import type { NewsListItem } from '@/features/news/types';
import { spacing, useTheme } from '@/theme';

export default function HomeScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const breaking = useBreaking();
  const banner = useBanner();
  const feed = useTrendingFeed();
  const media = useMediaList();
  const photoOfTheDay = usePhotoOfTheDay();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([
      breaking.refetch(),
      banner.refetch(),
      feed.refetch(),
      media.refetch(),
      photoOfTheDay.refetch(),
      queryClient.invalidateQueries({ queryKey: ['calendar', 'day'] }),
      queryClient.invalidateQueries({ queryKey: ['calendar', 'range'] }),
    ]);
    setRefreshing(false);
  };

  const seen = new Set<number>();
  const topNews: NewsListItem[] = [];
  for (const item of [...(banner.data ?? []), ...(feed.data ?? [])]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    topNews.push(item);
    if (topNews.length === 5) break;
  }

  const publishedMs = (value: string | null) => (value ? new Date(value).getTime() : 0);
  const latest = [...(feed.data ?? [])]
    .sort((a, b) => publishedMs(b.published_at) - publishedMs(a.published_at))
    .slice(0, 10);
  const trending = rankByViews(feed.data ?? []).slice(0, 5);
  const photo = photoOfTheDay.data ?? null;
  const latestMedia = media.data?.results ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <HomeHeader />
      <OfflineBanner />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }>
        <AppNoticeBanner />

        <View style={styles.topBand}>
          <BreakingBar items={breaking.data ?? []} />
          <HomeCalendarBar />
          <HomeBannerNewsStrip items={topNews} />
        </View>

        <ServicesSection />

        <HomeTrendingList latestItems={latest} trendingItems={trending} />

        <MediaSlider items={latestMedia} />

        {photo ? <PhotoOfTheDayCard photo={photo} variant="section" /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBand: { paddingTop: spacing.xs },
  scrollContent: { paddingBottom: spacing.xxl + spacing.lg },
});
