import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { spacing, useTheme } from '@/theme';
import { HomeHeader } from './HomeHeader';

/**
 * Shared header for pushed Stack screens: renders the full `HomeHeader` masthead
 * followed by a compact back/title/actions bar so navigation and article controls
 * (share, bookmark, text size) remain intact.
 */
export function AppStackHeader({
  title,
  canGoBack,
  onBack,
  right,
}: {
  title?: string;
  canGoBack: boolean;
  onBack: () => void;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  const showSubBar = canGoBack || Boolean(title) || Boolean(right);

  return (
    <View style={{ backgroundColor: colors.background }}>
      <HomeHeader />
      {showSubBar ? (
        <View style={[styles.subBar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
          <View style={styles.left}>
            {canGoBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={onBack}
                hitSlop={8}
                style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}>
                <Ionicons name="arrow-back" size={21} color={colors.text} />
              </Pressable>
            ) : null}
            {title ? (
              <AppText style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {title}
              </AppText>
            ) : null}
          </View>
          {right ? <View style={styles.right}>{right}</View> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  subBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -spacing.xs,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
});
