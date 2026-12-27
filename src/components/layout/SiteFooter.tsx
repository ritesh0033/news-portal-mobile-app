import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useCompanyDetails } from '@/features/feedback/hooks';
import { useCategories } from '@/features/news/hooks';
import { orderBySections } from '@/features/news/ranking';
import { useT } from '@/i18n';
import { pick } from '@/lib/format';
import { openSafeUrl, safeHttpUrl } from '@/lib/url';
import { useEdition } from '@/stores/preferences.store';
import { spacing } from '@/theme';
import { BrandGradientBar } from './BrandGradientBar';

const LOGO_DARK = require('../../../assets/images/logo-national-press-dark.png');

type IconName = keyof typeof Ionicons.glyphMap;

interface SocialItem {
  key: string;
  label: string;
  icon: IconName;
  url: string;
}

/**
 * Mobile counterpart of the website footer (`frontend/src/components/layout/Footer.tsx`).
 * Placed at the bottom of scrollable non-homepage pages (news details, categories,
 * calendar, radio, media, photo of the day, rashifal, team, info & service pages).
 */
export function SiteFooter() {
  const t = useT();
  const router = useRouter();
  const edition = useEdition();
  const { data: company } = useCompanyDetails();
  const { data: categories } = useCategories();

  const siteName = company ? pick(company.name, company.name_np, edition) || t('appName') : t('appName');
  const tagline = company ? pick(company.tagline, company.tagline_np, edition) : '';
  const logoSource = company?.logo_dark ?? company?.logo ?? LOGO_DARK;
  const email = company?.email?.trim() ?? '';

  const allSocialItems: SocialItem[] = [
    { key: 'facebook', label: 'Facebook', icon: 'logo-facebook', url: safeHttpUrl(company?.facebook_url) ?? '' },
    { key: 'instagram', label: 'Instagram', icon: 'logo-instagram', url: safeHttpUrl(company?.instagram_url) ?? '' },
    { key: 'twitter', label: 'X (Twitter)', icon: 'logo-twitter', url: safeHttpUrl(company?.twitter_url) ?? '' },
  ];
  const socialItems = allSocialItems.filter((item) => Boolean(item.url));

  const orderedCategories = orderBySections(categories ?? []);

  const serviceLinks = [
    { label: t('media'), onPress: () => router.push('/media') },
    { label: t('photoOfTheDay'), onPress: () => router.push('/photo-of-the-day') },
    { label: t('calendar'), onPress: () => router.push('/(tabs)/calendar') },
    { label: t('rashifal'), onPress: () => router.push('/rashifal') },
  ];

  const legalLinks = [
    { label: t('footerAbout'), onPress: () => router.push('/about') },
    { label: t('footerPrivacy'), onPress: () => router.push('/privacy') },
    { label: t('footerTerms'), onPress: () => router.push('/terms') },
    { label: t('footerContact'), onPress: () => router.push('/contact') },
    { label: t('footerTeam'), onPress: () => router.push('/team') },
  ];

  return (
    <View style={styles.footer}>
      <BrandGradientBar height={6} />

      {/* Brand block */}
      <View style={styles.brandBlock}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={siteName}
          onPress={() => router.replace('/(tabs)')}
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1, alignSelf: 'flex-start' })}>
          <Image source={logoSource} style={styles.logo} contentFit="contain" contentPosition="left center" />
        </Pressable>

        {tagline ? <AppText style={styles.tagline}>{tagline}</AppText> : null}

        {socialItems.length > 0 ? (
          <View style={styles.socialRow}>
            <AppText style={styles.sectionKicker}>{`${t('followUs')}:`}</AppText>
            <View style={styles.socialIcons}>
              {socialItems.map((item) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="link"
                  accessibilityLabel={item.label}
                  onPress={() => void openSafeUrl(item.url, 'system')}
                  style={({ pressed }) => [styles.socialBtn, { opacity: pressed ? 0.75 : 1 }]}>
                  <Ionicons name={item.icon} size={14} color="#D4D4D4" />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {email ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${t('email')}: ${email}`}
            onPress={() => void Linking.openURL(`mailto:${email}`).catch(() => undefined)}
            style={({ pressed }) => [styles.emailRow, { opacity: pressed ? 0.8 : 1 }]}>
            <Ionicons name="mail-outline" size={14} color="#F6B91A" />
            <AppText style={styles.emailText} numberOfLines={1}>
              {email}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {/* Quick-links: News (2/3 width, 2-col grid) | Services (1/3 width) */}
      <View style={styles.linksSection}>
        <View style={styles.newsCol}>
          <AppText style={styles.colTitle}>{t('tabNews')}</AppText>
          <View style={styles.newsGrid}>
            {orderedCategories.map((cat) => (
              <Pressable
                key={cat.id}
                accessibilityRole="link"
                onPress={() => router.push({ pathname: '/category/[slug]', params: { slug: cat.slug } })}
                style={({ pressed }) => [styles.newsLinkItem, { opacity: pressed ? 0.75 : 1 }]}>
                <View style={styles.bullet} />
                <AppText style={styles.linkText} numberOfLines={2}>
                  {pick(cat.name, cat.name_np, edition)}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.servicesCol}>
          <AppText style={styles.colTitle}>{t('services')}</AppText>
          <View style={styles.servicesList}>
            {serviceLinks.map((item) => (
              <Pressable
                key={item.label}
                accessibilityRole="link"
                onPress={item.onPress}
                style={({ pressed }) => [styles.serviceLinkItem, { opacity: pressed ? 0.75 : 1 }]}>
                <View style={styles.bullet} />
                <AppText style={styles.linkText} numberOfLines={2}>
                  {item.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* Legal links */}
      <View style={styles.legalRow} accessibilityLabel={t('footerAbout')}>
        {legalLinks.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="link"
            onPress={item.onPress}
            hitSlop={6}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
            <AppText style={styles.legalText}>{item.label}</AppText>
          </Pressable>
        ))}
      </View>

      {/* Copyright */}
      <View style={styles.copyrightWrap}>
        <AppText style={styles.copyrightText}>
          {`© ${new Date().getFullYear()} ${siteName}. ${t('allRightsReserved')}`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    width: '100%',
    backgroundColor: '#0A0A0A',
    marginTop: spacing.xl,
  },
  brandBlock: {
    paddingHorizontal: spacing.lg,
    paddingTop: 32,
    paddingBottom: 20,
    gap: 12,
  },
  logo: {
    height: 32,
    width: 148,
  },
  tagline: {
    color: '#737373',
    fontSize: 12,
    lineHeight: 18,
    maxWidth: 340,
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionKicker: {
    color: '#737373',
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  socialIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  socialBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  emailText: {
    color: '#A3A3A3',
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
  },
  linksSection: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#262626',
    paddingHorizontal: spacing.lg,
    paddingVertical: 20,
  },
  newsCol: {
    flex: 2,
    minWidth: 0,
    paddingRight: 12,
  },
  servicesCol: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: '#262626',
    paddingLeft: 12,
  },
  colTitle: {
    color: '#737373',
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    paddingLeft: 10,
    marginBottom: 10,
  },
  newsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
  },
  newsLinkItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  servicesList: {
    gap: 8,
  },
  serviceLinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#BB1919',
    opacity: 0.75,
    flexShrink: 0,
  },
  linkText: {
    color: '#D4D4D4',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    flexShrink: 1,
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 16,
    rowGap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#262626',
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
  },
  legalText: {
    color: '#737373',
    fontSize: 11,
    lineHeight: 16,
  },
  copyrightWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#262626',
    paddingHorizontal: spacing.lg,
    paddingVertical: 16,
  },
  copyrightText: {
    color: '#525252',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
