import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCategoryFeed } from '@/features/news/hooks';
import { sortByLatest } from '@/features/news/ranking';
import type { CategoryTree } from '@/features/news/types';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';
import { SidebarArticleList } from './SidebarArticleList';

const MAX_PIECES = 6;

/**
 * Blog sidebar section matching `frontend/src/components/news/BlogSection.tsx`.
 */
export function BlogSection({ category }: { category: CategoryTree }) {
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const feed = useCategoryFeed(category.id, MAX_PIECES);

  const latest = sortByLatest(feed.data ?? []).slice(0, MAX_PIECES);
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
        <AppText style={styles.heading}>{pick(category.name, category.name_np, edition).toUpperCase()}</AppText>
      </Pressable>
      <SidebarArticleList articles={latest} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: 28,
  },
  headerBar: {
    borderBottomWidth: 2,
    paddingBottom: 6,
    marginBottom: 4,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 24,
  },
});
