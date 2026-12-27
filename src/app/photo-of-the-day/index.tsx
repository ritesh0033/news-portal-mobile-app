import { Stack } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PhotoOfTheDayCard } from '@/components/media/PhotoOfTheDayCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { usePhotoArchive } from '@/features/media/hooks';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

export default function PhotoArchiveScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const archive = usePhotoArchive();
  const photos = archive.data?.pages.flatMap((p) => p.results) ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('photoOfTheDay') }} />
      {archive.isPending ? (
        <LoadingState />
      ) : archive.isError && photos.length === 0 ? (
        <ErrorState message={apiErrorMessage(archive.error, edition)} onRetry={() => archive.refetch()} />
      ) : (
        <FlatList
          data={photos}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState icon="image-outline" message={t('noPhotosYet')} />}
          ListFooterComponent={<SiteFooter />}
          onEndReached={() => {
            if (archive.hasNextPage && !archive.isFetchingNextPage) archive.fetchNextPage();
          }}
          renderItem={({ item }) => <PhotoOfTheDayCard photo={item} variant="full" />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { gap: spacing.lg, flexGrow: 1 },
});
