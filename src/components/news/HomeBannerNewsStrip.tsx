import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import { formatDate, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';
import { CoverPlaceholder } from './CoverPlaceholder';
import { authorName } from './byline';
import { useArticleLocation } from './useArticleLocation';

const CARD_WIDTH = 240;
const MAX_ITEMS = 5;

function HomeBannerStripCard({ article }: { article: NewsListItem }) {
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const title = pick(article.title, article.title_np, edition);
  const writer = authorName(article.author, edition);
  const dateText = formatDate(article.published_at, edition);
  const locationLabel = useArticleLocation(article);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.88 : 1,
        },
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
        <View style={styles.metaSubRow}>
          <View style={styles.metaLine}>
            <Ionicons name="person-outline" size={11} color={colors.textMuted} />
            <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
              {writer}
            </AppText>
          </View>
          {dateText ? (
            <View style={styles.metaLine}>
              <Ionicons name="calendar-outline" size={11} color={colors.textMuted} />
              <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                {dateText}
              </AppText>
            </View>
          ) : null}
        </View>
        {locationLabel ? (
          <View style={styles.metaLine}>
            <Ionicons name="location-outline" size={11} color={colors.textMuted} />
            <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
              {locationLabel}
            </AppText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * Compact homepage "NEWS" section displayed directly below HomeCalendarBar:
 * renders up to 5 news stories in a horizontal scrollable row.
 */
export function HomeBannerNewsStrip({ items }: { items: NewsListItem[] }) {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();

  const stories = items.slice(0, MAX_ITEMS);
  if (stories.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerWrap}>
        <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
          <AppText style={[styles.heading, { color: colors.text }]}>{t('tabNews').toUpperCase()}</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/categories')}
            style={styles.seeAll}>
            <AppText style={[styles.seeAllText, { color: colors.brand }]}>{t('seeAll')}</AppText>
            <Ionicons name="chevron-forward" size={14} color={colors.brand} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.track}>
        {stories.map((article) => (
          <HomeBannerStripCard key={article.id} article={article} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  headerWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    paddingBottom: 5,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
    lineHeight: 21,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  track: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
  },
  body: {
    padding: spacing.sm + 2,
    gap: 4,
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
    textAlign: 'center',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 0,
  },
  metaSubRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm,
    rowGap: 2,
    minWidth: 0,
  },
  metaText: {
    fontSize: 11,
    lineHeight: 14,
    flexShrink: 1,
    textAlign: 'center',
  },
});
