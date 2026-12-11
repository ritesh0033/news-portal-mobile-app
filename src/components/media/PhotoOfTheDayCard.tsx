import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useTogglePhotoLike } from '@/features/media/hooks';
import type { PhotoOfTheDay } from '@/features/media/types';
import { useT } from '@/i18n';
import { compactNumber, formatDateTime, pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { radius, spacing, useTheme } from '@/theme';

/**
 * Photo of the Day section/full card matching `frontend/src/components/media/PhotoOfTheDayCard.tsx`.
 */
export function PhotoOfTheDayCard({
  photo,
  variant = 'section',
}: {
  photo: PhotoOfTheDay;
  variant?: 'section' | 'full';
}) {
  const edition = useEdition();
  const router = useRouter();
  const t = useT();
  const { colors, dark } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const toggleLike = useTogglePhotoLike(photo.id);

  const location = pick(photo.location, photo.location_np, edition);
  const openDetail = () => router.push({ pathname: '/photo-of-the-day/[id]', params: { id: String(photo.id) } });

  const onLike = () => {
    if (!signedIn) {
      router.push('/(auth)/login');
      return;
    }
    toggleLike.mutate(!photo.liked);
  };

  const imageBox = (
    <View style={[styles.imageBox, { backgroundColor: colors.surface }]}>
      <Image source={photo.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
    </View>
  );

  const meta = (
    <View style={styles.metaRow}>
      <View style={styles.metaLeft}>
        {location ? (
          <AppText style={[styles.locationText, { color: colors.text }]}>📍 {location}</AppText>
        ) : null}
        <AppText style={[styles.dateText, { color: colors.textMuted }]}>
          🕒 {formatDateTime(photo.published_at, edition)}
        </AppText>
      </View>

      <View style={styles.metaActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={signedIn ? (photo.liked ? 'Unlike' : 'Like') : t('signInToLike')}
          onPress={onLike}
          disabled={toggleLike.isPending}
          style={({ pressed }) => [
            styles.actionPill,
            photo.liked
              ? {
                  borderColor: dark ? 'rgba(239, 68, 68, 0.45)' : '#FECACA',
                  backgroundColor: dark ? 'rgba(127, 29, 29, 0.35)' : '#FEF2F2',
                }
              : { borderColor: colors.border },
            { opacity: pressed ? 0.75 : 1 },
          ]}>
          <AppText style={[styles.heart, photo.liked ? { color: '#DC2626' } : { color: colors.textMuted }]}>
            {photo.liked ? '♥' : '♡'}
          </AppText>
          <AppText style={[styles.actionCount, photo.liked ? { color: dark ? '#FCA5A5' : '#B91C1C' } : { color: colors.textMuted }]}>
            {compactNumber(photo.like_count, edition)}
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          onPress={openDetail}
          style={({ pressed }) => [
            styles.actionPill,
            { borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
          ]}>
          <AppText style={styles.actionCount}>💬 {compactNumber(photo.comment_count, edition)}</AppText>
        </Pressable>
      </View>
    </View>
  );

  if (variant === 'full') {
    return (
      <View style={styles.fullWrap}>
        {imageBox}
        {meta}
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
        <AppText style={styles.heading}>{t('photoOfTheDay').toUpperCase()}</AppText>
        <Pressable accessibilityRole="link" onPress={() => router.push('/photo-of-the-day/index')}>
          <AppText style={[styles.seeAll, { color: colors.brand }]}>{t('seeAll')}</AppText>
        </Pressable>
      </View>

      <Pressable accessibilityRole="link" onPress={openDetail} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}>
        {imageBox}
      </Pressable>
      {meta}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: 40,
  },
  fullWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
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
  imageBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  metaRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metaLeft: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  dateText: {
    fontSize: 13,
    lineHeight: 18,
  },
  metaActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heart: { fontSize: 14, lineHeight: 17 },
  actionCount: { fontSize: 13, fontWeight: '500', lineHeight: 17 },
});
