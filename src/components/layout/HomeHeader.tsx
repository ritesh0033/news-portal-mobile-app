import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useIsFocused, usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { weatherIcon } from '@/components/locations/weather-icon';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useReaderPlace } from '@/features/locations/hooks';
import { useCategories } from '@/features/news/hooks';
import { orderBySections } from '@/features/news/ranking';
import { useUnreadNotificationsCount } from '@/features/notifications/hooks';
import { useLiveClock } from '@/hooks/useLiveClock';
import { useT } from '@/i18n';
import {
  formatBsDate,
  formatClockAtOffset,
  formatHeaderAdDateAtOffset,
  formatUtcOffsetLabel,
  getBsDateAtOffset,
  localDigits,
  pick,
  temperatureLabel,
} from '@/lib/format';
import { useEdition, usePreferencesStore } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';
import { BrandGradientBar } from './BrandGradientBar';
import { MoreContent } from './MoreContent';

const LOGO_LIGHT = require('../../../assets/images/logo-national-press.png');
const LOGO_DARK = require('../../../assets/images/logo-national-press-dark.png');

/**
 * Web-parity mobile masthead header matching `frontend/src/components/layout/Header.tsx` (< lg):
 * - Top 6px brand→accent gradient strip
 * - Hamburger trigger + Logo + stacked Date / Clock / Weather on the left
 * - Notifications + More buttons on the right
 * - Bottom 4px accent→brand gradient strip
 */
