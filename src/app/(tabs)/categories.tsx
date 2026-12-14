import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { BlogSection } from '@/components/news/BlogSection';
import { CategoryRow } from '@/components/news/CategoryRow';
import { EditorialSection } from '@/components/news/EditorialSection';
import { OpinionSection } from '@/components/news/OpinionSection';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { FeedSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useCategories } from '@/features/news/hooks';
import { DEDICATED_SECTION_SLUGS, WIDE_CATEGORY_SLUGS, sortCategoriesByPriority } from '@/features/news/ranking';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

/**
 * News tab: displays every category using the same homepage section layout
 * (`CategoryRow`, `EditorialSection`, `BlogSection`, `OpinionSection`).
 */
export default function CategoriesScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([
      categories.refetch(),
      queryClient.invalidateQueries({ queryKey: [edition, 'news', 'categoryRow'] }),
    ]);
    setRefreshing(false);
  };

  if (categories.isPending) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <FeedSkeleton />
      </View>
    );
  }

  if (categories.isError && !categories.data) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <ErrorState message={apiErrorMessage(categories.error, edition)} onRetry={refresh} />
      </View>
    );
  }

  const allCategories = categories.data ?? [];
  if (allCategories.length === 0) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <OfflineBanner />
        <EmptyState message={t('feedEmpty')} />
      </View>
    );
  }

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
        <View style={styles.sections}>
          {mainCategories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}

          <EditorialSection variant="sidebar" />
          {blogCategory ? <BlogSection category={blogCategory} /> : null}
          <OpinionSection />

          {wideCategories.map((category) => (
            <CategoryRow key={category.id} category={category} columns={4} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxl + spacing.lg },
  sections: { marginTop: -spacing.md },
});
