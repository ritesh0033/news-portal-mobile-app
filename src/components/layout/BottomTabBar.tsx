import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type Tabs, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { playRadio, RADIO_NATIVE_MISSING_ERROR, stopRadio, toggleRadio } from '@/services/player/radio';
import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { type NewsSubTab, useNewsTabStore } from '@/stores/news-tab.store';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

export type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

type IconName = keyof typeof Ionicons.glyphMap;

export const TAB_ORDER = ['categories', 'radio', 'index', 'podcast', 'calendar', 'more'] as const;
export type FooterTabName = (typeof TAB_ORDER)[number];

export function RadioMiniPlayer() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const station = usePlayerStore((s) => s.station);
  const status = usePlayerStore((s) => s.status);
  const error = usePlayerStore((s) => s.error);

  if (!station || status === 'idle') return null;

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const statusLabel = isPlaying
    ? t('radioLive')
    : isLoading
      ? t('radioConnecting')
      : status === 'error'
        ? error === RADIO_NATIVE_MISSING_ERROR
          ? t('radioRebuildRequired')
          : t('radioStreamError')
        : t('radioPaused');

  return (
    <View style={[styles.miniBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <View style={styles.miniLeft}>
        <View style={[styles.miniDot, { backgroundColor: isPlaying ? colors.breaking : colors.textFaint }]} />
        <View style={styles.miniMeta}>
          <AppText variant="label" numberOfLines={1}>
            {pick(station.nameEn, station.nameNp, edition)}
          </AppText>
          <AppText variant="caption" tone={status === 'error' ? 'primary' : 'muted'} numberOfLines={1}>
            {statusLabel}
          </AppText>
        </View>
      </View>
      <View style={styles.miniControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? t('radioPause') : t('radioPlay')}
          onPress={() => {
            void toggleRadio(station);
          }}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, { opacity: pressed ? 0.6 : 1 }]}>
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color={colors.primary} />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('radioStop')}
          onPress={stopRadio}
          hitSlop={8}
          style={({ pressed }) => [styles.miniBtn, { opacity: pressed ? 0.6 : 1 }]}>
          <Ionicons name="close" size={20} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

export interface FooterTabBarProps {
  activeTab: FooterTabName | null;
  bottomInset: number;
  onPressTab: (name: FooterTabName) => void;
  onLongPressTab?: (name: FooterTabName) => void;
  accessibilityLabels?: Partial<Record<FooterTabName, string>>;
  testID?: string;
}

/**
 * Shared six-slot bottom navigation footer (News, Radio, Home, Podcast,
 * Calendar, More) with the docked live radio mini-player above it.
 */