export function HomeHeader() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const isFocused = useIsFocused();
  const t = useT();
  const edition = useEdition();
  const setEdition = usePreferencesStore((s) => s.setEdition);
  const { dark, colors } = useTheme();
  const { data: company } = useCompanyDetails();
  const { data: categories } = useCategories();
  const { place, permission, requestPreciseLocation, refreshReaderLocation } = useReaderPlace();
  const unreadCount = useUnreadNotificationsCount();

  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const now = useLiveClock();
  const reopenMoreRef = useRef(false);
  const leftHomeRef = useRef(false);
  const originPathnameRef = useRef(pathname);

  useEffect(() => {
    if (!reopenMoreRef.current) return;
    if (pathname !== originPathnameRef.current || !isFocused) {
      leftHomeRef.current = true;
      return;
    }
    if (leftHomeRef.current) {
      reopenMoreRef.current = false;
      leftHomeRef.current = false;
      setMoreOpen(true);
    }
  }, [pathname, isFocused]);

  const closeMore = () => {
    reopenMoreRef.current = false;
    leftHomeRef.current = false;
    setMoreOpen(false);
  };

  const leaveFromMore = () => {
    originPathnameRef.current = pathname;
    reopenMoreRef.current = true;
    leftHomeRef.current = false;
    setMoreOpen(false);
  };

  const logoSource = dark
    ? (company?.logo_dark ?? company?.logo ?? LOGO_DARK)
    : (company?.logo ?? LOGO_LIGHT);

  const utcOffsetSeconds = place?.utcOffsetSeconds ?? null;
  const dateLabel =
    edition === 'ne'
      ? formatBsDate(getBsDateAtOffset(now, utcOffsetSeconds), 'ne')
      : formatHeaderAdDateAtOffset(now, utcOffsetSeconds);
  const clock = formatClockAtOffset(now, edition, utcOffsetSeconds);
  const isDay = place?.weather?.isDay ?? clock.isDay;
  const isAbroad = Boolean(place?.countryCode && place.countryCode !== 'np');
  const tzLabel = isAbroad ? formatUtcOffsetLabel(place?.utcOffsetSeconds, place?.timeZoneAbbr) : '';
  const clockText = tzLabel ? `${clock.time} ${tzLabel}` : clock.time;
  const tempText = place?.weather ? temperatureLabel(place.weather.temperatureC, edition) : null;

  const targetEdition = edition === 'en' ? 'ne' : 'en';

  const visibleCategories = orderBySections(categories ?? []).filter((c) => c.show_in_menu);

  const onWeatherPress = async () => {
    if (permission === 'granted') {
      await refreshReaderLocation();
      return;
    }
    const ok = await requestPreciseLocation();
    if (!ok && permission === 'denied') {
      Alert.alert(t('myLocation'), t('locationBlockedHint'));
    }
  };

  const onSearchSubmit = () => {
    const trimmed = searchText.trim();
    setMenuOpen(false);
    setSearchText('');
    router.push({ pathname: '/(tabs)/search', params: trimmed ? { q: trimmed } : undefined });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <BrandGradientBar height={6} />

      <View style={[styles.bar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {/* Left group: Hamburger + Logo + stacked Date/Time/Weather */}
        <View style={styles.leftGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('openMenu')}
            onPress={() => setMenuOpen(true)}
            hitSlop={6}
            style={({ pressed }) => [styles.hamburger, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="menu" size={22} color={colors.textMuted} />
          </Pressable>

          <View style={styles.brandStack}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t('appName')}
              onPress={() => router.replace('/(tabs)')}>
              <Image source={logoSource} style={styles.logo} contentFit="contain" contentPosition="left center" />
            </Pressable>

            <View style={styles.metaRow}>
              <Pressable accessibilityRole="link" onPress={() => router.push('/calendar')}>
                <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                  {dateLabel}
                </AppText>
              </Pressable>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.metaInline}>
                <Ionicons
                  name={isDay ? 'sunny-outline' : 'moon-outline'}
                  size={11}
                  color={isDay ? colors.accent : colors.indigo}
                />
                <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                  {clockText}
                </AppText>
              </View>

              {tempText && place?.weather ? (
                <>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Pressable accessibilityRole="button" onPress={onWeatherPress} style={styles.metaInline}>
                    <Ionicons
                      name={weatherIcon(place.weather.weatherCode, isDay)}
                      size={11}
                      color={colors.textMuted}
                    />
                    <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                      {tempText}
                    </AppText>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        </View>

        {/* Right group: Notifications + More */}
        <View style={styles.rightGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('notifications')}
            onPress={() => router.push('/me/notifications')}
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="notifications-outline" size={28} color={colors.textMuted} />
            {unreadCount > 0 ? (
              <View style={[styles.unreadBadge, { backgroundColor: colors.primary, borderColor: colors.background }]}>
                <AppText style={styles.unreadBadgeText}>
                  {unreadCount > 9 ? `${localDigits(9, edition)}+` : localDigits(unreadCount, edition)}
                </AppText>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('tabMore')}
            onPress={() => setMoreOpen(true)}
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name="person-circle-outline" size={28} color={colors.textMuted} />
          </Pressable>
        </View>
      </View>

      <BrandGradientBar height={4} reverse />

      {/* MobileNav Slide-Over Drawer (mirrors frontend/src/components/layout/MobileNav.tsx) */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.drawerOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('closeMenu')}
            style={[styles.drawerBackdrop, { backgroundColor: colors.overlay }]}
            onPress={() => setMenuOpen(false)}
          />
          <View style={[styles.drawer, { backgroundColor: colors.background, paddingTop: insets.top }]}>
            <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
              <AppText style={[styles.drawerTitle, { color: colors.textMuted }]}>{t('menu')}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('closeMenu')}
                onPress={() => setMenuOpen(false)}
                style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={[styles.searchBoxWrap, { borderBottomColor: colors.border }]}>
              <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="search" size={15} color={colors.textFaint} />
                <TextInput
                  value={searchText}
                  onChangeText={setSearchText}
                  onSubmitEditing={onSearchSubmit}
                  returnKeyType="search"
                  placeholder={t('searchPlaceholder')}
                  placeholderTextColor={colors.textFaint}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>
            </View>

            <ScrollView contentContainerStyle={styles.drawerList}>
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  router.replace('/(tabs)');
                }}
                style={styles.drawerItem}>
                <Ionicons name="home-outline" size={17} color={colors.brand} />
                <AppText style={[styles.drawerItemText, { color: colors.brand }]}>{t('home')}</AppText>
              </Pressable>

              {visibleCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push({ pathname: '/category/[slug]', params: { slug: cat.slug } });
                  }}
                  style={[styles.drawerItem, styles.drawerItemBorder, { borderTopColor: colors.border }]}>
                  <View style={[styles.dot, { backgroundColor: colors.textFaint }]} />
                  <AppText style={styles.drawerItemText}>{pick(cat.name, cat.name_np, edition)}</AppText>
                </Pressable>
              ))}

              <View style={[styles.drawerDivider, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/calendar');
                  }}
                  style={styles.drawerItem}>
                  <Ionicons name="calendar-outline" size={17} color={colors.primary} />
                  <AppText style={styles.drawerItemText}>{t('calendar')}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/rashifal');
                  }}
                  style={[styles.drawerItem, styles.drawerItemBorder, { borderTopColor: colors.border }]}>
                  <Ionicons name="sparkles-outline" size={17} color={colors.primary} />
                  <AppText style={styles.drawerItemText}>{t('horoscope')}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/media/index');
                  }}
                  style={[styles.drawerItem, styles.drawerItemBorder, { borderTopColor: colors.border }]}>
                  <AppText style={styles.drawerEmoji}>🎙️</AppText>
                  <AppText style={styles.drawerItemText}>{t('media')}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/photo-of-the-day/index');
                  }}
                  style={[styles.drawerItem, styles.drawerItemBorder, { borderTopColor: colors.border }]}>
                  <AppText style={styles.drawerEmoji}>📷</AppText>
                  <AppText style={styles.drawerItemText}>{t('photoOfTheDay')}</AppText>
                </Pressable>
              </View>

              <View style={[styles.drawerDivider, styles.drawerFooter, { borderTopColor: colors.border }]}>
                <Button
                  title={t('switchEdition')}
                  onPress={() => {
                    setMenuOpen(false);
                    setEdition(targetEdition);
                  }}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* More Slide-Over Drawer (same dimensions as the left navigation drawer) */}
      <Modal visible={moreOpen} transparent animationType="fade" onRequestClose={closeMore}>
        <View style={[styles.drawerOverlay, styles.drawerOverlayRight]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('closeMenu')}
            style={[styles.drawerBackdrop, { backgroundColor: colors.overlay }]}
            onPress={closeMore}
          />
          <View style={[styles.drawer, { backgroundColor: colors.background, paddingTop: insets.top }]}>
            <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
              <AppText style={[styles.drawerTitle, { color: colors.textMuted }]}>{t('tabMore')}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('closeMenu')}
                onPress={closeMore}
                style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <MoreContent onNavigate={leaveFromMore} onClose={closeMore} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { zIndex: 40 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    flex: 1,
    minWidth: 0,
    marginLeft: -spacing.sm,
  },
  hamburger: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandStack: {
    flex: 1,
    minWidth: 0,
  },
  logo: {
    height: 26,
    width: 118,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  metaInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 13,
  },
  divider: {
    width: 1,
    height: 10,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  drawerOverlay: { flex: 1, flexDirection: 'row' },
  drawerOverlayRight: { justifyContent: 'flex-end' },
  drawerBackdrop: StyleSheet.absoluteFill,
  drawer: {
    width: '80%',
    maxWidth: 320,
    height: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 16,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  drawerTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.5 },
  closeBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  searchBoxWrap: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  drawerList: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12 },
  drawerItemBorder: { borderTopWidth: StyleSheet.hairlineWidth },
  drawerItemText: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, opacity: 0.5 },
  drawerDivider: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1 },
  drawerFooter: { paddingTop: spacing.md },
  drawerEmoji: { fontSize: 15, lineHeight: 20 },
});
