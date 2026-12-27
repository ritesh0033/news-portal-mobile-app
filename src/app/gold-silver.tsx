import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Chips } from '@/components/ui/Chips';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { useBullionRates } from '@/features/rates/hooks';
import { useT } from '@/i18n';
import { formatAdIsoDate, localDigits } from '@/lib/format';
import {
  type BullionWeightUnit,
  calculateBullionPrice,
  formatDecimal,
  formatNpr,
  formatSignedDelta,
  parseNumericInput,
} from '@/lib/rates';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

type MetalKey = 'hallmark' | 'tejabi' | 'silver';

function DeltaBadge({ raw, edition }: { raw: string | null; edition: 'en' | 'ne' }) {
  const { colors } = useTheme();
  if (!raw) return null;
  const num = Number(raw);
  const formatted = formatSignedDelta(num, edition, 0);
  if (!formatted) return null;
  return (
    <AppText variant="caption" style={{ color: num > 0 ? colors.success : colors.breaking, fontWeight: '600' }}>
      {formatted}
    </AppText>
  );
}

export default function GoldSilverScreen() {
  const t = useT();
  const edition = useEdition();
  const { dark, colors } = useTheme();
  const bullion = useBullionRates();

  const [metal, setMetal] = useState<MetalKey>('hallmark');
  const [unit, setUnit] = useState<BullionWeightUnit>('tola');
  const [weightInput, setWeightInput] = useState('1');
  const [wastageInput, setWastageInput] = useState('0');
  const [makingInput, setMakingInput] = useState('0');

  const latest = bullion.data?.latest ?? null;
  const history = bullion.data?.history ?? [];

  const metalOptions = useMemo(() => {
    const opts: { value: MetalKey; label: string }[] = [{ value: 'hallmark', label: t('hallmarkGold') }];
    if (latest?.tejabi_gold_tola) {
      opts.push({ value: 'tejabi', label: t('tejabiGold') });
    }
    opts.push({ value: 'silver', label: t('silver') });
    return opts;
  }, [latest?.tejabi_gold_tola, t]);

  const activeRatePerTola = useMemo(() => {
    if (!latest) return 0;
    if (metal === 'silver') return Number(latest.silver_tola) || 0;
    if (metal === 'tejabi' && latest.tejabi_gold_tola) return Number(latest.tejabi_gold_tola) || 0;
    return Number(latest.hallmark_gold_tola) || 0;
  }, [latest, metal]);

  const calc = useMemo(
    () =>
      calculateBullionPrice({
        weight: parseNumericInput(weightInput),
        unit,
        ratePerTola: activeRatePerTola,
        wastagePercent: parseNumericInput(wastageInput),
        makingCharge: parseNumericInput(makingInput),
      }),
    [weightInput, unit, activeRatePerTola, wastageInput, makingInput],
  );

  const goldAccent = dark ? '#FBBF24' : '#B45309';
  const goldSoft = dark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(217, 119, 6, 0.10)';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('goldSilverRates') }} />
      <OfflineBanner />

      {bullion.isPending && !bullion.data ? (
        <LoadingState />
      ) : bullion.isError && !bullion.data ? (
        <ErrorState message={apiErrorMessage(bullion.error, edition)} onRetry={() => bullion.refetch()} />
      ) : !latest ? (
        <EmptyState icon="diamond-outline" message={t('bullionEmpty')} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={bullion.isRefetching}
              onRefresh={() => {
                void bullion.refetch();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }>
          <View style={styles.content}>
          {/* Today's rates summary */}
          <View style={styles.metaRow}>
            <AppText variant="caption" tone="muted">
              {t('rateDate')}: {edition === 'ne' ? localDigits(latest.rate_date, 'ne') : formatAdIsoDate(latest.rate_date)}
            </AppText>
            <AppText variant="caption" tone="muted">
              {t('sourceLabel')}: {latest.source}
            </AppText>
          </View>

          <View style={styles.rateGrid}>
            <View style={[styles.rateCard, { backgroundColor: goldSoft, borderColor: goldAccent }]}>
              <AppText variant="caption" style={{ color: goldAccent, fontWeight: '700' }}>
                {t('hallmarkGold')}
              </AppText>
              <AppText variant="heading">
                {t('nprPrefix')} {formatNpr(Number(latest.hallmark_gold_tola), edition, 0)}
              </AppText>
              <View style={styles.rateFooter}>
                <AppText variant="caption" tone="muted">
                  {t('perTola')}
                </AppText>
                <DeltaBadge raw={latest.hallmark_gold_change} edition={edition} />
              </View>
              {latest.hallmark_gold_10g ? (
                <AppText variant="caption" tone="muted">
                  {t('per10Grams')}: {t('nprPrefix')} {formatNpr(Number(latest.hallmark_gold_10g), edition, 0)}
                </AppText>
              ) : null}
            </View>

            {latest.tejabi_gold_tola ? (
              <View style={[styles.rateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <AppText variant="caption" tone="muted" style={{ fontWeight: '700' }}>
                  {t('tejabiGold')}
                </AppText>
                <AppText variant="heading">
                  {t('nprPrefix')} {formatNpr(Number(latest.tejabi_gold_tola), edition, 0)}
                </AppText>
                <View style={styles.rateFooter}>
                  <AppText variant="caption" tone="muted">
                    {t('perTola')}
                  </AppText>
                  <DeltaBadge raw={latest.tejabi_gold_change} edition={edition} />
                </View>
                {latest.tejabi_gold_10g ? (
                  <AppText variant="caption" tone="muted">
                    {t('per10Grams')}: {t('nprPrefix')} {formatNpr(Number(latest.tejabi_gold_10g), edition, 0)}
                  </AppText>
                ) : null}
              </View>
            ) : null}

            <View style={[styles.rateCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="caption" tone="muted" style={{ fontWeight: '700' }}>
                {t('silver')}
              </AppText>
              <AppText variant="heading">
                {t('nprPrefix')} {formatNpr(Number(latest.silver_tola), edition, 0)}
              </AppText>
              <View style={styles.rateFooter}>
                <AppText variant="caption" tone="muted">
                  {t('perTola')}
                </AppText>
                <DeltaBadge raw={latest.silver_change} edition={edition} />
              </View>
              {latest.silver_10g ? (
                <AppText variant="caption" tone="muted">
                  {t('per10Grams')}: {t('nprPrefix')} {formatNpr(Number(latest.silver_10g), edition, 0)}
                </AppText>
              ) : null}
            </View>
          </View>

          {/* Bullion Calculator */}
          <View style={[styles.calcCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="calculator-outline" size={20} color={colors.primary} />
              <AppText variant="subheading">{t('bullionCalculator')}</AppText>
            </View>

            <Segmented options={metalOptions} value={metal} onChange={setMetal} />

            <TextField
              label={t('weight')}
              value={weightInput}
              onChangeText={setWeightInput}
              keyboardType="decimal-pad"
              placeholder="1"
            />

            <View style={styles.unitWrap}>
              <Chips<BullionWeightUnit>
                options={[
                  { value: 'tola', label: t('tola') },
                  { value: 'gram', label: t('gram') },
                  { value: 'lal', label: t('lal') },
                  { value: 'anna', label: t('anna') },
                ]}
                value={unit}
                onChange={setUnit}
              />
            </View>

            <View style={styles.extraRow}>
              <View style={styles.extraCol}>
                <TextField
                  label={t('wastagePercent')}
                  value={wastageInput}
                  onChangeText={setWastageInput}
                  keyboardType="decimal-pad"
                  placeholder="0"
                />
              </View>
              <View style={styles.extraCol}>
                <TextField
                  label={t('makingCharge')}
                  value={makingInput}
                  onChangeText={setMakingInput}
                  keyboardType="decimal-pad"
                  placeholder="0"
                />
              </View>
            </View>

            <View style={[styles.resultBox, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
              <View style={styles.lineItem}>
                <AppText variant="caption" tone="muted">
                  {t('basePrice')}
                </AppText>
                <AppText variant="label">
                  {t('nprPrefix')} {formatNpr(calc.basePrice, edition, 2)}
                </AppText>
              </View>
              {calc.wastageAmount > 0 ? (
                <View style={styles.lineItem}>
                  <AppText variant="caption" tone="muted">
                    {t('wastageAmount')}
                  </AppText>
                  <AppText variant="label">
                    {t('nprPrefix')} {formatNpr(calc.wastageAmount, edition, 2)}
                  </AppText>
                </View>
              ) : null}
              {calc.makingCharge > 0 ? (
                <View style={styles.lineItem}>
                  <AppText variant="caption" tone="muted">
                    {t('makingCharge')}
                  </AppText>
                  <AppText variant="label">
                    {t('nprPrefix')} {formatNpr(calc.makingCharge, edition, 2)}
                  </AppText>
                </View>
              ) : null}

              <View style={[styles.totalDivider, { borderTopColor: colors.border }]}>
                <AppText variant="label">{t('totalEstimate')}</AppText>
                <AppText variant="heading" style={{ color: colors.brand }}>
                  {t('nprPrefix')} {formatNpr(calc.totalPrice, edition, 2)}
                </AppText>
              </View>

              <AppText variant="caption" tone="muted">
                {t('equivalentWeight')}: {formatDecimal(calc.equivalents.tola, edition, 3)} {t('tola')} ·{' '}
                {formatDecimal(calc.equivalents.gram, edition, 2)} {t('gram')} ·{' '}
                {formatDecimal(calc.equivalents.lal, edition, 1)} {t('lal')} ·{' '}
                {formatDecimal(calc.equivalents.anna, edition, 2)} {t('anna')}
              </AppText>
            </View>
          </View>

          {/* Recent history */}
          {history.length > 1 ? (
            <View style={[styles.historyCard, { borderColor: colors.border, backgroundColor: colors.surfaceRaised }]}>
              <AppText variant="label" style={styles.historyTitle}>
                {t('recentRates')}
              </AppText>
              {history.map((row) => (
                <View key={row.rate_date} style={[styles.historyRow, { borderTopColor: colors.border }]}>
                  <AppText variant="caption" tone="muted" style={styles.historyDate}>
                    {edition === 'ne' ? localDigits(row.rate_date, 'ne') : formatAdIsoDate(row.rate_date)}
                  </AppText>
                  <AppText variant="label">
                    {t('nprPrefix')} {formatNpr(Number(row.hallmark_gold_tola), edition, 0)}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {t('silver')}: {formatNpr(Number(row.silver_tola), edition, 0)}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
          </View>
          <SiteFooter />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.lg },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rateGrid: { gap: spacing.sm },
  rateCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 2,
  },
  rateFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  calcCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  unitWrap: { marginHorizontal: -spacing.lg },
  extraRow: { flexDirection: 'row', gap: spacing.sm },
  extraCol: { flex: 1 },
  resultBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  lineItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    gap: spacing.xs,
  },
  historyTitle: { marginBottom: spacing.xs },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  historyDate: { minWidth: 96 },
});
