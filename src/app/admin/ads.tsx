import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AdminOnly } from '@/components/admin/AdminOnly';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { EDITION_LABEL } from '@/components/newsroom/labels';
import { AppText } from '@/components/ui/AppText';
import { Chips } from '@/components/ui/Chips';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import type { AdSlotName } from '@/features/ads/api';
import { useAllAds } from '@/features/admin/hooks';
import type { AdDisplayStatus } from '@/features/admin/types';
import { useT, type StringKey } from '@/i18n';
import { localDigits } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

type Filter = AdDisplayStatus | 'all';
const FILTERS: Filter[] = ['all', 'running', 'scheduled', 'paused', 'ended'];

const STATUS_LABEL: Record<AdDisplayStatus, StringKey> = {
  running: 'adStatusRunning',
  scheduled: 'adStatusScheduled',
  paused: 'adStatusPaused',
  ended: 'adStatusEnded',
};

const SLOT_LABEL: Record<AdSlotName, StringKey> = {
  home_top: 'slotHomeTop',
  home_side: 'slotHomeSide',
  article_inline: 'slotArticleInline',
  article_bottom: 'slotArticleBottom',
};

/** Live overview of all ad slots (GET /ads/all/). Upload/scheduling stays on the web dashboard. */
export default function AdminAdsScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors, dark } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const ads = useAllAds();

  const items = (ads.data?.results ?? []).filter((ad) => (filter === 'all' ? true : ad.display_status === filter));

  const badgeColors = (status: AdDisplayStatus) => {
    if (status === 'running') return { bg: dark ? '#064E3B' : '#D1FAE5', text: dark ? '#6EE7B7' : '#065F46' };
    if (status === 'scheduled') return { bg: dark ? '#082F49' : '#E0F2FE', text: dark ? '#7DD3FC' : '#075985' };
    if (status === 'paused') return { bg: dark ? '#451A03' : '#FEF3C7', text: dark ? '#FCD34D' : '#92400E' };
    return { bg: dark ? '#292524' : '#E7E5E4', text: colors.textMuted };
  };

  return (
    <AdminOnly>
      <Stack.Screen options={{ title: t('adSlots') }} />
      <FlatList
        data={items}
        keyExtractor={(ad) => String(ad.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={ads.isRefetching} onRefresh={() => void ads.refetch()} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Chips
              options={FILTERS.map((f) => ({ value: f, label: f === 'all' ? t('statusAll') : t(STATUS_LABEL[f]) }))}
              value={filter}
              onChange={setFilter}
            />
            <AppText variant="caption" tone="faint" style={styles.hint}>
              {t('adSlotsWebHint')}
            </AppText>
          </View>
        }
        renderItem={({ item }) => {
          const badge = badgeColors(item.display_status);
          return (
            <View style={[styles.card, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
              <View style={styles.row}>
                <Image source={item.image} style={[styles.thumb, { backgroundColor: colors.skeleton }]} contentFit="cover" />
                <View style={styles.info}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <AppText variant="caption" style={[styles.badgeText, { color: badge.text }]}>
                        {t(STATUS_LABEL[item.display_status])}
                      </AppText>
                    </View>
                    <AppText variant="caption" tone="muted">
                      {t(SLOT_LABEL[item.slot])}
                    </AppText>
                  </View>
                  <AppText variant="label" numberOfLines={1}>
                    {item.advertiser}
                  </AppText>
                  <AppText variant="caption" tone="faint" numberOfLines={1}>
                    {t(EDITION_LABEL[item.edition])} · {item.start_date} – {item.end_date}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {localDigits(item.impressions, edition)} {t('impressionsShort')} · {localDigits(item.clicks, edition)} {t('clicksShort')}
                  </AppText>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          ads.isPending ? (
            <LoadingState />
          ) : ads.isError ? (
            <ErrorState message={apiErrorMessage(ads.error, edition)} onRetry={() => void ads.refetch()} />
          ) : (
            <EmptyState icon="megaphone-outline" message={t('adSlotsEmpty')} />
          )
        }
        ListFooterComponent={<SiteFooter />}
      />
    </AdminOnly>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  header: { paddingTop: spacing.sm, paddingBottom: spacing.xs, gap: spacing.xs },
  hint: { paddingHorizontal: spacing.lg },
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  thumb: { width: 88, height: 56, borderRadius: radius.sm },
  info: { flex: 1, gap: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 1 },
  badgeText: { fontWeight: '600', fontSize: 11 },
});
