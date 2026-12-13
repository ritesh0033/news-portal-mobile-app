import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandGradientBar } from '@/components/layout/BrandGradientBar';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useReaderPlace } from '@/features/locations/hooks';
import { translate } from '@/i18n';
import type { Edition } from '@/lib/edition';
import {
  formatBsDate,
  formatHeaderAdDate,
  formatHeaderClock,
  getTodayBs,
  pick,
  temperatureLabel,
  weatherLabel,
} from '@/lib/format';
import { usePreferencesStore } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

const BG_LIGHT = require('../../../assets/images/edition-bg.jpg');
const BG_DARK = require('../../../assets/images/edition-bg-dark.jpg');
const LOGO_LIGHT = require('../../../assets/images/logo-national-press.png');
const LOGO_DARK = require('../../../assets/images/logo-national-press-dark.png');

type IconName = keyof typeof Ionicons.glyphMap;

const OPTIONS: { value: Edition; badge: string; title: string; subtitle: string }[] = [
  { value: 'ne', badge: 'ने', title: 'नेपाली', subtitle: 'नेपाली संस्करण' },
  { value: 'en', badge: 'En', title: 'English', subtitle: 'English edition' },
];

/** Suggest Nepali unless the phone is set to English with no Nepali locale. */
function suggestedEdition(): Edition {
  const codes = getLocales().map((l) => l.languageCode);
  return codes.includes('ne') || !codes.includes('en') ? 'ne' : 'en';
}

function weatherIcon(code: number, isDay: boolean): IconName {
  if (code === 0) return isDay ? 'sunny-outline' : 'moon-outline';
  if (code >= 1 && code <= 3) return isDay ? 'partly-sunny-outline' : 'cloudy-night-outline';
  if (code === 45 || code === 48) return 'cloudy-outline';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy-outline';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow-outline';
  if (code >= 95) return 'thunderstorm-outline';
  return 'partly-sunny-outline';
}

