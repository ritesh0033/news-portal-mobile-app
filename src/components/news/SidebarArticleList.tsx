import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { pick, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';
import { authorName } from './byline';

/**
 * Shared centered card layout for the Editorial, Blog and Opinion sections,
 * matching `frontend/src/components/news/SidebarArticleList.tsx`:
 * circular author avatar (64px) → bold 2-line headline → 2-line subheading →
 * author name with 2px brand-red bottom underline → relative time.
 */
export function SidebarArticleList({ articles }: { articles: NewsListItem[] }) {
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View>
      {articles.map((article, idx) => {
        const writer = authorName(article.author, edition);
        const title = pick(article.title, article.title_np, edition);
        const subheading = pick(article.subheading, article.subheading_np, edition).trim();

        return (
          <Pressable
            key={article.id}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })}
            style={({ pressed }) => [
              styles.item,
              idx > 0 ? [styles.divider, { borderTopColor: colors.border }] : null,
              { opacity: pressed ? 0.8 : 1 },
            ]}>
            <View style={[styles.avatarBox, { backgroundColor: colors.surface }]}>
              {article.author.avatar ? (
                <Image
                  source={article.author.avatar}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <AppText style={[styles.avatarInitial, { color: colors.textMuted }]}>
                  {writer.charAt(0).toUpperCase()}
                </AppText>
              )}
            </View>

            <AppText style={styles.title} numberOfLines={2}>
              {title}
            </AppText>

            {subheading ? (
              <AppText style={[styles.subheading, { color: colors.textMuted }]} numberOfLines={2}>
                {subheading}
              </AppText>
            ) : null}

            <View style={[styles.authorUnderline, { borderBottomColor: colors.brand }]}>
              <AppText style={styles.authorName}>{writer}</AppText>
            </View>

            <AppText style={[styles.time, { color: colors.textMuted }]}>
              {relativeTime(article.published_at, edition)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  avatarBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 20,
    fontWeight: '600',
  },
  title: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },
  subheading: {
    marginTop: 4,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  authorUnderline: {
    marginTop: spacing.sm,
    borderBottomWidth: 2,
    paddingBottom: 2,
  },
  authorName: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 17,
  },
  time: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
  },
});
