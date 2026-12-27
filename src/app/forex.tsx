import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { Segmented } from '@/components/ui/Segmented';
import { type SelectOption, SelectSheet } from '@/components/ui/SelectSheet';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { useForexRates } from '@/features/rates/hooks';
import { useT } from '@/i18n';
import { formatAdIsoDate, localDigits, pick } from '@/lib/format';
import {
  convertForexAmount,
  formatNpr,
  formatSignedDelta,
  type ForexRateMode,
  parseNumericInput,
} from '@/lib/rates';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function ForexScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const forex = useForexRates();

  const [amountInput, setAmountInput] = useState('100');
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('NPR');
  const [mode, setMode] = useState<ForexRateMode>('buy');
  const [search, setSearch] = useState('');

  const rates = useMemo(() => forex.data?.rates ?? [], [forex.data]);

  const currencyOptions: SelectOption<string>[] = useMemo(() => {
    const nprOption: SelectOption<string> = {
      value: 'NPR',
      label: `NPR — ${t('nprName')}`,
    };
    const rest = rates.map((r) => ({
      value: r.currency_code,
      label: `${r.currency_code} — ${pick(r.currency_name, r.currency_name_np, edition)}`,
    }));
    return [nprOption, ...rest];
  }, [rates, edition, t]);

  const amount = useMemo(() => parseNumericInput(amountInput), [amountInput]);
  const converted = useMemo(
    () => convertForexAmount({ amount, fromCode, toCode, mode, rates }),
    [amount, fromCode, toCode, mode, rates],
  );

  const unitCrossRate = useMemo(
    () => convertForexAmount({ amount: 1, fromCode, toCode, mode, rates }),
    [fromCode, toCode, mode, rates],
  );

  const filteredRates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rates;
    return rates.filter(
      (r) =>
        r.currency_code.toLowerCase().includes(q) ||
        r.currency_name.toLowerCase().includes(q) ||
        r.currency_name_np.toLowerCase().includes(q),
    );
  }, [rates, search]);

  const swapCurrencies = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('forexRates') }} />
      <OfflineBanner />

      {forex.isPending && !forex.data ? (
        <LoadingState />
      ) : forex.isError && !forex.data ? (
        <ErrorState message={apiErrorMessage(forex.error, edition)} onRetry={() => forex.refetch()} />
      ) : rates.length === 0 ? (
        <EmptyState icon="cash-outline" message={t('forexEmpty')} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={forex.isRefetching}
              onRefresh={() => {
                void forex.refetch();
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }>
          <View style={styles.content}>
          {/* Currency Calculator */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="calculator-outline" size={20} color={colors.primary} />
              <AppText variant="subheading">{t('currencyCalculator')}</AppText>
            </View>

            <Segmented
              options={[
                { value: 'buy', label: t('buyRate') },
                { value: 'sell', label: t('sellRate') },
              ]}
              value={mode}
              onChange={setMode}
            />

            <TextField
              label={t('amount')}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="decimal-pad"
              placeholder="100"
            />

            <View style={styles.pairRow}>
              <View style={styles.pickerCol}>
                <SelectSheet
                  label={t('fromCurrency')}
                  placeholder={t('selectCurrency')}
                  options={currencyOptions}
                  value={fromCode}
                  onChange={setFromCode}
                  searchable
                  searchPlaceholder={t('searchCurrency')}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('swap')}
                onPress={swapCurrencies}
                style={({ pressed }) => [
                  styles.swapBtn,
                  {
                    backgroundColor: colors.surfaceRaised,
                    borderColor: colors.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
              </Pressable>

              <View style={styles.pickerCol}>
                <SelectSheet
                  label={t('toCurrency')}
                  placeholder={t('selectCurrency')}
                  options={currencyOptions}
                  value={toCode}
                  onChange={setToCode}
                  searchable
                  searchPlaceholder={t('searchCurrency')}
                />
              </View>
            </View>

            <View style={[styles.resultBox, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
              <AppText variant="caption" tone="muted">
                {t('convertedAmount')}
              </AppText>
              <AppText variant="heading" style={{ color: colors.brand }}>
                {converted !== null ? `${formatNpr(converted, edition, 2)} ${toCode}` : '—'}
              </AppText>
              {unitCrossRate !== null ? (
                <AppText variant="caption" tone="muted">
                  {t('effectiveRate')}: {localDigits(1, edition)} {fromCode} = {formatNpr(unitCrossRate, edition, 4)} {toCode}
                </AppText>
              ) : null}
            </View>
          </View>

          {/* Daily Exchange Rates Table */}
          <View style={styles.metaRow}>
            <AppText variant="caption" tone="muted">
              {t('rateDate')}: {forex.data ? (edition === 'ne' ? localDigits(forex.data.rate_date, 'ne') : formatAdIsoDate(forex.data.rate_date)) : ''}
            </AppText>
            <AppText variant="caption" tone="muted">
              {t('sourceLabel')}: {forex.data?.source ?? 'NRB'}
            </AppText>
          </View>

          <TextField
            value={search}
            onChangeText={setSearch}
            placeholder={t('searchCurrency')}
            autoCapitalize="none"
          />

          <View style={[styles.tableCard, { borderColor: colors.border, backgroundColor: colors.surfaceRaised }]}>
            <View style={[styles.tableRow, styles.tableHead, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
              <AppText variant="caption" tone="muted" style={styles.colCurrency}>
                {t('fromCurrency')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colUnit}>
                {t('unit')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colRate}>
                {t('buy')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colRate}>
                {t('sell')}
              </AppText>
            </View>

            {filteredRates.map((item) => {
              const buyDelta = formatSignedDelta(item.buy_change, edition, 2);
              const sellDelta = formatSignedDelta(item.sell_change, edition, 2);
              return (
                <Pressable
                  key={item.currency_code}
                  accessibilityRole="button"
                  onPress={() => {
                    setFromCode(item.currency_code);
                    setToCode('NPR');
                  }}
                  style={({ pressed }) => [
                    styles.tableRow,
                    { borderBottomColor: colors.border, opacity: pressed ? 0.72 : 1 },
                  ]}>
                  <View style={styles.colCurrency}>
                    <AppText variant="label">{item.currency_code}</AppText>
                    <AppText variant="caption" tone="muted" numberOfLines={1}>
                      {pick(item.currency_name, item.currency_name_np, edition)}
                    </AppText>
                  </View>
                  <AppText variant="label" style={styles.colUnit}>
                    {localDigits(item.unit, edition)}
                  </AppText>
                  <View style={styles.colRate}>
                    <AppText variant="label">
                      {item.buy !== null ? formatNpr(item.buy, edition, 2) : '—'}
                    </AppText>
                    {buyDelta ? (
                      <AppText
                        variant="caption"
                        style={{ color: (item.buy_change ?? 0) > 0 ? colors.success : colors.breaking }}>
                        {buyDelta}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={styles.colRate}>
                    <AppText variant="label">
                      {item.sell !== null ? formatNpr(item.sell, edition, 2) : '—'}
                    </AppText>
                    {sellDelta ? (
                      <AppText
                        variant="caption"
                        style={{ color: (item.sell_change ?? 0) > 0 ? colors.success : colors.breaking }}>
                        {sellDelta}
                      </AppText>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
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
  card: { padding: spacing.lg, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, gap: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pairRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  pickerCol: { flex: 1 },
  swapBtn: {
    width: 44,
    height: 48,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 2,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tableCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  tableHead: { paddingVertical: spacing.sm },
  colCurrency: { flex: 2.1 },
  colUnit: { flex: 0.65, textAlign: 'center' },
  colRate: { flex: 1.15, alignItems: 'flex-end' },
});