export function FooterTabBar({
  activeTab,
  bottomInset,
  onPressTab,
  onLongPressTab,
  accessibilityLabels,
  testID,
}: FooterTabBarProps) {
  const t = useT();
  const { colors, dark } = useTheme();
  const radioStatus = usePlayerStore((s) => s.status);
  const bottomPad = Math.max(bottomInset, spacing.xs);

  const tabMeta: Record<FooterTabName, { label: string; icon: IconName; activeIcon: IconName }> = {
    categories: { label: t('tabNews'), icon: 'newspaper-outline', activeIcon: 'newspaper' },
    radio: { label: t('tabRadio'), icon: 'radio-outline', activeIcon: 'radio' },
    index: { label: t('tabHome'), icon: 'home-outline', activeIcon: 'home' },
    podcast: { label: t('mediaPodcast'), icon: 'mic-outline', activeIcon: 'mic' },
    calendar: { label: t('calendar'), icon: 'calendar-outline', activeIcon: 'calendar' },
    more: { label: t('tabMore'), icon: 'grid-outline', activeIcon: 'grid' },
  };

  return (
    <View
      testID={testID}
      style={[
        styles.wrap,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
        },
      ]}>
      <RadioMiniPlayer />

      <View style={styles.bar}>
        {TAB_ORDER.map((name) => {
          const focused = activeTab === name;
          const meta = tabMeta[name];
          const label = accessibilityLabels?.[name] ?? meta.label;

          if (name === 'index') {
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={label}
                onPress={() => onPressTab(name)}
                onLongPress={onLongPressTab ? () => onLongPressTab(name) : undefined}
                style={({ pressed }) => [styles.item, { opacity: pressed ? 0.85 : 1 }]}>
                <View
                  style={[
                    styles.homeCircle,
                    {
                      backgroundColor: focused ? colors.brand : colors.surfaceRaised,
                      borderColor: focused ? colors.background : colors.brand,
                      borderWidth: focused ? 3 : 2,
                      shadowOpacity: dark ? 0.35 : 0.16,
                    },
                  ]}>
                  <Ionicons
                    name={focused ? meta.activeIcon : meta.icon}
                    size={24}
                    color={focused ? '#FFFFFF' : colors.brand}
                  />
                </View>
                <AppText style={[styles.label, { color: focused ? colors.primary : colors.textFaint }]} numberOfLines={1}>
                  {meta.label}
                </AppText>
              </Pressable>
            );
          }

          const tint = focused ? colors.primary : colors.textFaint;
          const showLiveDot = name === 'radio' && radioStatus === 'playing';
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={label}
              onPress={() => onPressTab(name)}
              onLongPress={onLongPressTab ? () => onLongPressTab(name) : undefined}
              style={({ pressed }) => [styles.item, styles.sideItem, { opacity: pressed ? 0.75 : 1 }]}>
              <View style={styles.iconWrap}>
                {name === 'radio' ? (
                  <MaterialCommunityIcons name="radio" size={22} color={tint} />
                ) : (
                  <Ionicons name={focused ? meta.activeIcon : meta.icon} size={22} color={tint} />
                )}
                {showLiveDot ? <View style={[styles.tabLiveDot, { backgroundColor: colors.breaking }]} /> : null}
              </View>
              <AppText style={[styles.label, { color: tint }]} numberOfLines={1}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export interface SubTabFooterItem<K extends string = string> {
  key: K;
  label: string;
  icon: IconName;
  activeIcon: IconName;
  radioIcon?: boolean;
}

export interface SubTabFooterBarProps<K extends string = string> {
  items: SubTabFooterItem<K>[];
  activeKey: K;
  bottomInset: number;
  onSelect: (key: K) => void;
  onPressHome?: () => void;
  trailing?: {
    label: string;
    icon: IconName;
    onPress: () => void;
  };
  testID?: string;
}

/**
 * Contextual sub-tab bottom footer (Home | filters... | optional trailing shortcut)
 * shared by the News tab and the Podcast/Media screen, with the live radio mini-player above it.
 */
export function SubTabFooterBar<K extends string = string>({
  items,
  activeKey,
  bottomInset,
  onSelect,
  onPressHome,
  trailing,
  testID,
}: SubTabFooterBarProps<K>) {
  const t = useT();
  const { colors } = useTheme();
  const radioStatus = usePlayerStore((s) => s.status);
  const bottomPad = Math.max(bottomInset, spacing.xs);

  return (
    <View
      testID={testID}
      style={[
        styles.wrap,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
        },
      ]}>
      <RadioMiniPlayer />

      <View style={styles.newsBar}>
        {onPressHome ? (
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel={t('tabHome')}
            onPress={onPressHome}
            hitSlop={6}
            style={({ pressed }) => [styles.newsItem, styles.sideItem, { opacity: pressed ? 0.75 : 1 }]}>
            <View style={styles.iconWrap}>
              <Ionicons name="home-outline" size={22} color={colors.textFaint} />
            </View>
            <AppText style={[styles.label, { color: colors.textFaint }]} numberOfLines={1}>
              {t('tabHome')}
            </AppText>
          </Pressable>
        ) : null}

        {items.map((item) => {
          const focused = activeKey === item.key;
          const tint = focused ? colors.primary : colors.textFaint;
          const showLiveDot = Boolean(item.radioIcon && radioStatus === 'playing');
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={item.label}
              onPress={() => onSelect(item.key)}
              hitSlop={6}
              style={({ pressed }) => [styles.newsItem, styles.sideItem, { opacity: pressed ? 0.75 : 1 }]}>
              <View style={styles.iconWrap}>
                {item.radioIcon ? (
                  <MaterialCommunityIcons name="radio" size={22} color={tint} />
                ) : (
                  <Ionicons name={focused ? item.activeIcon : item.icon} size={22} color={tint} />
                )}
                {showLiveDot ? <View style={[styles.tabLiveDot, { backgroundColor: colors.breaking }]} /> : null}
              </View>
              <AppText style={[styles.label, { color: tint }]} numberOfLines={1}>
                {item.label}
              </AppText>
            </Pressable>
          );
        })}

        {trailing ? (
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel={trailing.label}
            onPress={trailing.onPress}
            hitSlop={6}
            style={({ pressed }) => [styles.newsItem, styles.sideItem, { opacity: pressed ? 0.75 : 1 }]}>
            <View style={styles.iconWrap}>
              <Ionicons name={trailing.icon} size={22} color={colors.textFaint} />
            </View>
            <AppText style={[styles.label, { color: colors.textFaint }]} numberOfLines={1}>
              {trailing.label}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Six-slot bottom bar (News, Radio, Home, Podcast, Calendar, More)
 * and a docked live radio mini-player above it.
 */
export function BottomTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const t = useT();
  const router = useRouter();
  const radioStatus = usePlayerStore((s) => s.status);
  const activeSubTab = useNewsTabStore((s) => s.activeSubTab);
  const setActiveSubTab = useNewsTabStore((s) => s.setActiveSubTab);

  const routesByName = new Map(state.routes.map((route, index) => [route.name, { route, index }]));
  const activeRouteName = state.routes[state.index]?.name;

  if (activeRouteName === 'categories') {
    const homeEntry = routesByName.get('index');
    const newsItems: SubTabFooterItem<NewsSubTab>[] = [
      { key: 'all', label: t('statusAll'), icon: 'newspaper-outline', activeIcon: 'newspaper' },
      { key: 'latest', label: t('newsTabLatest'), icon: 'flash-outline', activeIcon: 'flash' },
      { key: 'international', label: t('newsTabInternational'), icon: 'globe-outline', activeIcon: 'globe' },
      { key: 'trending', label: t('newsTabTrending'), icon: 'trending-up-outline', activeIcon: 'trending-up' },
    ];

    return (
      <SubTabFooterBar
        items={newsItems}
        activeKey={activeSubTab}
        bottomInset={insets.bottom}
        onSelect={setActiveSubTab}
        onPressHome={
          homeEntry
            ? () => {
                setActiveSubTab('all');
                navigateToTab(homeEntry.route.key);
              }
            : undefined
        }
        trailing={{
          label: t('mediaPodcast'),
          icon: 'mic-outline',
          onPress: () => router.push('/media'),
        }}
      />
    );
  }

  const activeTab: FooterTabName | null = TAB_ORDER.includes(activeRouteName as FooterTabName)
    ? (activeRouteName as FooterTabName)
    : null;

  const accessibilityLabels: Partial<Record<FooterTabName, string>> = {};
  for (const name of TAB_ORDER) {
    const entry = routesByName.get(name);
    if (entry) {
      const label = descriptors[entry.route.key]?.options?.tabBarAccessibilityLabel;
      if (label) accessibilityLabels[name] = label;
    }
  }

  return (
    <FooterTabBar
      activeTab={activeTab}
      bottomInset={insets.bottom}
      accessibilityLabels={accessibilityLabels}
      onPressTab={(name) => {
        if (name === 'podcast') {
          router.push('/media');
          return;
        }
        const entry = routesByName.get(name);
        if (!entry) return;
        const { route, index } = entry;
        const focused = state.index === index;
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        if (!focused && !event.defaultPrevented) {
          navigateToTab(route.key);
        }
        if (name === 'categories') {
          setActiveSubTab('all');
        }
        if (name === 'radio' && radioStatus === 'idle') {
          void playRadio(CHANDRASURYA_RADIO);
        }
      }}
      onLongPressTab={(name) => {
        const entry = routesByName.get(name);
        if (!entry) return;
        emitter.emit({
          type: 'tabLongPress',
          target: entry.route.key,
        });
      }}
    />
  );
}

/**
 * Pinned six-slot bottom navigation bar (News, Radio, Home, Podcast, Calendar, More)
 * for stack routes outside `(tabs)` such as the admin and newsroom dashboards.
 */
export function DashboardBottomBar() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const radioStatus = usePlayerStore((s) => s.status);
  const setActiveSubTab = useNewsTabStore((s) => s.setActiveSubTab);

  return (
    <FooterTabBar
      activeTab={null}
      bottomInset={insets.bottom}
      onPressTab={(name) => {
        if (name === 'index') {
          router.replace('/(tabs)');
          return;
        }
        if (name === 'categories') {
          setActiveSubTab('all');
          router.push('/(tabs)/categories');
          return;
        }
        if (name === 'radio') {
          router.push('/(tabs)/radio');
          if (radioStatus === 'idle') void playRadio(CHANDRASURYA_RADIO);
          return;
        }
        if (name === 'podcast') {
          router.push('/media');
          return;
        }
        if (name === 'calendar') {
          router.push('/(tabs)/calendar');
          return;
        }
        if (name === 'more') {
          router.push('/(tabs)/more');
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'visible',
    zIndex: 10,
  },
  miniBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  miniLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  miniDot: { width: 8, height: 8, borderRadius: 4 },
  miniMeta: { flex: 1 },
  miniControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  miniBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    overflow: 'visible',
  },
  newsBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  newsItem: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
    flexShrink: 0,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
    paddingHorizontal: 1,
  },
  sideItem: {
    paddingTop: spacing.sm,
    gap: 2,
  },
  iconWrap: {
    position: 'relative',
  },
  tabLiveDot: {
    position: 'absolute',
    top: -1,
    right: -4,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  homeCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: -20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 5,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600',
    marginTop: 2,
  },
});
