import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { MediaListItem, MediaType } from '@/features/media/types';
import { useT, type StringKey } from '@/i18n';
import { formatDuration, pick, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const TYPE_KEY: Record<MediaType, StringKey> = {
  podcast: 'mediaPodcast',
  radio: 'mediaRadio',
  tv: 'mediaTv',
  video: 'mediaVideo',
};

/**
 * Media card matching `frontend/src/components/media/MediaCard.tsx`.
 */
export function MediaCard({ item, width }: { item: MediaListItem; width?: number }) {
  const edition = useEdition();
  const router = useRouter();
  const t = useT();
  const { colors } = useTheme();
  const title = pick(item.title, item.title_np, edition);
  const typeLabel = t(TYPE_KEY[item.type]);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/media/[id]', params: { id: String(item.id) } })}
      style={({ pressed }) => [
        styles.card,
        width ? { width } : null,
        {
          borderColor: colors.border,
          backgroundColor: colors.background,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={[styles.thumbBox, { backgroundColor: colors.surface }]}>
        {item.thumbnail ? (
          <Image
            source={item.thumbnail}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
            recyclingKey={String(item.id)}
          />
        ) : (
          <View style={styles.fallback}>
            <AppText style={[styles.fallbackText, { color: colors.textFaint }]}>{typeLabel}</AppText>
          </View>
        )}
        <View style={styles.durationBadge}>
          <AppText style={styles.durationText}>{formatDuration(item.duration, edition)}</AppText>
        </View>
      </View>

      <View style={styles.body}>
        <AppText style={[styles.typeLabel, { color: colors.indigo }]}>{typeLabel.toUpperCase()}</AppText>
        <AppText style={styles.title} numberOfLines={2}>
          {title}
        </AppText>
        <AppText style={[styles.time, { color: colors.textMuted }]}>
          {relativeTime(item.published_at, edition)}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  thumbBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontSize: 12,
    fontWeight: '600',
  },
  durationBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
  },
  body: {
    padding: spacing.md,
    flex: 1,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    lineHeight: 14,
  },
  title: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
    minHeight: 42,
  },
  time: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 16,
  },
});
