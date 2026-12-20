import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/i18n';
import { articleShareUrls } from '@/lib/article';
import { openSafeUrl } from '@/lib/url';
import { spacing, useTheme } from '@/theme';

const BUTTON_SIZE = 40;
const COPIED_RESET_MS = 2500;

interface Props {
  url: string;
  title: string;
}

/**
 * Icon-only share bar under an article matching the web's `ShareButtons`:
 * Facebook, Instagram, X (Twitter), and Copy link.
 * Instagram has no web "share a link" URL, so it opens the native share sheet
 * (which lists Instagram when installed) and falls back to copying the link.
 */
export function ShareButtons({ url, title }: Props) {
  const t = useT();
  const { colors, dark } = useTheme();
  const [copied, setCopied] = useState<'link' | 'instagram' | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const shareUrls = articleShareUrls(url, title);

  const showCopied = (kind: 'link' | 'instagram') => {
    setCopied(kind);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(null), COPIED_RESET_MS);
  };

  const copy = async (kind: 'link' | 'instagram') => {
    try {
      await Clipboard.setStringAsync(url);
      showCopied(kind);
    } catch {
      // Clipboard unavailable — leave UI unchanged.
    }
  };

  const shareToInstagram = async () => {
    try {
      await Share.share({ title, message: `${title}\n${url}`, url });
    } catch {
      await copy('instagram');
    }
  };

  const statusText =
    copied === 'link' ? t('linkCopied') : copied === 'instagram' ? t('linkCopiedInstagram') : null;

  return (
    <View style={styles.container}>
      <AppText variant="label" tone="muted">
        {t('shareThisNews')}
      </AppText>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('shareOnFacebook')}
          onPress={() => {
            void openSafeUrl(shareUrls.facebook, 'system');
          }}
          style={({ pressed }) => [styles.circle, styles.facebook, pressed && styles.pressed]}>
          <FontAwesome6 name="facebook-f" size={18} color="#FFFFFF" />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('shareOnInstagram')}
          onPress={() => {
            void shareToInstagram();
          }}
          style={({ pressed }) => [styles.circle, styles.instagramClip, pressed && styles.pressed]}>
          <LinearGradient
            colors={['#F58529', '#DD2A7B', '#8134AF']}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientFill}>
            <FontAwesome6 name="instagram" size={20} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('shareOnTwitter')}
          onPress={() => {
            void openSafeUrl(shareUrls.twitter, 'system');
          }}
          style={({ pressed }) => [
            styles.circle,
            { backgroundColor: dark ? '#262626' : '#000000' },
            pressed && styles.pressed,
          ]}>
          <FontAwesome6 name="x-twitter" size={16} color="#FFFFFF" />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('copyLink')}
          onPress={() => {
            void copy('link');
          }}
          style={({ pressed }) => [
            styles.circle,
            styles.copyButton,
            { borderColor: colors.border, backgroundColor: pressed ? colors.surface : 'transparent' },
          ]}>
          <Ionicons name={copied === 'link' ? 'checkmark' : 'link-outline'} size={20} color={colors.text} />
        </Pressable>

        {statusText ? (
          <AppText variant="caption" tone="muted" accessibilityLiveRegion="polite">
            {statusText}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  circle: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facebook: { backgroundColor: '#1877F2' },
  instagramClip: { overflow: 'hidden' },
  gradientFill: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyButton: { borderWidth: 1 },
  pressed: { opacity: 0.85 },
});
