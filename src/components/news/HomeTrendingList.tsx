import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import { pick, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';
import { CoverPlaceholder } from './CoverPlaceholder';

const MAX_LATEST = 10;
const MAX_TRENDING = 5;

type TabKey = 'latest' | 'trending';

interface Props {
  latestItems: NewsListItem[];
  trendingItems: NewsListItem[];
}

/**
 * Compact homepage Latest / Trending section displayed below ServicesSection:
 * - Left tab ("Latest"): newest 10 published stories vertically.
 * - Right tab ("Trending"): top 5 trending stories ranked by views with rank badges.
 */
export function HomeTrendingList({ latestItems, trendingItems }: Props) {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const [activeTab, setActiveTab] = useState<TabKey>('latest');

  const latest = latestItems.slice(0, MAX_LATEST);
  const trending = trendingItems.slice(0, MAX_TRENDING);
  if (latest.length === 0 && trending.length === 0) return null;

  const list = activeTab === 'latest' ? latest : trending;

  return (
    <View style={styles.section}>
      {/* Two-button tab bar: Latest (left) | Trending (right) */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'latest' }}
          onPress={() => setActiveTab('latest')}
          style={[
            styles.tabBtn,
            activeTab === 'latest' ? { backgroundColor: colors.brand } : null,
          ]}>
          <Ionicons
            name={activeTab === 'latest' ? 'flash' : 'flash-outline'}
            size={15}
            color={activeTab === 'latest' ? '#FFFFFF' : colors.textMuted}
          />
          <AppText
            style={[
              styles.tabText,
              { color: activeTab === 'latest' ? '#FFFFFF' : colors.text },
            ]}
            numberOfLines={1}>
            {t('latestNews')}
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'trending' }}
          onPress={() => setActiveTab('trending')}
          style={[
            styles.tabBtn,
            activeTab === 'trending' ? { backgroundColor: colors.brand } : null,
          ]}>
          <Ionicons
            name="trending-up"
            size={15}
            color={activeTab === 'trending' ? '#FFFFFF' : colors.textMuted}
          />
          <AppText
            style={[
              styles.tabText,
              { color: activeTab === 'trending' ? '#FFFFFF' : colors.text },
            ]}
            numberOfLines={1}>
            {t('trendingNow')}
          </AppText>
        </Pressable>
      </View>

      <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {list.map((article, index) => {
          const title = pick(article.title, article.title_np, edition);
          const category = pick(article.category.name, article.category.name_np, edition);
          const isLast = index === list.length - 1;
          return (
            <Pressable
              key={`${activeTab}-${article.id}`}
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
              style={({ pressed }) => [
                styles.row,
                !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}>
              <View style={[styles.thumbBox, { backgroundColor: colors.background }]}>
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

              <View style={styles.body}>
                <AppText style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                  {title}
                </AppText>
                <AppText style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                  {category} · {relativeTime(article.published_at, edition)}
                </AppText>
              </View>

              <Ionicons name="chevron-forward" size={14} color={colors.textFaint} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 4,
    marginBottom: spacing.sm + 2,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 1,
    paddingVertical: spacing.xs + 4,
    borderRadius: radius.sm,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  listCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 2,
  },
  thumbBox: {
    width: 84,
    height: 54,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  meta: {
    fontSize: 11,
    lineHeight: 14,
  },
});
