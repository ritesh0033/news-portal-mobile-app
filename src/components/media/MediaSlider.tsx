import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { MediaListItem } from '@/features/media/types';
import { useT } from '@/i18n';
import { spacing, useTheme } from '@/theme';
import { MediaCard } from './MediaCard';

const CARD_WIDTH = 224;
const CARD_GAP = 24;

/**
 * "Podcasts & Videos" horizontal carousel matching `frontend/src/components/media/MediaSlider.tsx`.
 */
export function MediaSlider({ items }: { items: MediaListItem[] }) {
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);

  useEffect(() => {
    if (items.length <= 1) return;
    const id = setInterval(() => {
      if (pausedRef.current) return;
      indexRef.current = (indexRef.current + 1) % items.length;
      scrollRef.current?.scrollTo({
        x: indexRef.current * (CARD_WIDTH + CARD_GAP),
        animated: true,
      });
    }, 3800);
    return () => clearInterval(id);
  }, [items.length]);

  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerWrap}>
        <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
          <AppText style={styles.heading}>🎙️ {t('podcastsAndVideos').toUpperCase()}</AppText>
          <Pressable accessibilityRole="link" onPress={() => router.push('/media/index')}>
            <AppText style={[styles.seeAll, { color: colors.brand }]}>{t('seeAll')}</AppText>
          </Pressable>
        </View>
      </View>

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
        {items.map((item) => (
          <MediaCard key={item.id} item={item} width={CARD_WIDTH} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 40,
  },
  headerWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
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
  track: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: CARD_GAP,
  },
});
