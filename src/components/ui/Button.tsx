import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  backgroundColor?: string;
  textColor?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  backgroundColor,
  textColor,
  loading = false,
  disabled = false,
  style,
}: Props) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const background =
    backgroundColor ?? (variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.surface : 'transparent');
  const textTone = variant === 'primary' ? 'inverse' : variant === 'ghost' ? 'primary' : 'default';
  const iconColor = textColor ?? (variant === 'primary' ? colors.primaryText : variant === 'ghost' ? colors.primary : colors.text);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: background, opacity: inactive ? 0.55 : pressed ? 0.8 : 1 },
        variant === 'secondary' && !backgroundColor && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={textColor ?? (variant === 'primary' ? colors.primaryText : colors.primary)} />
      ) : (
        <View style={styles.content}>
          {icon ? <Ionicons name={icon} size={18} color={iconColor} /> : null}
          <AppText variant="label" tone={textTone} style={textColor ? { color: textColor } : undefined}>
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
