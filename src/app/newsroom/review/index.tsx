import { Stack, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ArticleRow } from '@/components/newsroom/ArticleRow';
import { NewsroomOnly } from '@/components/newsroom/NewsroomOnly';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useCapabilities } from '@/features/accounts/hooks';
import type { NewsListItem } from '@/features/news/types';
import { useReviewQueue } from '@/features/newsroom/hooks';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';

/** District/national reporters see their area's submissions; the superadmin sees everything. */
export default function ReviewQueueScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const caps = useCapabilities();
  const queue = useReviewQueue(caps.canReview);
  const items = queue.data?.pages.flatMap((p) => p.results) ?? [];

  const open = useCallback(
    (item: NewsListItem) => router.push({ pathname: '/newsroom/review/[slug]', params: { slug: item.slug, edition: item.edition } }),
    [router],
  );

  return (
    <NewsroomOnly requireReview>
      <Stack.Screen options={{ title: t('reviewQueue') }} />
      <FlatList
        data={items}
        keyExtractor={(a) => `${a.edition}-${a.id}`}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={queue.isRefetching} onRefresh={() => void queue.refetch()} />}
        renderItem={({ item }) => <ArticleRow item={item} edition={edition} onPress={open} showAuthor showEdition={caps.isSuperadmin} />}
        ListEmptyComponent={
          queue.isPending ? (
            <LoadingState />
          ) : queue.isError ? (
            <ErrorState message={apiErrorMessage(queue.error, edition)} onRetry={() => queue.refetch()} />
          ) : (
            <EmptyState icon="checkmark-done-outline" message={t('reviewQueueEmpty')} />
          )
        }
        ListFooterComponent={<SiteFooter />}
        onEndReached={() => {
          if (queue.hasNextPage && !queue.isFetchingNextPage) queue.fetchNextPage();
        }}
      />
    </NewsroomOnly>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
});
