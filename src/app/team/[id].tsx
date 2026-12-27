import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { BrandGradientBar } from '@/components/layout/BrandGradientBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { MemberAvatar } from '@/components/team/MemberAvatar';
import { AppText } from '@/components/ui/AppText';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useTeamMember } from '@/features/team/hooks';
import { bioParagraphs, safeSocialLinks, teamMemberRole, teamMemberSummary } from '@/features/team/org';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { openSafeUrl } from '@/lib/url';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function TeamMemberScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const edition = useEdition();
  const { colors, dark } = useTheme();
  const member = useTeamMember(Number(id) || 0);
  const company = useCompanyDetails();

  const siteName = company.data ? pick(company.data.name, company.data.name_np, edition) || t('appName') : t('appName');

  if (member.isPending) {
    return (
      <>
        <Stack.Screen options={{ title: t('ourTeam') }} />
        <LoadingState />
      </>
    );
  }

  if (member.isError) {
    return (
      <>
        <Stack.Screen options={{ title: t('ourTeam') }} />
        <ErrorState message={apiErrorMessage(member.error, edition)} onRetry={() => member.refetch()} />
      </>
    );
  }

  const m = member.data;
  const name = pick(m.full_name, m.full_name_np, edition);
  const role = teamMemberRole(m, t);
  const summary = teamMemberSummary(m, siteName, t);
  const bio = bioParagraphs(m.bio);
  const links = safeSocialLinks(m.social_links);

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Stack.Screen options={{ title: name }} />
      <View style={styles.content}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surfaceRaised,
            borderColor: colors.border,
            shadowOpacity: dark ? 0 : 0.06,
            elevation: dark ? 0 : 2,
          },
        ]}>
        <BrandGradientBar height={6} />
        <View style={styles.header}>
          <MemberAvatar uri={m.photo} name={name} size={120} />
          <AppText variant="heading" style={styles.name}>
            {name}
          </AppText>
          <AppText style={[styles.role, { color: colors.primary }]}>{role}</AppText>
          <AppText style={styles.summary}>{summary}</AppText>

          {links.length > 0 ? (
            <View style={styles.linksRow}>
              {links.map(([network, url]) => (
                <Pressable
                  key={network}
                  accessibilityRole="link"
                  onPress={() => void openSafeUrl(url)}
                  style={({ pressed }) => [
                    styles.linkPill,
                    { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
                  ]}>
                  <AppText style={styles.linkText}>{network}</AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        {bio.length > 0 ? (
          <View style={[styles.bioSection, { borderTopColor: colors.border }]}>
            <AppText variant="subheading" style={styles.bioHeading}>
              {t('aboutMember')}
            </AppText>
            <View style={styles.bioBody}>
              {bio.map((paragraph, index) => (
                <AppText key={index} style={[styles.bioParagraph, { color: colors.textMuted }]}>
                  {paragraph}
                </AppText>
              ))}
            </View>
          </View>
        ) : null}
      </View>
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  content: {
    padding: spacing.lg,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
  },
  header: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  name: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  role: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  summary: {
    marginTop: spacing.md,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  linksRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  linkPill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  linkText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  bioSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  bioHeading: {
    fontWeight: '700',
  },
  bioBody: {
    gap: spacing.md,
  },
  bioParagraph: {
    fontSize: 15,
    lineHeight: 23,
  },
});
