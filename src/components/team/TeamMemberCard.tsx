import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing, useTheme } from '@/theme';
import { MemberAvatar } from './MemberAvatar';

interface Props {
  name: string;
  role: string;
  summary: string;
  photo: string | null;
  viewLabel: string;
  /** Top of the org chart: slightly larger photo and name. */
  featured?: boolean;
  /** Narrower card layout (e.g. 2-up mobile row): tighter padding and stacked footer. */
  compact?: boolean;
  onPress: () => void;
}

/**
 * Compact org-chart member card matching `frontend/src/components/team/TeamMemberCard.tsx`:
 * round photo/initials, name, uppercase brand role, and a bottom divider row
 * with summary and "View details" link.
 */
export function TeamMemberCard({
  name,
  role,
  summary,
  photo,
  viewLabel,
  featured = false,
  compact = false,
  onPress,
}: Props) {
  const { colors, dark } = useTheme();
  const avatarSize = featured ? 80 : compact ? 58 : 68;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} — ${viewLabel}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact ? styles.cardCompact : styles.cardStandard,
        {
          backgroundColor: colors.surfaceRaised,
          borderColor: colors.border,
          shadowOpacity: dark ? 0 : 0.06,
          elevation: dark ? 0 : 2,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <MemberAvatar uri={photo} name={name} size={avatarSize} />
      <AppText numberOfLines={2} style={[styles.name, featured ? styles.nameFeatured : compact ? styles.nameCompact : styles.nameStandard]}>
        {name}
      </AppText>
      <AppText numberOfLines={2} style={[styles.role, compact && styles.roleCompact, { color: colors.primary }]}>
        {role}
      </AppText>

      <View style={[styles.footer, compact ? styles.footerStacked : styles.footerRow, { borderTopColor: colors.border }]}>
        <AppText numberOfLines={2} style={[styles.summary, compact && styles.summaryCompact]}>
          {summary}
        </AppText>
        <AppText style={[styles.viewLink, compact && styles.viewLinkCompact, { color: colors.primary }]}>
          {viewLabel}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    flexGrow: 1,
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
  },
  cardStandard: {
    padding: spacing.lg,
  },
  cardCompact: {
    padding: spacing.md,
  },
  name: {
    marginTop: spacing.sm,

    
    fontWeight: '700',
    textAlign: 'center',
  },
  nameFeatured: {
    fontSize: 16,
    lineHeight: 21,
  },
  nameStandard: {
    fontSize: 15,
    lineHeight: 20,
  },
  nameCompact: {
    fontSize: 14,
    lineHeight: 18,
  },
  role: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  roleCompact: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.4,
  },
  footer: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    width: '100%',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  footerStacked: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  summary: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  summaryCompact: {
    flex: 0,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  viewLink: {
    flexShrink: 0,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  viewLinkCompact: {
    fontSize: 12,
    lineHeight: 16,
  },
});