export default function EditionScreen() {
  const router = useRouter();
  const { dark, colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const setEdition = usePreferencesStore((s) => s.setEdition);
  const completeOnboarding = usePreferencesStore((s) => s.completeOnboarding);
  const [choice, setChoice] = useState<Edition>(() => usePreferencesStore.getState().edition ?? suggestedEdition());
  const { place } = useReaderPlace();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const isWide = width >= 560;
  const isCompact = height < 680;

  const dateLabel = choice === 'ne' ? formatBsDate(getTodayBs(), 'ne') : formatHeaderAdDate(now);
  const clock = formatHeaderClock(now, choice);
  const placeName = place ? pick(place.nameEn, place.name, choice) : '';
  const tempText = place?.weather ? temperatureLabel(place.weather.temperatureC, choice) : null;
  const conditionText = place?.weather ? weatherLabel(place.weather.weatherCode, choice) : null;
  const hasPlaceOrWeather = Boolean(placeName || tempText);

  const next = () => {
    setEdition(choice);
    completeOnboarding();
    router.replace('/');
  };

  const panelBg = dark ? 'rgba(24, 21, 19, 0.90)' : 'rgba(255, 255, 255, 0.92)';
  const metaStripBg = dark ? 'rgba(24, 21, 19, 0.80)' : 'rgba(255, 255, 255, 0.84)';
  const panelBorder = dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(28, 25, 23, 0.08)';
  const logoPillBg = dark ? 'rgba(24, 21, 19, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const optionIdleBg = dark ? 'rgba(41, 37, 36, 0.78)' : 'rgba(250, 250, 249, 0.92)';
  const optionActiveBg = dark ? 'rgba(187, 25, 25, 0.18)' : 'rgba(185, 28, 28, 0.06)';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <Image source={dark ? BG_DARK : BG_LIGHT} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: dark ? 'rgba(12, 10, 9, 0.24)' : 'rgba(255, 248, 240, 0.14)' },
        ]}
      />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isWide ? spacing.xxl : spacing.lg,
              paddingTop: isCompact ? spacing.md : spacing.xl,
              paddingBottom: isCompact ? spacing.lg : spacing.xl,
            },
          ]}>
          <View style={[styles.container, { maxWidth: isWide ? 640 : 480 }]}>
            <View style={[styles.hero, { marginTop: isCompact ? spacing.md : Math.min(56, Math.round(height * 0.06)) }]}>
              <View
                style={[
                  styles.logoPill,
                  {
                    backgroundColor: logoPillBg,
                    borderColor: panelBorder,
                    paddingHorizontal: isCompact ? spacing.md : spacing.lg,
                    paddingVertical: isCompact ? spacing.sm : spacing.md - 2,
                  },
                ]}>
                <Image
                  source={dark ? LOGO_DARK : LOGO_LIGHT}
                  style={isCompact ? styles.logoCompact : styles.logo}
                  contentFit="contain"
                />
              </View>
            </View>

            <View style={[styles.bottomStack, { marginTop: isCompact ? spacing.md : spacing.xl }]}>
              <View
                style={[
                  styles.metaStrip,
                  {
                    backgroundColor: metaStripBg,
                    borderColor: panelBorder,
                    paddingHorizontal: isCompact ? spacing.md : spacing.lg,
                    paddingVertical: isCompact ? spacing.sm : spacing.md - 2,
                  },
                ]}>
                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                    <AppText variant="caption" style={styles.metaTextStrong} numberOfLines={1}>
                      {dateLabel}
                    </AppText>
                  </View>

                  <View style={styles.metaItem}>
                    <Ionicons
                      name={clock.isDay ? 'sunny-outline' : 'moon-outline'}
                      size={15}
                      color={clock.isDay ? colors.accent : colors.indigo}
                    />
                    <AppText variant="caption" tone="muted" style={styles.metaText} numberOfLines={1}>
                      {clock.time}
                    </AppText>
                  </View>
                </View>

                {hasPlaceOrWeather ? (
                  <>
                    <View style={[styles.metaDivider, { backgroundColor: panelBorder }]} />
                    <View style={styles.metaRow}>
                      {placeName ? (
                        <View style={[styles.metaItem, styles.metaItemShrink]}>
                          <Ionicons name="location-outline" size={15} color={colors.primary} />
                          <AppText variant="caption" style={styles.metaTextStrong} numberOfLines={1}>
                            {placeName}
                          </AppText>
                        </View>
                      ) : (
                        <View />
                      )}

                      {tempText && place?.weather ? (
                        <View style={styles.metaItem}>
                          <Ionicons
                            name={weatherIcon(place.weather.weatherCode, clock.isDay)}
                            size={15}
                            color={colors.primary}
                          />
                          <AppText variant="caption" tone="muted" style={styles.metaText} numberOfLines={1}>
                            {conditionText ? `${tempText} · ${conditionText}` : tempText}
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                  </>
                ) : null}
              </View>

              <View
                style={[
                  styles.panel,
                  {
                    backgroundColor: panelBg,
                    borderColor: panelBorder,
                  },
                ]}>
                <BrandGradientBar height={4} />

                <View
                  style={[
                    styles.panelBody,
                    {
                      padding: isCompact ? spacing.lg : spacing.xl,
                      gap: isCompact ? spacing.md : spacing.lg,
                    },
                  ]}>
                  <View style={styles.headerText}>
                    <AppText variant="heading">{translate(choice, 'chooseEdition')}</AppText>
                    <AppText variant="body" tone="muted">
                      {translate(choice, 'chooseEditionHint')}
                    </AppText>
                  </View>

                  <View style={[styles.options, isWide && styles.optionsRow]}>
                    {OPTIONS.map((option) => {
                      const active = option.value === choice;
                      return (
                        <Pressable
                          key={option.value}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: active }}
                          onPress={() => setChoice(option.value)}
                          style={({ pressed }) => [
                            styles.option,
                            isWide && styles.optionFlex,
                            {
                              padding: isCompact ? spacing.md : spacing.lg,
                              borderColor: active ? colors.primary : colors.border,
                              backgroundColor: active ? optionActiveBg : optionIdleBg,
                              opacity: pressed ? 0.88 : 1,
                            },
                          ]}>
                          <View
                            style={[
                              styles.badge,
                              {
                                backgroundColor: active ? colors.primary : colors.brandSoft,
                                borderColor: active ? colors.primary : colors.brandBorder,
                              },
                            ]}>
                            <AppText
                              variant="subheading"
                              style={{ color: active ? colors.primaryText : colors.primary, fontWeight: '700' }}>
                              {option.badge}
                            </AppText>
                          </View>

                          <View style={styles.optionText}>
                            <AppText variant="subheading" style={styles.optionTitle}>
                              {option.title}
                            </AppText>
                            <AppText variant="caption" tone="muted">
                              {option.subtitle}
                            </AppText>
                          </View>

                          <Ionicons
                            name={active ? 'checkmark-circle' : 'ellipse-outline'}
                            size={24}
                            color={active ? colors.primary : colors.textFaint}
                          />
                        </Pressable>
                      );
                    })}
                  </View>

                  <Button title={translate(choice, 'continue')} onPress={next} style={styles.continueBtn} />
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  container: {
    width: '100%',
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
  },
  logoPill: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  logo: {
    width: 170,
    height: 36,
  },
  logoCompact: {
    width: 148,
    height: 30,
  },
  bottomStack: {
    gap: spacing.md,
  },
  metaStrip: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  metaItemShrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  metaTextStrong: {
    fontWeight: '600',
  },
  metaText: {
    fontWeight: '500',
  },
  metaDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  panel: {
    borderRadius: radius.lg + 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  panelBody: {},
  headerText: {
    gap: spacing.xs,
  },
  options: {
    gap: spacing.md,
  },
  optionsRow: {
    flexDirection: 'row',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md + 2,
    borderWidth: 2,
  },
  optionFlex: {
    flex: 1,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  optionTitle: {
    fontWeight: '700',
  },
  continueBtn: {
    marginTop: spacing.xs,
    borderRadius: radius.md + 2,
  },
});
