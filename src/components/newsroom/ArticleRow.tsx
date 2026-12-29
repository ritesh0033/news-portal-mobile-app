import { Image } from 'expo-image';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { authorName } from '@/components/news/byline';
import { ScopeBadge } from '@/components/news/ScopeBadge';
import { AppText } from '@/components/ui/AppText';
import type { NewsListItem } from '@/features/news/types';
import { useT } from '@/i18n';
import type { Edition } from '@/lib/edition';
import { pick, relativeTime } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';
import { EDITION_LABEL } from './labels';
import { StatusBadge } from './StatusBadge';

interface Props {
  item: NewsListItem;
  edition: Edition;
  onPress: (item: NewsListItem) => void;
  /** Reviewers and the superadmin see whose story it is. */
  showAuthor?: boolean;
  /** The superadmin's lists mix both editions. */
  showEdition?: boolean;
  /** Show scope badge (ward/district/province/national/world). */
  showScope?: boolean;
  /** Optional hint when a published breaking headline still lacks details. */
  breakingHint?: 'off_bar' | 'on_bar' | null;
  /** Optional action buttons rendered below the row summary. */
  actions?: ReactNode;
}

function ArticleRowImpl({
  item,
  edition,
  onPress,
  showAuthor = false,
  showEdition = false,
  showScope = false,
  breakingHint = null,
  actions,
}: Props) {
  const t = useT();
  const { colors, dark } = useTheme();
  const title = pick(item.title, item.title_np, item.edition);
  const when = item.published_at ?? null;
  const meta = [
    showAuthor ? authorName(item.author, edition) : null,
    pick(item.category.name, item.category.name_np, item.edition),
    showEdition ? t(EDITION_LABEL[item.edition]) : null,
    when ? relativeTime(when, edition) : null,
  ].filter(Boolean);

  return (
    <View style={[styles.wrap, { borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => onPress(item)}
        style={({ pressed }) => [styles.row, { opacity: pressed ? 0.72 : 1 }]}>
        <View style={styles.text}>
          <View style={styles.badges}>
            <StatusBadge status={item.status} details={item.details_status} />
            {showScope ? <ScopeBadge scope={item.scope_level} /> : null}
            {item.is_banner ? (
              <View style={styles.bannerPill}>
                <AppText variant="caption" style={styles.pillWhite}>
                  {t('bannerBadge')}
                </AppText>
              </View>
            ) : null}
            {item.is_breaking ? (
              <View style={[styles.breakingPill, { backgroundColor: colors.primary }]}>
                <AppText variant="caption" style={styles.pillWhite}>
                  {t('breakingBadge')}
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="label" numberOfLines={3}>
            {title}
          </AppText>
          {breakingHint ? (
            <View
              style={[
                styles.hintPill,
                {
                  backgroundColor:
                    breakingHint === 'off_bar'
                      ? dark
                        ? 'rgba(127,29,29,0.4)'
                        : '#FEE2E2'
                      : dark
                        ? 'rgba(120,53,15,0.4)'
                        : '#FEF3C7',
                },
              ]}>
              <AppText
                variant="caption"
                style={{
                  color: breakingHint === 'off_bar' ? (dark ? '#FCA5A5' : '#991B1B') : dark ? '#FCD34D' : '#92400E',
                  fontWeight: '600',
                }}>
                {breakingHint === 'off_bar' ? t('detailsOffBar') : t('needsDetails')}
              </AppText>
            </View>
          ) : null}
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {meta.join(' · ')}
          </AppText>
        </View>
        {item.cover_image ? (
          <Image source={item.cover_image} style={[styles.thumb, { backgroundColor: colors.skeleton }]} contentFit="cover" />
        ) : null}
      </Pressable>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

export const ArticleRow = memo(ArticleRowImpl);

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  text: { flex: 1, gap: spacing.xs },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  bannerPill: {
    backgroundColor: '#0284C7',
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  breakingPill: {
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pillWhite: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  hintPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  thumb: { width: 84, height: 60, borderRadius: radius.sm },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
