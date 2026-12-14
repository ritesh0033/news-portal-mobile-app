import Ionicons from '@expo/vector-icons/Ionicons';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { spacing, useTheme } from '@/theme';

export type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

type IconName = keyof typeof Ionicons.glyphMap;

const TAB_ORDER = ['categories', 'index', 'calendar'] as const;

/**
 * Three-slot bottom bar:
 * - Left: News (categories)
 * - Center: circular Home button with home symbol
 * - Right: Calendar
 */
export function BottomTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const t = useT();
  const { colors, dark } = useTheme();

  const tabMeta: Record<(typeof TAB_ORDER)[number], { label: string; icon: IconName; activeIcon: IconName }> = {
    categories: { label: t('tabNews'), icon: 'newspaper-outline', activeIcon: 'newspaper' },
    index: { label: t('tabHome'), icon: 'home-outline', activeIcon: 'home' },
    calendar: { label: t('calendar'), icon: 'calendar-outline', activeIcon: 'calendar' },
  };

  const routesByName = new Map(state.routes.map((route, index) => [route.name, { route, index }]));
  const bottomPad = Math.max(insets.bottom, spacing.xs);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
        },
      ]}>
      {TAB_ORDER.map((name) => {
        const entry = routesByName.get(name);
        if (!entry) return null;

        const { route, index } = entry;
        const focused = state.index === index;
        const meta = tabMeta[name];
        const options = descriptors[route.key]?.options;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        if (name === 'index') {
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? meta.label}
              onPress={onPress}
              onLongPress={onLongPress}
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
              <AppText style={[styles.label, { color: focused ? colors.primary : colors.textFaint }]}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        }

        const tint = focused ? colors.primary : colors.textFaint;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={options?.tabBarAccessibilityLabel ?? meta.label}
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [styles.item, styles.sideItem, { opacity: pressed ? 0.75 : 1 }]}>
            <Ionicons name={focused ? meta.activeIcon : meta.icon} size={22} color={tint} />
            <AppText style={[styles.label, { color: tint }]}>{meta.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'visible',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
  },
  sideItem: {
    paddingTop: spacing.sm,
    gap: 2,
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
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    marginTop: 2,
  },
});
