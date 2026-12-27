import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export interface InfoSection {
  title: string;
  body: string;
}

/** Shared layout for static legal/info pages (Privacy Policy, Terms of Use). */
export function InfoDocument({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: InfoSection[];
}) {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const { data: company } = useCompanyDetails();
  const orgName = company ? pick(company.name, company.name_np, edition) || t('appName') : t('appName');

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Stack.Screen options={{ title }} />
      <View style={styles.content}>
        <AppText variant="heading">{orgName}</AppText>
        <AppText tone="muted">{intro}</AppText>
        {sections.map((section) => (
          <View key={section.title} style={[styles.card, { backgroundColor: colors.surface }]}>
            <AppText variant="subheading">{section.title}</AppText>
            <AppText tone="muted">{section.body}</AppText>
          </View>
        ))}
        {company?.email ? (
          <AppText variant="caption" tone="faint">
            {`${t('email')}: ${company.email}`}
          </AppText>
        ) : null}
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.md },
  card: { padding: spacing.lg, borderRadius: radius.md, gap: spacing.xs },
});
