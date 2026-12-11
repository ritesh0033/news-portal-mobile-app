import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCategoryFeed } from '@/features/news/hooks';
import { sortByLatest } from '@/features/news/ranking';
import type { CategoryTree } from '@/features/news/types';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';
import { NewsGridCard } from './NewsGridCard';

/**
 * One category's homepage section matching `frontend/src/components/news/CategoryRow.tsx`:
 * - Heading links to `/category/[slug]` with 2px brand-red bottom border
 * - Shows up to `columns` (3 or 4) latest articles stacked vertically as NewsGridCards
 * - Renders nothing when the category has no published stories.
 */
export function CategoryRow({
  category,
  columns = 3,
}: {
  category: CategoryTree;
  columns?: 3 | 4;
}) {
  const edition = useEdition();
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const feed = useCategoryFeed(category.id, 16);

  const latest = sortByLatest(feed.data ?? []).slice(0, columns);
  if (latest.length === 0) return null;

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/category/[slug]', params: { slug: category.slug } })}
        style={({ pressed }) => [
          styles.headerBar,
          { borderBottomColor: colors.brand, opacity: pressed ? 0.75 : 1 },
        ]}>
        <AppText style={styles.heading} numberOfLines={1}>
          {pick(category.name, category.name_np, edition).toUpperCase()}
        </AppText>
        <AppText style={[styles.seeAll, { color: colors.brand }]}>
          {t('seeAll')} →
        </AppText>
      </Pressable>

      <View style={styles.grid}>
        {latest.map((article) => (
          <NewsGridCard key={article.id} article={article} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: 40,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderBottomWidth: 2,
    paddingBottom: spacing.sm,
    marginBottom: spacing.xl,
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
  grid: {
    gap: 32,
  },
});
