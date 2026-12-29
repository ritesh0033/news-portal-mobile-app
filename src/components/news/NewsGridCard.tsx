import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { pick, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';
import { CoverPlaceholder } from './CoverPlaceholder';

/**
 * Vertical homepage story card matching `frontend/src/components/news/NewsGridCard.tsx`:
 * 16:9 rounded-lg photo on top, bold 2-line headline, relative time below.
 */
export function NewsGridCard({ article }: { article: NewsListItem }) {
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const title = pick(article.title, article.title_np, edition);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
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
      <AppText style={styles.title} numberOfLines={2}>
        {title}
      </AppText>
      <AppText style={[styles.time, { color: colors.textMuted }]}>
        {relativeTime(article.published_at, edition)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  imageBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  title: {
    marginTop: spacing.md,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  time: {
    marginTop: spacing.md,
    fontSize: 12,
    lineHeight: 16,
  },
});
