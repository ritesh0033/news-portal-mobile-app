import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import { spacing, useTheme } from '@/theme';
import { NewsCard } from './NewsCard';

export function RelatedNewsSection({ items }: { items: NewsListItem[] }) {
  const t = useT();
  const { colors } = useTheme();

  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
        <AppText style={styles.heading} numberOfLines={1}>
          {t('relatedNews').toUpperCase()}
        </AppText>
      </View>
      <View>
        {items.map((item) => (
          <NewsCard key={item.id} item={item} layout="row" />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
  },
  headerBar: {
    marginHorizontal: spacing.lg,
    borderBottomWidth: 2,
    paddingBottom: spacing.xs + 2,
    marginBottom: spacing.xs,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 24,
  },
});
