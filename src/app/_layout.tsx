import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/api/query-client';
import { AppGate } from '@/components/app/AppGate';
import { AppStackHeader } from '@/components/layout/AppStackHeader';
import { DashboardBottomBar } from '@/components/layout/BottomTabBar';
import { pruneIfDue } from '@/db/maintenance';
import { runMigrations } from '@/db/migrations';
import { syncLocationTreeIfDue } from '@/features/locations/sync';
import { useSessionStore } from '@/stores/session.store';
import { AppThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export const unstable_settings = { anchor: '(tabs)' };

/** Startup work that must finish before the first screen: local DB schema + tokens. */
function useBootstrap(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await Promise.all([runMigrations(), useSessionStore.getState().hydrate()]);
        pruneIfDue().catch(() => undefined);
        // Background: copies the location tree into SQLite for the offline ward picker.
        syncLocationTreeIfDue().catch(() => undefined);
      } catch (error) {
        // The app still works online without its local cache; surface in dev only.
        if (__DEV__) console.warn('Bootstrap failed', error);
      } finally {
        if (!cancelled) setReady(true);
        SplashScreen.hideAsync().catch(() => undefined);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}

/** Feeds the app's palette into React Navigation (headers, tab bar, backgrounds). */
function NavigationTheme({ children }: { children: ReactNode }) {
  const { dark, colors } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {children}
    </ThemeProvider>
  );
}

/** Checks EAS Update on launch and when returning to the foreground; silently skips
 * in dev / Expo Go / offline so startup is never blocked. */
function useAutoUpdate() {
  const checkingRef = useRef(false);
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    const check = async () => {
      if (checkingRef.current) return;
      checkingRef.current = true;
      try {
        const result = await Updates.checkForUpdateAsync();
        if (!result.isAvailable) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (fetched.isNew) await Updates.reloadAsync();
      } catch {
        // Offline or update server unreachable — keep running the cached bundle.
      } finally {
        checkingRef.current = false;
      }
    };
    void check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  const ready = useBootstrap();
  const pathname = usePathname();
  useAutoUpdate();
  if (!ready) return null;

  const showDashboardBottomBar = pathname.startsWith('/admin') || pathname.startsWith('/newsroom');

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppThemeProvider>
            <NavigationTheme>
              <AppGate>
              <Stack
                screenOptions={{
                  headerBackButtonDisplayMode: 'minimal',
                  header: ({ back, options, navigation }) => (
                    <AppStackHeader
                      title={typeof options.title === 'string' ? options.title : undefined}
                      canGoBack={Boolean(back) || navigation.canGoBack()}
                      onBack={() => navigation.goBack()}
                      right={options.headerRight?.({ canGoBack: Boolean(back) || navigation.canGoBack() })}
                    />
                  ),
                }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="(onboarding)" options={{ headerShown: false, gestureEnabled: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
                <Stack.Screen name="news/[slug]/index" options={{ title: '' }} />
                <Stack.Screen name="news/[slug]/comments" options={{ title: '' }} />
                <Stack.Screen name="category/[slug]" options={{ title: '' }} />
                <Stack.Screen name="me/saved" options={{ title: '' }} />
                <Stack.Screen name="me/history" options={{ title: '' }} />
                <Stack.Screen name="more" options={{ title: '' }} />
                <Stack.Screen name="settings" options={{ title: '' }} />
                <Stack.Screen name="forex" options={{ title: '' }} />
                <Stack.Screen name="gold-silver" options={{ title: '' }} />
                <Stack.Screen name="date-converter" options={{ title: '' }} />
                <Stack.Screen name="vat-calculator" options={{ title: '' }} />
                <Stack.Screen name="emi-calculator" options={{ title: '' }} />
              </Stack>
              {showDashboardBottomBar ? <DashboardBottomBar /> : null}
              </AppGate>
            </NavigationTheme>
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
