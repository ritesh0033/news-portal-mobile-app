import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';

const TINTS = {
  rose: { lightBg: '#FFF1F2', lightFg: '#FB7185', darkBg: 'rgba(76, 5, 25, 0.45)', darkFg: 'rgba(253, 164, 175, 0.7)' },
  indigo: { lightBg: '#EEF2FF', lightFg: '#818CF8', darkBg: 'rgba(30, 27, 75, 0.45)', darkFg: 'rgba(165, 180, 252, 0.7)' },
  sky: { lightBg: '#F0F9FF', lightFg: '#0EA5E9', darkBg: 'rgba(8, 47, 73, 0.45)', darkFg: 'rgba(125, 211, 252, 0.7)' },
  amber: { lightBg: '#FFFBEB', lightFg: '#F59E0B', darkBg: 'rgba(69, 26, 3, 0.45)', darkFg: 'rgba(252, 211, 77, 0.7)' },
  emerald: { lightBg: '#ECFDF5', lightFg: '#10B981', darkBg: 'rgba(2, 44, 34, 0.45)', darkFg: 'rgba(110, 231, 183, 0.7)' },
  orange: { lightBg: '#FFF7ED', lightFg: '#FB923C', darkBg: 'rgba(67, 20, 7, 0.45)', darkFg: 'rgba(253, 186, 116, 0.7)' },
  violet: { lightBg: '#F5F3FF', lightFg: '#A78BFA', darkBg: 'rgba(46, 16, 101, 0.45)', darkFg: 'rgba(196, 181, 253, 0.7)' },
  teal: { lightBg: '#F0FDFA', lightFg: '#14B8A6', darkBg: 'rgba(4, 47, 46, 0.45)', darkFg: 'rgba(94, 234, 212, 0.7)' },
  cyan: { lightBg: '#ECFEFF', lightFg: '#06B6D4', darkBg: 'rgba(8, 51, 68, 0.45)', darkFg: 'rgba(103, 232, 249, 0.7)' },
  fuchsia: { lightBg: '#FDF4FF', lightFg: '#E879F9', darkBg: 'rgba(74, 4, 78, 0.45)', darkFg: 'rgba(240, 171, 252, 0.7)' },
  stone: { lightBg: '#F5F5F4', lightFg: '#A8A29E', darkBg: '#1C1917', darkFg: '#A8A29E' },
  neutral: { lightBg: '#F5F5F5', lightFg: '#A3A3A3', darkBg: '#171717', darkFg: '#737373' },
} as const;

const CATEGORY_TINT: Record<string, keyof typeof TINTS> = {
  politics: 'rose',
  rajniti: 'rose',
  national: 'indigo',
  world: 'sky',
  business: 'amber',
  health: 'emerald',
  sports: 'orange',
  khelkud: 'orange',
  technology: 'violet',
  education: 'teal',
  society: 'cyan',
  entertainment: 'fuchsia',
  editorial: 'stone',
  opinion: 'stone',
  blog: 'stone',
};

/** Stand-in for a missing cover image matching `frontend/src/components/news/CoverPlaceholder.tsx`. */
export function CoverPlaceholder({
  categorySlug,
  compact = false,
}: {
  categorySlug?: string;
  compact?: boolean;
}) {
  const { dark } = useTheme();
  const t = useT();
  const tint = TINTS[(categorySlug && CATEGORY_TINT[categorySlug]) || 'neutral'];
  const bg = dark ? tint.darkBg : tint.lightBg;
  const fg = dark ? tint.darkFg : tint.lightFg;

  return (
    <View style={[styles.wrap, { backgroundColor: bg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Ionicons name="newspaper-outline" size={compact ? 28 : 40} color={fg} />
      {!compact ? (
        <AppText style={[styles.label, { color: fg }]} numberOfLines={1}>
          {t('appName')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: -0.2,
    opacity: 0.85,
  },
});
