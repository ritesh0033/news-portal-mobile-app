import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { MediaCard } from '@/components/media/MediaCard';
import { AppText } from '@/components/ui/AppText';
import { useMediaList } from '@/features/media/hooks';
import { useT } from '@/i18n';
import { formatDuration, pick, relativeTime } from '@/lib/format';
import { RADIO_NATIVE_MISSING_ERROR, toggleRadio } from '@/services/player/radio';
import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const BAR_REST = [0.35, 0.7, 0.45, 0.3];
const BAR_DURATIONS = [420, 560, 480, 620];

function EqualizerBars({ active }: { active: boolean }) {
  const [bars] = useState(() => BAR_REST.map((v) => new Animated.Value(v)));

  useEffect(() => {
    if (!active) {
      bars.forEach((bar, i) => {
        bar.stopAnimation();
        Animated.timing(bar, {
          toValue: BAR_REST[i],
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
      return;
    }

    const loops = bars.map((bar, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(bar, {
            toValue: 1,
            duration: BAR_DURATIONS[i],
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(bar, {
            toValue: 0.25,
            duration: BAR_DURATIONS[(i + 1) % BAR_DURATIONS.length],
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => {
      loops.forEach((loop) => loop.stop());
    };
  }, [active, bars]);

  return (
    <View style={styles.eqWrap}>
      {bars.map((bar, index) => (
        <Animated.View
          key={index}
          style={[
            styles.eqBar,
            {
              opacity: active ? 1 : 0.55,
              transform: [{ scaleY: bar }],
            },
          ]}
        />
      ))}
    </View>
  );
}

function BroadcastEmblem({ active }: { active: boolean }) {
  const [ring1] = useState(() => new Animated.Value(0));
  const [ring2] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) {
      ring1.stopAnimation();
      ring2.stopAnimation();
      ring1.setValue(0);
      ring2.setValue(0);
      return;
    }

    const makeLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );

    const loop1 = makeLoop(ring1, 0);
    const loop2 = makeLoop(ring2, 900);
    loop1.start();
    loop2.start();
    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [active, ring1, ring2]);

  const ringStyle = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.45, 0] }),
    transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }],
  });

  return (
    <View style={styles.emblemWrap}>
      <Animated.View style={[styles.rippleRing, ringStyle(ring1)]} />
      <Animated.View style={[styles.rippleRing, ringStyle(ring2)]} />
      <View style={styles.emblemOuter}>
        <View style={styles.emblemInner}>
          <MaterialCommunityIcons name="radio" size={30} color="#FFFFFF" />
        </View>
      </View>
    </View>
  );
}

