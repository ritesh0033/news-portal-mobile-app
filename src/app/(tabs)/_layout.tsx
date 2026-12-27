import { Redirect, Tabs } from 'expo-router';
import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { HomeHeader } from '@/components/layout/HomeHeader';
import { useT } from '@/i18n';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  const onboardingDone = usePreferencesStore((s) => s.onboardingDone);

  if (!onboardingDone) return <Redirect href="/(onboarding)/edition" />;

  return (
    <Tabs
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        header: () => <HomeHeader />,
      }}>
      <Tabs.Screen name="categories" options={{ title: t('tabNews') }} />
      <Tabs.Screen name="radio" options={{ title: t('tabRadio') }} />
      <Tabs.Screen name="index" options={{ title: t('tabHome') }} />
      <Tabs.Screen name="calendar" options={{ title: t('calendar') }} />
      <Tabs.Screen name="more" options={{ title: t('tabMore') }} />
      {/* Hidden from the bottom bar; still reachable from the header search box and More drawer. */}
      <Tabs.Screen name="search" options={{ title: t('tabSearch'), href: null }} />
      <Tabs.Screen name="newsroom" options={{ title: t('tabNewsroom'), href: null }} />
    </Tabs>
  );
}
