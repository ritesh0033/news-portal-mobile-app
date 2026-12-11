import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { MediaCard } from '@/components/media/MediaCard';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useMediaList } from '@/features/media/hooks';
import type { MediaType } from '@/features/media/types';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

type FilterType = 'all' | MediaType;

export default function MediaIndexScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const [filter, setFilter] = useState<FilterType>('all');
  const query = useMediaList(filter === 'all' ? undefined : filter);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('media') }} />
      <View style={styles.tabs}>
        <Segmented<FilterType>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('statusAll') },
            { value: 'podcast', label: t('mediaPodcast') },
            { value: 'radio', label: t('mediaRadio') },
            { value: 'tv', label: t('mediaTv') },
            { value: 'video', label: t('mediaVideo') },
          ]}
        />
      </View>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message={apiErrorMessage(query.error, edition)} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={query.data.results}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState icon="mic-outline" message={t('noMediaYet')} />}
          renderItem={({ item }) => <MediaCard item={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { padding: spacing.lg, paddingBottom: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.lg, flexGrow: 1 },
});
