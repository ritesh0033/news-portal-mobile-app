import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCategories, useCategoryFeed } from '@/features/news/hooks';
import { sortByLatest } from '@/features/news/ranking';
import { useT } from '@/i18n';
import { spacing, useTheme } from '@/theme';
import { SidebarArticleList } from './SidebarArticleList';

const MAX_PIECES = 6;

/**
 * Opinion section matching `frontend/src/components/news/OpinionSection.tsx`.
 */
export function OpinionSection() {
  const t = useT();
  const { colors } = useTheme();
  const { data: categories } = useCategories();
  const opinion = categories?.find((c) => c.slug === 'opinion');
  const feed = useCategoryFeed(opinion?.id, MAX_PIECES);

  if (!opinion) return null;
  const pieces = sortByLatest(feed.data ?? []).slice(0, MAX_PIECES);
  if (pieces.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
        <AppText style={styles.heading}>{t('opinion').toUpperCase()}</AppText>
      </View>
      <SidebarArticleList articles={pieces} />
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
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 24,
  },
});
