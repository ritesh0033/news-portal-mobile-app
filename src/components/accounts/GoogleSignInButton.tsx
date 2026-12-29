import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { radius, spacing, useTheme } from '@/theme';

const GOOGLE_LOGO = require('../../../assets/images/google-logo.png');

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
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <Image
            source={GOOGLE_LOGO}
            style={styles.logo}
            contentFit="contain"
            accessible={false}
            importantForAccessibility="no"
          />
        )}
        <AppText variant="label" style={{ color: textColor }}>
          {loading ? t('signingIn') : t('continueWithGoogle')}
        </AppText>
      </View>
    </Pressable>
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
  logo: {
    width: 20,
    height: 20,
  },
});
