import { Stack, useRouter } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { TeamMemberCard } from '@/components/team/TeamMemberCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useTeam } from '@/features/team/hooks';
import { teamMemberRole, teamMemberSummary, tiersByLevel } from '@/features/team/org';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

/** Stepped card widths per tier, matching web's descending org-chart hierarchy. */
const TIER_WIDTH_WIDE = [280, 248, 216];
const TIER_WIDTH_SINGLE_PHONE = [256, 224, 200];
const WIDE_BREAKPOINT = 600;

/**
 * Public "Our team" org chart matching `frontend/src/app/[edition]/team/page.tsx`:
 * compact brand hero, centered org-chart rows joined by a vertical line
 * (Editor-in-Chief on top, then national + international, then district, then ward),
 * and a "Want to work with us?" CTA.
 */
export default function TeamScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors, dark } = useTheme();
  const { width } = useWindowDimensions();
  const team = useTeam();
  const company = useCompanyDetails();

  const siteName = company.data ? pick(company.data.name, company.data.name_np, edition) || t('appName') : t('appName');
  const isWide = width >= WIDE_BREAKPOINT;
  const chartPadding = spacing.md;
  const rowGap = isWide ? spacing.md : spacing.sm;
  const availableWidth = Math.max(width - chartPadding * 2, 240);
  const twoColWidth = Math.floor((availableWidth - rowGap) / 2);

  if (team.isPending) {
    return (
      <>
        <Stack.Screen options={{ title: t('ourTeam') }} />
        <LoadingState />
      </>
    );
  }

  if (team.isError) {
    return (
      <>
        <Stack.Screen options={{ title: t('ourTeam') }} />
        <ErrorState message={apiErrorMessage(team.error, edition)} onRetry={() => team.refetch()} />
      </>
    );
  }

  const tiers = tiersByLevel(team.data ?? []);

  return (
    <>
      <Stack.Screen options={{ title: t('ourTeam') }} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={team.isRefetching}
            onRefresh={() => {
              void team.refetch();
            }}
            tintColor={colors.primary}
          />
        }>
        {/* Hero banner matching web PageHero */}
        <View style={[styles.hero, { backgroundColor: colors.brand, borderBottomColor: colors.brandDark }]}>
          <AppText style={[styles.eyebrow, { color: colors.accent }]}>{t('ourTeam').toUpperCase()}</AppText>
          <AppText style={styles.heroTitle}>{t('teamHeroTitle')}</AppText>
          <AppText style={styles.heroSubtitle}>{t('teamHeroSubtitle', { site: siteName })}</AppText>
        </View>

        {/* Org chart: centered wrapping rows per seniority tier, joined by a vertical line */}
        <View style={[styles.chartSection, { paddingHorizontal: chartPadding }]}>
          {tiers.length === 0 ? (
            <EmptyState icon="people-outline" message={t('teamEmpty')} />
          ) : (
            tiers.map((tier, index) => {
              const tierStep = Math.min(index, TIER_WIDTH_WIDE.length - 1);
              const cardWidth = isWide
                ? TIER_WIDTH_WIDE[tierStep]
                : tier.length === 1
                  ? Math.min(availableWidth, TIER_WIDTH_SINGLE_PHONE[tierStep])
                  : twoColWidth;
              const compact = cardWidth < 230;

              return (
                <View key={tier[0].id} style={styles.tierWrap}>
                  {index > 0 ? <View style={[styles.connector, { backgroundColor: colors.brandBorder }]} /> : null}
                  <View style={[styles.tierRow, { gap: rowGap }]}>
                    {tier.map((member) => (
                      <View key={member.id} style={[styles.cardSlot, { width: cardWidth }]}>
                        <TeamMemberCard
                          name={pick(member.full_name, member.full_name_np, edition)}
                          role={teamMemberRole(member, t)}
                          summary={teamMemberSummary(member, siteName, t)}
                          photo={member.photo}
                          viewLabel={t('viewDetails')}
                          featured={member.is_editor_in_chief}
                          compact={compact}
                          onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(member.id) } })}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Bottom CTA matching web "Want to work with us?" */}
        <View style={[styles.ctaCard, { backgroundColor: dark ? '#171717' : '#0A0A0A' }]}>
          <AppText style={styles.ctaTitle}>{t('workWithUsTitle')}</AppText>
          <AppText style={styles.ctaBody}>{t('workWithUsBody')}</AppText>
          <Button
            title={t('contactUs')}
            backgroundColor={colors.brand}
            textColor="#FFFFFF"
            onPress={() => router.push('/contact')}
            style={styles.ctaButton}
          />
        </View>

        <SiteFooter />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    borderBottomWidth: 3,
  },
  eyebrow: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  heroTitle: {
    marginTop: spacing.xs,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: spacing.xs,
    maxWidth: 480,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255, 255, 255, 0.88)',
    textAlign: 'center',
  },
  chartSection: {
    paddingTop: spacing.lg,
    alignItems: 'center',
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
  },
  tierWrap: {
    width: '100%',
    alignItems: 'center',
  },
  connector: {
    width: 2,
    height: 20,
  },
  tierRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  cardSlot: {
    flexDirection: 'column',
  },
  ctaCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  ctaTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ctaBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#D4D4D4',
  },
  ctaButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    minHeight: 40,
    borderRadius: radius.sm,
  },
});
