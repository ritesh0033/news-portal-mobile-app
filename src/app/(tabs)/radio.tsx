import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MediaCard } from '@/components/media/MediaCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useMediaList } from '@/features/media/hooks';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { RADIO_NATIVE_MISSING_ERROR, stopRadio, toggleRadio } from '@/services/player/radio';
import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function RadioTabScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const station = usePlayerStore((s) => s.station);
  const status = usePlayerStore((s) => s.status);
  const error = usePlayerStore((s) => s.error);
  const media = useMediaList('radio');

  const isCurrent = station?.id === CHANDRASURYA_RADIO.id;
  const isPlaying = isCurrent && status === 'playing';
  const isLoading = isCurrent && status === 'loading';
  const isActive = isCurrent && status !== 'idle';

  const statusLabel = isPlaying
    ? t('radioLive')
    : isLoading
      ? t('radioConnecting')
      : isCurrent && status === 'paused'
        ? t('radioPaused')
        : t('radioTapToPlay');

  const otherStations = media.data?.results ?? [];

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
      <View style={[styles.hero, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
        <View style={[styles.badgeRow]}>
          <View style={[styles.logoCircle, { backgroundColor: colors.surfaceRaised, borderColor: colors.brand }]}>
            <MaterialCommunityIcons name="radio" size={34} color={colors.brand} />
          </View>
          <View style={[styles.livePill, { backgroundColor: isPlaying ? colors.breaking : colors.surfaceRaised }]}>
            <View style={[styles.dot, { backgroundColor: isPlaying ? '#FFFFFF' : colors.textFaint }]} />
            <AppText
              variant="caption"
              style={[styles.liveText, { color: isPlaying ? '#FFFFFF' : colors.textMuted }]}>
              {statusLabel}
            </AppText>
          </View>
        </View>

        <AppText variant="title">
          {pick(CHANDRASURYA_RADIO.nameEn, CHANDRASURYA_RADIO.nameNp, edition)}
        </AppText>
        <AppText variant="body" tone="muted">
          {pick(CHANDRASURYA_RADIO.taglineEn, CHANDRASURYA_RADIO.taglineNp, edition)}
        </AppText>

        {isCurrent && status === 'error' ? (
          <AppText variant="caption" tone="primary">
            {error === RADIO_NATIVE_MISSING_ERROR ? t('radioRebuildRequired') : error || t('radioStreamError')}
          </AppText>
        ) : null}

        <View style={styles.actions}>
          <Button
            title={isPlaying || isLoading ? t('radioPause') : t('radioPlay')}
            icon={isPlaying || isLoading ? 'pause' : 'play'}
            loading={isLoading}
            onPress={() => {
              void toggleRadio(CHANDRASURYA_RADIO);
            }}
            style={styles.playBtn}
          />
          {isActive ? (
            <Button
              title={t('radioStop')}
              icon="stop"
              variant="secondary"
              onPress={stopRadio}
            />
          ) : null}
        </View>
      </View>

      {otherStations.length > 0 ? (
        <View style={styles.moreSection}>
          <AppText variant="subheading">{t('otherRadioStations')}</AppText>
          {otherStations.map((item) => (
            <MediaCard key={item.id} item={item} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.xl },
  hero: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  liveText: { fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  playBtn: { flex: 1 },
  moreSection: { gap: spacing.md },
});
