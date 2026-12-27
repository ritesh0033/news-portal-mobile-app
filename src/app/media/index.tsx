import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { MediaCard } from '@/components/media/MediaCard';
import { AppText } from '@/components/ui/AppText';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useMediaList } from '@/features/media/hooks';
import type { MediaListItem, MediaType } from '@/features/media/types';
import { useT, type StringKey } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

type FilterType = 'all' | MediaType;
const VALID_FILTERS: FilterType[] = ['all', 'podcast', 'radio', 'tv', 'video'];

interface SectionBlockProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  items: MediaListItem[];
  emptyMessage: string;
  onSeeAll: () => void;
}

function PodcastSectionBlock({ title, icon, items, emptyMessage, onSeeAll }: SectionBlockProps) {
  const t = useT();
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name={icon} size={18} color={colors.brand} />
          <AppText variant="subheading" style={styles.sectionTitle}>
            {title}
          </AppText>
        </View>
        {items.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={onSeeAll} hitSlop={8} style={styles.seeAllBtn}>
            <AppText variant="caption" tone="primary" style={styles.seeAllText}>
              {t('seeAll')}
            </AppText>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>

      {items.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hScroll}>
          {items.map((item) => (
            <MediaCard key={item.id} item={item} width={224} />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.brandSoft }]}>
            <Ionicons name={icon} size={18} color={colors.brand} />
          </View>
          <AppText variant="caption" tone="muted" style={styles.emptyText}>
            {emptyMessage}
          </AppText>
        </View>
      )}
    </View>
  );
}

const SECTION_META: {
  type: MediaType;
  icon: keyof typeof Ionicons.glyphMap;
  titleKey: StringKey;
  emptyKey: StringKey;
  hideWhenEmpty?: boolean;
}[] = [
  { type: 'video', icon: 'videocam-outline', titleKey: 'videoPodcast', emptyKey: 'noVideoPodcasts' },
  { type: 'podcast', icon: 'headset-outline', titleKey: 'audioPodcast', emptyKey: 'noAudioPodcasts' },
  { type: 'tv', icon: 'tv-outline', titleKey: 'mediaTv', emptyKey: 'noMediaYet', hideWhenEmpty: true },
];

export default function MediaIndexScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const initialFilter: FilterType =
    type && VALID_FILTERS.includes(type as FilterType) ? (type as FilterType) : 'all';
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const [filter, setFilter] = useState<FilterType>(initialFilter);

  const allQuery = useMediaList(undefined);
  const filteredQuery = useMediaList(filter === 'all' ? undefined : filter);
  const videoQuery = useMediaList('video');
  const audioQuery = useMediaList('podcast');

  const isAll = filter === 'all';
  const activeQuery = isAll ? allQuery : filteredQuery;

  const getSectionItems = (mediaType: MediaType): MediaListItem[] => {
    const dedicated =
      mediaType === 'video'
        ? videoQuery.data?.results
        : mediaType === 'podcast'
          ? audioQuery.data?.results
          : undefined;
    if (dedicated) return dedicated;
    return (allQuery.data?.results ?? []).filter((item) => item.type === mediaType);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('media') }} />
      <View style={styles.tabs}>
        <Segmented<FilterType>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('statusAll') },
            { value: 'video', label: t('mediaVideo') },
            { value: 'podcast', label: t('mediaPodcast') },
            { value: 'radio', label: t('mediaRadio') },
            { value: 'tv', label: t('mediaTv') },
          ]}
        />
      </View>

      {activeQuery.isPending ? (
        <LoadingState />
      ) : activeQuery.isError ? (
        <ErrorState message={apiErrorMessage(activeQuery.error, edition)} onRetry={() => activeQuery.refetch()} />
      ) : isAll ? (
        <ScrollView contentContainerStyle={styles.sectionsScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.sectionsInner}>
          {SECTION_META.map((sec) => {
            const secItems = getSectionItems(sec.type);
            if (sec.hideWhenEmpty && secItems.length === 0) return null;
            return (
              <PodcastSectionBlock
                key={sec.type}
                title={t(sec.titleKey)}
                icon={sec.icon}
                items={secItems}
                emptyMessage={t(sec.emptyKey)}
                onSeeAll={() => setFilter(sec.type)}
              />
            );
          })}
          </View>
          <SiteFooter />
        </ScrollView>
      ) : (
        <FlatList
          data={filteredQuery.data?.results ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon={filter === 'video' ? 'videocam-outline' : filter === 'radio' ? 'radio-outline' : 'mic-outline'}
              message={
                filter === 'video'
                  ? t('noVideoPodcasts')
                  : filter === 'podcast'
                    ? t('noAudioPodcasts')
                    : t('noMediaYet')
              }
            />
          }
          ListFooterComponent={<SiteFooter />}
          renderItem={({ item }) => (
            <View style={styles.filteredItem}>
              <MediaCard item={item} />
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { padding: spacing.lg, paddingBottom: spacing.sm },
  sectionsScroll: {
    flexGrow: 1,
  },
  sectionsInner: {
    paddingVertical: spacing.sm,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontWeight: '600',
  },
  hScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  emptyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    flex: 1,
  },
  filteredItem: {
    paddingHorizontal: spacing.lg,
  },
  list: { paddingTop: spacing.lg, gap: spacing.lg, flexGrow: 1 },
});
