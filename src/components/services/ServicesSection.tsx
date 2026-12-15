import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type Href, useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { playRadio } from '@/services/player/radio';
import { CHANDRASURYA_RADIO, usePlayerStore } from '@/stores/player.store';
import { radius, spacing, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface ServiceTile {
  key: string;
  route?: Href;
  onPress?: () => void;
  title: string;
  icon: IconName;
  radioIcon?: boolean;
  tint: string;
  softBg: string;
  active?: boolean;
  loading?: boolean;
}

function ServiceCard({ item }: { item: ServiceTile }) {
  const { colors } = useTheme();
  const router = useRouter();

  const handlePress = () => {
    if (item.onPress) item.onPress();
    else if (item.route) router.push(item.route);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      accessibilityState={item.active ? { selected: true } : undefined}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: item.active ? item.softBg : colors.surface,
          borderColor: item.active ? item.tint : colors.border,
          opacity: pressed ? 0.78 : 1,
        },
      ]}>
      <View style={[styles.logoCircle, { backgroundColor: item.softBg, borderColor: item.tint }]}>
        {item.loading ? (
          <ActivityIndicator size="small" color={item.tint} />
        ) : item.radioIcon ? (
          <MaterialCommunityIcons name="radio" size={18} color={item.tint} />
        ) : (
          <Ionicons name={item.icon} size={17} color={item.tint} />
        )}
      </View>
      <AppText
        variant="caption"
        style={[styles.title, item.active ? { color: item.tint } : undefined]}
        numberOfLines={2}>
        {item.title}
      </AppText>
    </Pressable>
  );
}

/**
 * Compact Services grid rendered directly below the homepage banner stories:
 * minimized service logos + titles only. Clicking Chandrasurya plays the live stream directly.
 */
export function ServicesSection() {
  const t = useT();
  const router = useRouter();
  const { dark, colors } = useTheme();
  const activeStationId = usePlayerStore((s) => s.station?.id);
  const radioStatus = usePlayerStore((s) => s.status);

  const isChandrasuryaActive =
    activeStationId === CHANDRASURYA_RADIO.id && (radioStatus === 'playing' || radioStatus === 'loading');
  const isChandrasuryaLoading = activeStationId === CHANDRASURYA_RADIO.id && radioStatus === 'loading';

  const topRow: ServiceTile[] = [
    {
      key: 'forex',
      route: '/forex',
      title: t('serviceForex'),
      icon: 'cash-outline',
      tint: dark ? '#34D399' : '#047857',
      softBg: dark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(4, 120, 87, 0.10)',
    },
    {
      key: 'gold',
      route: '/gold-silver',
      title: t('serviceGold'),
      icon: 'diamond-outline',
      tint: dark ? '#FBBF24' : '#B45309',
      softBg: dark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(217, 119, 6, 0.12)',
    },
    {
      key: 'date-converter',
      route: '/date-converter',
      title: t('serviceDateConverter'),
      icon: 'calendar-outline',
      tint: colors.brand,
      softBg: colors.brandSoft,
    },
  ];

  const bottomRow: ServiceTile[] = [
    {
      key: 'vat',
      route: '/vat-calculator',
      title: t('serviceVat'),
      icon: 'receipt-outline',
      tint: dark ? '#38BDF8' : '#0369A1',
      softBg: dark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(3, 105, 161, 0.10)',
    },
    {
      key: 'emi',
      route: '/emi-calculator',
      title: t('serviceEmi'),
      icon: 'calculator-outline',
      tint: colors.indigo,
      softBg: dark ? 'rgba(129, 140, 248, 0.14)' : 'rgba(79, 70, 229, 0.10)',
    },
    {
      key: 'radio',
      title: t('serviceRadio'),
      icon: isChandrasuryaActive ? 'pause' : 'radio-outline',
      radioIcon: !isChandrasuryaActive,
      tint: colors.breaking,
      softBg: colors.brandSoft,
      active: isChandrasuryaActive,
      loading: isChandrasuryaLoading,
      onPress: () => {
        if (!isChandrasuryaActive) {
          void playRadio(CHANDRASURYA_RADIO);
        }
        router.push('/(tabs)/radio');
      },
    },
  ];

  return (
    <View style={styles.section}>
      <View style={[styles.headerBar, { borderBottomColor: colors.brand }]}>
        <AppText style={styles.heading} numberOfLines={1}>
          {t('services').toUpperCase()}
        </AppText>
      </View>

      <View style={styles.grid}>
        <View style={styles.row}>
          {topRow.map((item) => (
            <ServiceCard key={item.key} item={item} />
          ))}
        </View>
        <View style={styles.row}>
          {bottomRow.map((item) => (
            <ServiceCard key={item.key} item={item} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    paddingBottom: spacing.xs,
    marginBottom: spacing.sm,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
    lineHeight: 22,
  },
  grid: {
    gap: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 15,
    textAlign: 'center',
  },
});
