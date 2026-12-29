import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

/** Matches the web app's bordered "Continue with Google" button with the 4-color Google mark. */
export function GoogleSignInButton({ onPress, loading = false, disabled = false }: Props) {
  const t = useT();
  const { dark } = useTheme();
  const inactive = disabled || loading;

  const surface = dark ? '#171717' : '#FFFFFF';
  const pressedSurface = dark ? '#262626' : '#F5F5F5';
  const borderColor = dark ? '#404040' : '#D4D4D4';
  const pressedBorderColor = dark ? '#525252' : '#A3A3A3';
  const textColor = dark ? '#E5E5E5' : '#404040';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? pressedSurface : surface,
          borderColor: pressed ? pressedBorderColor : borderColor,
          opacity: inactive ? 0.6 : 1,
        },
      ]}>
      <View style={styles.content}>
        {loading ? <ActivityIndicator size="small" color={textColor} /> : <GoogleLogo />}
        <AppText variant="label" style={{ color: textColor }}>
          {loading ? t('signingIn') : t('continueWithGoogle')}
        </AppText>
      </View>
    </Pressable>
  );
}

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3h3.87c2.27-2.09 3.58-5.17 3.58-8.81Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1C3.25 21.3 7.31 24 12 24Z"
      />
      <Path fill="#FBBC05" d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.27a12 12 0 0 0 0 10.74l4-3.1Z" />
      <Path
        fill="#EA4335"
        d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.7 1.27 6.63l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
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
