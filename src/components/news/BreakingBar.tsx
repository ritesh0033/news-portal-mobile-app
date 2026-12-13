import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

const CRAWL_SPEED_PX_PER_S = 55;

function PulsingDot() {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 900, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  return (
    <View style={styles.dotBox}>
      <Animated.View
        style={[
          styles.dotPing,
          {
            opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0.1] }),
            transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
          },
        ]}
      />
      <View style={styles.dotCore} />
    </View>
  );
}

/**
 * Web-parity Breaking News Bar (`frontend/src/components/news/BreakingNewsBar.tsx` + `BreakingNewsTicker.tsx`):
 * - Edge-to-edge `border-y` in `brand/30`, white/dark surface
 * - Left red badge with pulsing dot + `BREAKING`
 * - Center continuous right-to-left crawling ticker with headlines & brand dots
 */
export function BreakingBar({ items }: { items: NewsListItem[] }) {
  const edition = useEdition();
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const [groupWidth, setGroupWidth] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (groupWidth <= 0) return;
    translateX.setValue(0);
    const duration = Math.max(3000, Math.round((groupWidth / CRAWL_SPEED_PX_PER_S) * 1000));
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: -groupWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [groupWidth, translateX, items, edition]);

  if (items.length === 0) return null;

  const repeats = groupWidth > 0 && containerWidth > 0 ? Math.max(2, Math.ceil(containerWidth / groupWidth) + 1) : 2;

  const renderGroup = (copy: number) => (
    <View
      key={copy}
      onLayout={copy === 0 ? (e) => setGroupWidth(e.nativeEvent.layout.width) : undefined}
      style={styles.tickerGroup}>
      {items.map((item) => (
        <View key={`${copy}-${item.id}`} style={styles.tickerItem}>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: item.slug } })}
            style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}>
            <AppText style={[styles.headline, { color: colors.brand }]} numberOfLines={1}>
              {pick(item.title, item.title_np, edition)}
            </AppText>
          </Pressable>
          <View style={[styles.sepDot, { backgroundColor: colors.brand }]} />
        </View>
      ))}
    </View>
  );

  return (
    <View style={[styles.wrap, { borderColor: colors.brandBorder, backgroundColor: colors.background }]}>
      <View style={[styles.badge, { backgroundColor: colors.brand }]}>
        <PulsingDot />
        <AppText style={styles.badgeText}>{t('breaking').toUpperCase()}</AppText>
      </View>

      <View
        style={styles.tickerViewport}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
        <ScrollView
          horizontal
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tickerScroll}>
          <Animated.View style={[styles.tickerTrack, { transform: [{ translateX }] }]}>
            {Array.from({ length: repeats }, (_, copy) => renderGroup(copy))}
          </Animated.View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  dotBox: {
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotPing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  dotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    lineHeight: 13,
  },
  tickerViewport: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  tickerScroll: {
    alignItems: 'center',
  },
  tickerTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tickerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headline: {
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  sepDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
