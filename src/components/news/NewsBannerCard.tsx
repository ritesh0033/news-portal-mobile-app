import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SiteMark } from '@/components/layout/SiteMark';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { formatDate, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';
import { CoverPlaceholder } from './CoverPlaceholder';
import { authorName } from './byline';
import { useArticleLocation } from './useArticleLocation';

/**
 * Full-width banner story card:
 * - Optional centered brand-red `label` badge (e.g. "EDITORIAL") above the headline
 * - Centered bold headline
 * - Reporter/SiteMark byline (name, publish date, and location) BELOW the headline
 * - Centered 2-line subheading
 * - 16:9 cover photo (or CoverPlaceholder) BELOW the text
 */
export function NewsBannerCard({
  article,
  label,
}: {
  article: NewsListItem;
  label?: string;
}) {
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const writer = authorName(article.author, edition);
  const title = pick(article.title, article.title_np, edition);
  const subheading = pick(article.subheading, article.subheading_np, edition).trim();
  const publishedDateText = formatDate(article.published_at, edition);
  const locationLabel = useArticleLocation(article);

  const dateNode = publishedDateText ? (
    <View style={styles.metaItem}>
      <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
      <AppText style={[styles.dateText, { color: colors.textMuted }]} numberOfLines={1}>
        {publishedDateText}
      </AppText>
    </View>
  ) : null;

  const locationRow = locationLabel ? (
    <View style={styles.metaRow}>
      <View style={styles.metaItem}>
        <Ionicons name="location-outline" size={12} color={colors.textMuted} />
        <AppText style={[styles.dateText, { color: colors.textMuted }]} numberOfLines={1}>
          {locationLabel}
        </AppText>
      </View>
    </View>
  ) : null;

  const byline = article.author.is_superadmin ? (
    <SiteMark date={dateNode} subtitle={locationRow} />
  ) : (
    <View style={styles.bylineRow}>
      {article.author.avatar ? (
        <Image source={article.author.avatar} style={[styles.avatar, { backgroundColor: colors.skeleton }]} contentFit="cover" />
      ) : (
        <View style={[styles.avatar, styles.avatarFallback, { backgroundColor: colors.brand }]}>
          <AppText style={styles.avatarInitial}>{writer.charAt(0).toUpperCase()}</AppText>
        </View>
      )}
      <View style={styles.bylineMeta}>
        <View style={styles.nameDateRow}>
          <AppText style={styles.authorName} numberOfLines={1}>
            {writer}
          </AppText>
          {dateNode}
        </View>
        {locationRow}
      </View>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: colors.border,
          backgroundColor: colors.background,
          opacity: pressed ? 0.92 : 1,
        },
      ]}>
      <View style={[styles.textSection, label ? styles.textSectionLabeled : null]}>
        {label ? (
          <View style={[styles.labelBadge, { backgroundColor: colors.brand }]}>
            <AppText style={styles.labelBadgeText}>{label.toUpperCase()}</AppText>
          </View>
        ) : null}

        <AppText style={styles.headline}>{title}</AppText>

        {!label ? <View style={styles.belowHeadlineByline}>{byline}</View> : null}

        {subheading ? (
          <AppText style={[styles.subheading, { color: colors.textMuted }]} numberOfLines={2}>
            {subheading}
          </AppText>
        ) : null}

        {label ? (
          <View style={[styles.bottomByline, { borderTopColor: colors.border }]}>{byline}</View>
        ) : null}
      </View>

      <View style={styles.imageOuter}>
        <View style={[styles.imageBox, { backgroundColor: colors.surface }]}>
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
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    overflow: 'hidden',
  },
  textSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  textSectionLabeled: {
    paddingBottom: spacing.xl,
  },
  belowHeadlineByline: {
    marginTop: spacing.sm + 2,
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm + 2,
    rowGap: 2,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flexShrink: 1,
  },
  bylineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    maxWidth: '100%',
    gap: spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  bylineMeta: {
    flexShrink: 1,
    minWidth: 0,
  },
  nameDateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm + 2,
    rowGap: 2,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: -0.2,
    lineHeight: 18,
  },
  dateText: {
    fontSize: 12,
    lineHeight: 16,
  },
  labelBadge: {
    alignSelf: 'center',
    borderRadius: 3,
    paddingHorizontal: 18,
    paddingVertical: 7,
    marginBottom: spacing.md,
  },
  labelBadgeText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
    lineHeight: 18,
  },
  headline: {
    textAlign: 'center',
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 28,
  },
  subheading: {
    marginTop: spacing.md,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  bottomByline: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  imageOuter: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  imageBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
  },
});
