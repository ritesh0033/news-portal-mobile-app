import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useMediaList } from '@/features/media/hooks';
import type { MediaListItem, MediaType } from '@/features/media/types';
import { useT } from '@/i18n';
import { radius, spacing, useTheme } from '@/theme';
import { MediaCard } from './MediaCard';

const CARD_WIDTH = 224;
const CARD_GAP = 24;

type PodcastTab = 'video' | 'audio' | 'radio';

const TAB_CONFIG: {
  key: PodcastTab;
  mediaType: MediaType;
  icon: keyof typeof Ionicons.glyphMap;
  labelKey: 'videoPodcast' | 'audioPodcast' | 'radioPodcast';
  emptyKey: 'noVideoPodcasts' | 'noAudioPodcasts' | 'noRadioPodcasts';
}[] = [
  { key: 'video', mediaType: 'video', icon: 'videocam-outline', labelKey: 'videoPodcast', emptyKey: 'noVideoPodcasts' },
  { key: 'audio', mediaType: 'podcast', icon: 'headset-outline', labelKey: 'audioPodcast', emptyKey: 'noAudioPodcasts' },
  { key: 'radio', mediaType: 'radio', icon: 'radio-outline', labelKey: 'radioPodcast', emptyKey: 'noRadioPodcasts' },
];

/**
 * "Podcasts & Videos" section with Video Podcast, Audio Podcast, and Radio Podcast tabs
 * plus a horizontal auto-advancing carousel.
 */
export function MediaSlider({ items }: { items: MediaListItem[] }) {
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const [podcastTab, setPodcastTab] = useState<PodcastTab>('video');

  const videoQuery = useMediaList('video');
  const audioQuery = useMediaList('podcast');
  const radioQuery = useMediaList('radio');

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);

  const activeConfig = TAB_CONFIG.find((c) => c.key === podcastTab) ?? TAB_CONFIG[0];
  const activeQuery =
    podcastTab === 'video' ? videoQuery : podcastTab === 'audio' ? audioQuery : radioQuery;
  const fallbackItems = items.filter((item) => item.type === activeConfig.mediaType);
  const activeItems = activeQuery.data?.results ?? fallbackItems;

  useEffect(() => {
    indexRef.current = 0;
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [podcastTab]);

  useEffect(() => {
    if (activeItems.length <= 1) return;
    const id = setInterval(() => {
      if (pausedRef.current) return;
      indexRef.current = (indexRef.current + 1) % activeItems.length;
      scrollRef.current?.scrollTo({
        x: indexRef.current * (CARD_WIDTH + CARD_GAP),
        animated: true,
      });
    }, 3800);
    return () => clearInterval(id);
  }, [activeItems.length, podcastTab]);

  return (
    <View style={styles.section}>
      <View style={styles.headerWrap}>
        <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
          <AppText style={styles.heading}>🎙️ {t('podcastsAndVideos').toUpperCase()}</AppText>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/media', params: { type: activeConfig.mediaType } })}>
            <AppText style={[styles.seeAll, { color: colors.brand }]}>{t('seeAll')}</AppText>
          </Pressable>
        </View>
      </View>

      {/* Video / Audio / Radio Podcast Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}>
        {TAB_CONFIG.map((tab) => {
          const active = tab.key === podcastTab;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setPodcastTab(tab.key)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}>
              <Ionicons
                name={tab.icon}
                size={15}
                color={active ? '#FFFFFF' : colors.textMuted}
              />
              <AppText
                style={[
                  styles.tabText,
                  { color: active ? '#FFFFFF' : colors.text },
                ]}
                numberOfLines={1}>
                {t(tab.labelKey)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {activeQuery.isPending && activeItems.length === 0 ? (
        <View style={styles.stateWrap}>
          <View
            style={[
              styles.stateCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <ActivityIndicator size="small" color={colors.brand} />
          </View>
        </View>
      ) : activeItems.length > 0 ? (
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + CARD_GAP}
          decelerationRate="fast"
          onScrollBeginDrag={() => {
            pausedRef.current = true;
          }}
          onScrollEndDrag={() => {
            setTimeout(() => {
              pausedRef.current = false;
            }, 4000);
          }}
          contentContainerStyle={styles.track}>
          {activeItems.map((item) => (
            <MediaCard key={item.id} item={item} width={CARD_WIDTH} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.stateWrap}>
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.brandSoft }]}>
              <Ionicons name={activeConfig.icon} size={20} color={colors.brand} />
            </View>
            <AppText variant="caption" tone="muted" style={styles.emptyText}>
              {t(activeConfig.emptyKey)}
            </AppText>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 40,
  },
  headerWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderBottomWidth: 2,
    paddingBottom: spacing.sm,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 26,
    flexShrink: 1,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  tabRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  tabText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  stateWrap: {
    paddingHorizontal: spacing.lg,
  },
  stateCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  emptyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    flex: 1,
  },
  track: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: CARD_GAP,
  },
});
