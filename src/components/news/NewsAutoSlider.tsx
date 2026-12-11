import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import { pick, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';
import { CoverPlaceholder } from './CoverPlaceholder';

const CARD_WIDTH = 256;
const CARD_GAP = 20;

/**
 * "Trending Now" horizontal strip matching `frontend/src/components/news/NewsAutoSlider.tsx`.
 * Gently auto-scrolls horizontally when idle and pauses while the reader is dragging/scrolling.
 */
export function NewsAutoSlider({ items }: { items: NewsListItem[] }) {
  const edition = useEdition();
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);

  useEffect(() => {
    if (items.length <= 1) return;
    const totalWidth = items.length * (CARD_WIDTH + CARD_GAP);
    const id = setInterval(() => {
      if (pausedRef.current) return;
      offsetRef.current += 1.2;
      if (offsetRef.current >= totalWidth - CARD_WIDTH) {
        offsetRef.current = 0;
        scrollRef.current?.scrollTo({ x: 0, animated: false });
      } else {
        scrollRef.current?.scrollTo({ x: offsetRef.current, animated: false });
      }
    }, 32);
    return () => clearInterval(id);
  }, [items.length]);

  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerWrap}>
        <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
          <AppText style={styles.heading}>🔥 {t('trendingNow').toUpperCase()}</AppText>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          offsetRef.current = e.nativeEvent.contentOffset.x;
        }}
        onScrollBeginDrag={() => {
          pausedRef.current = true;
        }}
        onMomentumScrollEnd={() => {
          pausedRef.current = false;
        }}
        onScrollEndDrag={() => {
          setTimeout(() => {
            pausedRef.current = false;
          }, 2500);
        }}
        contentContainerStyle={styles.track}>
        {items.map((article) => {
          const title = pick(article.title, article.title_np, edition);
          const subheading = pick(article.subheading, article.subheading_np, edition).trim();
          return (
            <Pressable
              key={article.id}
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
              style={({ pressed }) => [styles.card, { opacity: pressed ? 0.85 : 1 }]}>
              <View style={[styles.thumbBox, { backgroundColor: colors.surface }]}>
                {article.cover_image ? (
                  <Image
                    source={article.cover_image}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    transition={150}
                    recyclingKey={String(article.id)}
                  />
                ) : (
                  <CoverPlaceholder categorySlug={article.category.slug} />
                )}
              </View>
              <AppText style={styles.title} numberOfLines={2}>
                {title}
              </AppText>
              {subheading ? (
                <AppText style={[styles.subheading, { color: colors.textMuted }]} numberOfLines={2}>
                  {subheading}
                </AppText>
              ) : null}
              <AppText style={[styles.time, { color: colors.textMuted }]}>
                {relativeTime(article.published_at, edition)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 36 },
  headerWrap: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  headerBar: { borderBottomWidth: 2, paddingBottom: 6 },
  heading: { fontSize: 20, fontWeight: '800', letterSpacing: 0.4, lineHeight: 26 },
  track: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: CARD_GAP },
  card: { width: CARD_WIDTH },
  thumbBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  title: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  subheading: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 19,
  },
  time: {
    marginTop: spacing.sm,
    fontSize: 12,
    lineHeight: 16,
  },
});
