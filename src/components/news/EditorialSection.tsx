import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCategories, useCategoryFeed } from '@/features/news/hooks';
import { isCurrentEditorial, sortByLatest, stripEditorialPrefix } from '@/features/news/ranking';
import { useT } from '@/i18n';
import { spacing, useTheme } from '@/theme';
import { NewsBannerCard } from './NewsBannerCard';
import { SidebarArticleList } from './SidebarArticleList';

const MAX_PIECES = 6;
const MAX_BANNER_PIECES = 1;

/**
 * Editorial section matching `frontend/src/components/news/EditorialSection.tsx`:
 * - Only shows pieces published within the last 3 days
 * - Strips redundant "Editorial: " / "सम्पादकीय: " prefix
 * - `variant="banner"` renders 1 full-width NewsBannerCard with "Editorial" badge above BannerCarousel
 * - `variant="sidebar"` renders up to 6 items in SidebarArticleList
 */
export function EditorialSection({ variant = 'sidebar' }: { variant?: 'sidebar' | 'banner' }) {
  const t = useT();
  const { colors } = useTheme();
  const { data: categories } = useCategories();
  const editorial = categories?.find((c) => c.slug === 'editorial');
  const feed = useCategoryFeed(editorial?.id, 20);

  if (!editorial) return null;

  const current = (feed.data ?? []).filter((a) => isCurrentEditorial(a));
  const pieces = sortByLatest(current)
    .slice(0, variant === 'banner' ? MAX_BANNER_PIECES : MAX_PIECES)
    .map((a) => ({
      ...a,
      title: stripEditorialPrefix(a.title),
      title_np: stripEditorialPrefix(a.title_np),
    }));

  if (pieces.length === 0) return null;

  if (variant === 'banner') {
    return (
      <View style={styles.bannerWrap}>
        {pieces.map((article) => (
          <NewsBannerCard key={article.id} article={article} label={t('editorial')} />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.sidebarSection}>
      <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
        <AppText style={styles.heading}>{t('editorial').toUpperCase()}</AppText>
      </View>
      <SidebarArticleList articles={pieces} />
    </View>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    gap: 36,
    marginBottom: 36,
  },
  sidebarSection: {
    paddingHorizontal: spacing.lg,
    marginTop: 32,
  },
  headerBar: {
    borderBottomWidth: 2,
    paddingBottom: 6,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 26,
  },
});
