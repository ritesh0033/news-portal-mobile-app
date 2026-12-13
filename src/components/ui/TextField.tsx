import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useT } from '@/i18n';
import { fontSize, radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';

interface Props extends TextInputProps {
  label?: string;
}

export function TextField({ label, style, secureTextEntry, ...rest }: Props) {
  const t = useT();
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(true);
  const isPassword = Boolean(secureTextEntry);

  const surfaceStyle = { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
      ) : null}
      {isPassword ? (
        <View style={[styles.passwordRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TextInput
            placeholderTextColor={colors.textFaint}
            secureTextEntry={hidden}
            style={[styles.passwordInput, { color: colors.text }, style]}
            {...rest}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('showPassword') : t('hidePassword')}
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={8}
            style={({ pressed }) => [styles.eyeBtn, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : (
        <TextInput
          placeholderTextColor={colors.textFaint}
          style={[styles.input, surfaceStyle, style]}
          {...rest}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
  },
  passwordRow: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    minHeight: 48,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    fontSize: fontSize.md,
  },
  eyeBtn: {
    paddingHorizontal: spacing.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