export default function RadioTabScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors, dark } = useTheme();
  const station = usePlayerStore((s) => s.station);
  const status = usePlayerStore((s) => s.status);
  const error = usePlayerStore((s) => s.error);
  const radioMedia = useMediaList('radio');
  const podcastMedia = useMediaList('podcast');

  const isCurrent = station?.id === CHANDRASURYA_RADIO.id;
  const isPlaying = isCurrent && status === 'playing';
  const isLoading = isCurrent && status === 'loading';
  const isError = isCurrent && status === 'error';

  const statusPillLabel = isPlaying
    ? t('radioOnAir')
    : isLoading
      ? t('radioConnecting')
      : isCurrent && status === 'paused'
        ? t('radioPaused')
        : t('radioReady');

  const controlCaption = isPlaying
    ? t('radioLive')
    : isLoading
      ? t('radioConnecting')
      : isCurrent && status === 'paused'
        ? t('radioPaused')
        : t('radioTapToPlay');

  const otherStations = radioMedia.data?.results ?? [];
  const podcasts = podcastMedia.data?.results ?? [];

  const heroColors: [string, string, string] = dark
    ? ['#450A0A', '#881313', '#2A0808']
    : ['#7F1D1D', '#BB1919', '#991B1B'];

  const [dotPulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!isPlaying && !isLoading) {
      dotPulse.stopAnimation();
      dotPulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(dotPulse, { toValue: 0.3, duration: 650, useNativeDriver: true }),
        Animated.timing(dotPulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, isLoading, dotPulse]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}>
      {/* Live Broadcast Hero Card */}
      <LinearGradient
        colors={heroColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}>
        {/* Subtle decorative wave arcs */}
        <View pointerEvents="none" style={styles.decoCircleTop} />
        <View pointerEvents="none" style={styles.decoCircleBottom} />

        {/* Status Bar */}
        <View style={styles.heroTopRow}>
          <View style={[styles.statusPill, isPlaying ? styles.statusPillLive : styles.statusPillIdle]}>
            <Animated.View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isPlaying ? '#FFFFFF' : isLoading ? '#F6B91A' : 'rgba(255,255,255,0.65)',
                  opacity: dotPulse,
                },
              ]}
            />
            <AppText variant="caption" style={styles.statusPillText}>
              {statusPillLabel}
            </AppText>
          </View>
          <EqualizerBars active={isPlaying} />
        </View>

        {/* Station Identity */}
        <View style={styles.stationCenter}>
          <BroadcastEmblem active={isPlaying} />
          <AppText variant="heading" style={styles.stationName} numberOfLines={2}>
            {pick(CHANDRASURYA_RADIO.nameEn, CHANDRASURYA_RADIO.nameNp, edition)}
          </AppText>
          <AppText variant="caption" style={styles.stationTagline} numberOfLines={1}>
            {pick(CHANDRASURYA_RADIO.taglineEn, CHANDRASURYA_RADIO.taglineNp, edition)}
          </AppText>
        </View>

        {/* Inline Error Banner */}
        {isError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color="#FEF2F2" />
            <AppText variant="caption" style={styles.errorText}>
              {error === RADIO_NATIVE_MISSING_ERROR ? t('radioRebuildRequired') : error || t('radioStreamError')}
            </AppText>
          </View>
        ) : null}

        {/* Frosted Control Bar (Play / Pause only) */}
        <View style={styles.controlStrip}>
          <View style={styles.controlMeta}>
            <Ionicons
              name={isPlaying ? 'volume-high-outline' : 'headset-outline'}
              size={16}
              color="rgba(255,255,255,0.85)"
            />
            <AppText variant="caption" style={styles.controlStatusText} numberOfLines={1}>
              {controlCaption}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying || isLoading ? t('radioPause') : t('radioPlay')}
            accessibilityState={{ busy: isLoading }}
            disabled={isLoading}
            onPress={() => {
              void toggleRadio(CHANDRASURYA_RADIO);
            }}
            style={({ pressed }) => [
              styles.playPill,
              { opacity: isLoading ? 0.8 : pressed ? 0.85 : 1 },
            ]}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#991B1B" />
            ) : (
              <>
                <Ionicons name={isPlaying ? 'pause' : 'play'} size={16} color="#991B1B" />
                <AppText variant="label" style={styles.playPillText}>
                  {isPlaying ? t('radioPause') : t('radioPlay')}
                </AppText>
              </>
            )}
          </Pressable>
        </View>
      </LinearGradient>

      {/* Background Listening Hint */}
      <View
        style={[
          styles.tipBanner,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={[styles.tipIconCircle, { backgroundColor: colors.brandSoft }]}>
          <Ionicons name="headset-outline" size={16} color={colors.brand} />
        </View>
        <AppText variant="caption" tone="muted" style={styles.tipText}>
          {t('radioBackgroundTip')}
        </AppText>
      </View>

      {/* More Stations List */}
      {radioMedia.isPending || otherStations.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <MaterialCommunityIcons name="radio-tower" size={18} color={colors.brand} />
              <AppText variant="subheading" style={styles.sectionTitle}>
                {t('otherRadioStations')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/media')}
              hitSlop={8}
              style={styles.seeAllBtn}>
              <AppText variant="caption" tone="primary" style={styles.seeAllText}>
                {t('seeAll')}
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </Pressable>
          </View>

          {radioMedia.isPending ? (
            <View
              style={[
                styles.loadingCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <ActivityIndicator size="small" color={colors.brand} />
            </View>
          ) : (
            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              {otherStations.map((item, idx) => {
                const isLast = idx === otherStations.length - 1;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="link"
                    onPress={() => router.push({ pathname: '/media/[id]', params: { id: String(item.id) } })}
                    style={({ pressed }) => [
                      styles.stationRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      },
                      pressed && { opacity: 0.78 },
                    ]}>
                    <View style={[styles.stationThumb, { backgroundColor: colors.background }]}>
                      {item.thumbnail ? (
                        <Image
                          source={item.thumbnail}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                          transition={150}
                          recyclingKey={String(item.id)}
                        />
                      ) : (
                        <MaterialCommunityIcons name="radio" size={22} color={colors.brand} />
                      )}
                      <View style={styles.thumbPlayBadge}>
                        <Ionicons name="play" size={10} color="#FFFFFF" />
                      </View>
                    </View>
                    <View style={styles.stationRowMeta}>
                      <AppText variant="label" numberOfLines={2}>
                        {pick(item.title, item.title_np, edition)}
                      </AppText>
                      <AppText variant="caption" tone="muted" numberOfLines={1}>
                        {relativeTime(item.published_at, edition)}
                        {item.duration ? `  •  ${formatDuration(item.duration, edition)}` : ''}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {/* Podcasts Horizontal Shelf */}
      {podcasts.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="mic-outline" size={18} color={colors.brand} />
              <AppText variant="subheading" style={styles.sectionTitle}>
                {t('mediaPodcast')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push('/media')}
              hitSlop={8}
              style={styles.seeAllBtn}>
              <AppText variant="caption" tone="primary" style={styles.seeAllText}>
                {t('seeAll')}
              </AppText>
              <Ionicons name="chevron-forward" size={14} color={colors.primary} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.podcastScroll}>
            {podcasts.slice(0, 8).map((item) => (
              <MediaCard key={item.id} item={item} width={220} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Explore Media Hub Card */}
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/media')}
        style={({ pressed }) => [
          styles.exploreCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <View style={[styles.exploreIconBox, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
          <Ionicons name="play-circle" size={24} color={colors.brand} />
        </View>
        <View style={styles.exploreMeta}>
          <AppText variant="label">{t('radioBrowseMedia')}</AppText>
          <AppText variant="caption" tone="muted" numberOfLines={2}>
            {t('radioBrowseMediaSub')}
          </AppText>
          <View style={styles.chipRow}>
            <View style={[styles.mediaChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="mic-outline" size={11} color={colors.textMuted} />
              <AppText variant="caption" tone="muted" style={styles.chipText}>
                {t('mediaPodcast')}
              </AppText>
            </View>
            <View style={[styles.mediaChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="tv-outline" size={11} color={colors.textMuted} />
              <AppText variant="caption" tone="muted" style={styles.chipText}>
                {t('mediaTv')}
              </AppText>
            </View>
            <View style={[styles.mediaChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="videocam-outline" size={11} color={colors.textMuted} />
              <AppText variant="caption" tone="muted" style={styles.chipText}>
                {t('mediaVideo')}
              </AppText>
            </View>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  heroCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  decoCircleTop: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -70,
    right: -50,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  decoCircleBottom: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    bottom: -45,
    left: -35,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  statusPillLive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  statusPillIdle: {
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.6,
    fontSize: 11,
    lineHeight: 14,
  },
  eqWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 18,
    gap: 3,
  },
  eqBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  stationCenter: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  emblemWrap: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  rippleRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  emblemOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationName: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '800',
  },
  stationTagline: {
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  errorText: {
    color: '#FEF2F2',
    flex: 1,
  },
  controlStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.pill,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.xs + 2,
  },
  controlMeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  controlStatusText: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    flexShrink: 1,
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    minHeight: 36,
    minWidth: 92,
    paddingHorizontal: spacing.md + 2,
  },
  playPillText: {
    color: '#991B1B',
    fontWeight: '700',
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  tipIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    flex: 1,
  },
  section: {
    gap: spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontWeight: '600',
  },
  loadingCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  stationThumb: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbPlayBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(187,25,25,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationRowMeta: {
    flex: 1,
    gap: 2,
  },
  podcastScroll: {
    gap: spacing.md,
  },
  exploreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  exploreIconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreMeta: {
    flex: 1,
    gap: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  mediaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.xs + 3,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '600',
  },
});
