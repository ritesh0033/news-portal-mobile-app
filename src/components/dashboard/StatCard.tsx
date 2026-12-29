import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing, useTheme } from '@/theme';

export type StatAccent = 'brand' | 'amber' | 'emerald' | 'red' | 'neutral';

interface Props {
  label: string;
  value: string | number;
  hint?: string;
  accent?: StatAccent;
  onPress?: () => void;
  active?: boolean;
  fullWidth?: boolean;
}

const LIGHT_ACCENTS: Record<StatAccent, { bg: string; border: string; text: string }> = {
  brand: { bg: 'rgba(187, 25, 25, 0.06)', border: 'rgba(187, 25, 25, 0.22)', text: '#B91C1C' },
  amber: { bg: '#FFFBEB', border: '#FDE68A', text: '#B45309' },
  emerald: { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' },
  red: { bg: '#FEF2F2', border: '#FECACA', text: '#B91C1C' },
  neutral: { bg: '#F5F5F4', border: '#E7E5E4', text: '#44403C' },
};

const DARK_ACCENTS: Record<StatAccent, { bg: string; border: string; text: string }> = {
  brand: { bg: 'rgba(239, 68, 68, 0.12)', border: 'rgba(239, 68, 68, 0.3)', text: '#F87171' },
  amber: { bg: 'rgba(120, 53, 15, 0.32)', border: '#78350F', text: '#FBBF24' },
  emerald: { bg: 'rgba(6, 78, 59, 0.32)', border: '#065F46', text: '#34D399' },
  red: { bg: 'rgba(127, 29, 29, 0.32)', border: '#7F1D1D', text: '#F87171' },
  neutral: { bg: '#1C1917', border: '#3A3532', text: '#D6D3D1' },
};

/** Mirrors the web dashboard's StatCard component. */
export function StatCard({ label, value, hint, accent = 'neutral', onPress, active = false, fullWidth = false }: Props) {
  const { dark, colors } = useTheme();
  const tone = (dark ? DARK_ACCENTS : LIGHT_ACCENTS)[accent];

  const cardStyle = [
    styles.card,
    fullWidth ? styles.fullWidth : styles.halfWidth,
    {
      backgroundColor: tone.bg,
      borderColor: active ? tone.text : tone.border,
      borderWidth: active ? 2 : 1,
    },
  ];

  const body = (
    <>
      <AppText variant="caption" style={[styles.label, { color: tone.text }]} numberOfLines={2}>
        {label}
      </AppText>
      <AppText variant="heading" style={{ color: colors.text }}>
        {String(value)}
      </AppText>
      {hint ? (
        <AppText variant="caption" style={[styles.hint, { color: tone.text }]} numberOfLines={2}>
          {hint}
        </AppText>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [...cardStyle, { opacity: pressed ? 0.8 : 1 }]}>
        {body}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{body}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  halfWidth: {
    flexBasis: '48%',
    flexGrow: 1,
  },
  fullWidth: {
    width: '100%',
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    opacity: 0.88,
  },
  hint: {
    opacity: 0.78,
  },
});
