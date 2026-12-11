import { StyleSheet, View } from 'react-native';
import type { NewsListItem } from '@/features/news/types';
import { NewsBannerCard } from './NewsBannerCard';

/**
 * Homepage banner stories (≤ 3) stacked vertically and all visible at once,
 * matching `frontend/src/components/news/BannerCarousel.tsx`.
 */
export function BannerCarousel({ items }: { items: NewsListItem[] }) {
  const banners = items.slice(0, 3);
  if (banners.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {banners.map((article) => (
        <NewsBannerCard key={article.id} article={article} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 36,
    marginBottom: 20,
  },
});
