import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useCapabilities, useLogout, useMe } from '@/features/accounts/hooks';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useReaderPlace } from '@/features/locations/hooks';
import { useCategories } from '@/features/news/hooks';
import { orderBySections } from '@/features/news/ranking';
import { useT } from '@/i18n';
import {
  formatBsDate,
  formatHeaderAdDate,
  formatHeaderClock,
  getTodayBs,
  pick,
  temperatureLabel,
} from '@/lib/format';
import { useEdition, usePreferencesStore } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { radius, spacing, useTheme } from '@/theme';
import { BrandGradientBar } from './BrandGradientBar';

const LOGO_LIGHT = require('../../../assets/images/logo-national-press.png');
const LOGO_DARK = require('../../../assets/images/logo-national-press-dark.png');

/**
 * Web-parity mobile masthead header matching `frontend/src/components/layout/Header.tsx` (< lg):
 * - Top 6px brand→accent gradient strip
 * - Hamburger trigger + Logo + stacked Date / Clock / Weather on the left
 * - Language toggle pill + Log in / Account pill on the right
 * - Bottom 4px accent→brand gradient strip
 */
export function HomeHeader() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useT();
  const edition = useEdition();
  const setEdition = usePreferencesStore((s) => s.setEdition);
  const { dark, colors } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const me = useMe();
  const caps = useCapabilities();
  const logout = useLogout();
  const { data: company } = useCompanyDetails();
  const { data: categories } = useCategories();
  const { place, permission, requestPreciseLocation } = useReaderPlace();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const logoSource = dark
    ? (company?.logo_dark ?? company?.logo ?? LOGO_DARK)
    : (company?.logo ?? LOGO_LIGHT);

  const dateLabel = edition === 'ne' ? formatBsDate(getTodayBs(), 'ne') : formatHeaderAdDate(now);
  const clock = formatHeaderClock(now, edition);
  const tempText = place?.weather ? temperatureLabel(place.weather.temperatureC, edition) : null;

  const targetEdition = edition === 'en' ? 'ne' : 'en';

  const visibleCategories = orderBySections(categories ?? []).filter((c) => c.show_in_menu);

  const activeUser = me.data;
  const displayName = activeUser ? pick(activeUser.full_name, activeUser.full_name_np, edition) || activeUser.email : t('myAccount');
  const avatarUrl = activeUser?.avatar ?? null;

  const onWeatherPress = async () => {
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

              <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                {clock.isDay ? '☀️' : '🌙'} {clock.time}
              </AppText>

              {tempText ? (
                <>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <Pressable accessibilityRole="button" onPress={onWeatherPress}>
                    <AppText style={[styles.metaText, { color: colors.textMuted }]} numberOfLines={1}>
                      🌤 {tempText}
                    </AppText>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        </View>

        {/* Right group: Log in / Account */}
        <View style={styles.rightGroup}>
          {signedIn ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={displayName}
              onPress={() => setAccountOpen(true)}
              style={({ pressed }) => [
                styles.accountPill,
                { borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
              ]}>
              {avatarUrl ? (
                <Image source={avatarUrl} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback, { backgroundColor: colors.brand }]}>
                  <AppText style={styles.avatarInitial}>{displayName.charAt(0).toUpperCase()}</AppText>
                </View>
              )}
              <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(auth)/login')}
              style={({ pressed }) => [
                styles.pill,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}>
              <AppText style={[styles.pillText, { color: colors.text }]}>{t('logIn')}</AppText>
            </Pressable>
          )}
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

      {/* Account Menu Modal (mirrors frontend/src/components/layout/AccountMenu.tsx) */}
      <Modal visible={accountOpen} transparent animationType="fade" onRequestClose={() => setAccountOpen(false)}>
        <Pressable style={styles.accountOverlay} onPress={() => setAccountOpen(false)}>
          <View
            style={[
              styles.accountMenu,
              {
                top: insets.top + 56,
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}>
            <View style={[styles.accountHeader, { borderBottomColor: colors.border }]}>
              <AppText variant="label" numberOfLines={1}>
                {displayName}
              </AppText>
              {activeUser?.email ? (
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {activeUser.email}
                </AppText>
              ) : null}
            </View>
            {caps.canWrite ? (
              <Pressable
                onPress={() => {
                  setAccountOpen(false);
                  router.push('/(tabs)/newsroom');
                }}
                style={styles.accountItem}>
                <AppText variant="label" style={{ color: colors.brand }}>
                  {t('tabNewsroom')}
                </AppText>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                setAccountOpen(false);
                router.push('/me/saved');
              }}
              style={styles.accountItem}>
              <AppText variant="body">{t('savedArticles')}</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setAccountOpen(false);
                router.push('/me/notifications');
              }}
              style={styles.accountItem}>
              <AppText variant="body">{t('notifications')}</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setAccountOpen(false);
                router.push('/settings');
              }}
              style={styles.accountItem}>
              <AppText variant="body">{t('settings')}</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setAccountOpen(false);
                logout.mutate();
              }}
              style={[styles.accountItem, styles.accountLogout, { borderTopColor: colors.border }]}>
              <AppText variant="body" style={{ color: colors.breaking }}>
                {t('signOut')}
              </AppText>
            </Pressable>
          </View>
        </Pressable>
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
  pill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 3,
    paddingRight: 7,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  drawerOverlay: { flex: 1, flexDirection: 'row' },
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
  accountOverlay: { flex: 1 },
  accountMenu: {
    position: 'absolute',
    right: spacing.lg,
    width: 210,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 10,
  },
  accountHeader: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  accountItem: { paddingHorizontal: spacing.lg, paddingVertical: 11 },
  accountLogout: { borderTopWidth: StyleSheet.hairlineWidth },
});
