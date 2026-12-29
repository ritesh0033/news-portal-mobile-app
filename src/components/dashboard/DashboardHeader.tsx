import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  title: string;
  subtitle?: string;
  badge?: string;
  badgeNode?: ReactNode;
  name: string;
  photo?: string | null;
  right?: ReactNode;
}

/** Mirrors the web dashboard sub-header (avatar/initial, title, badge, name, coverage). */
export function DashboardHeader({ title, subtitle, badge, badgeNode, name, photo, right }: Props) {
  const { colors, dark } = useTheme();
  const initial = (name.trim().charAt(0) || '?').toUpperCase();

  return (
    <View style={[styles.bar, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      <View style={styles.left}>
        {photo ? (
          <Image source={photo} style={[styles.avatar, { backgroundColor: colors.skeleton }]} contentFit="cover" />
        ) : (
          <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
            <AppText variant="subheading" tone="inverse">
              {initial}
            </AppText>
          </View>
        )}
        <View style={styles.meta}>
          <View style={styles.titleRow}>
            <AppText variant="subheading" numberOfLines={1} style={styles.title}>
              {title}
            </AppText>
            {badge ? (
              <View style={[styles.badge, { backgroundColor: dark ? 'rgba(239,68,68,0.18)' : 'rgba(187,25,25,0.1)' }]}>
                <AppText variant="caption" style={[styles.badgeText, { color: colors.primary }]}>
                  {badge}
                </AppText>
              </View>
            ) : null}
          </View>
          <View style={styles.subRow}>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {name}
            </AppText>
            {badgeNode}
            {subtitle ? (
              <AppText variant="caption" tone="faint" numberOfLines={1}>
                · {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  title: {
    flexShrink: 1,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
  },
  badgeText: {
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    fontSize: 10,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
