import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Segmented } from '@/components/ui/Segmented';
import { TextField } from '@/components/ui/TextField';
import { useT } from '@/i18n';
import { localDigits } from '@/lib/format';
import { calculateVat, formatNpr, parseNumericInput, type VatMode } from '@/lib/rates';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function VatCalculatorScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();

  const [mode, setMode] = useState<VatMode>('exclusive');
  const [amountInput, setAmountInput] = useState('1000');
  const [rateInput, setRateInput] = useState('13');

  const result = useMemo(
    () =>
      calculateVat({
        amount: parseNumericInput(amountInput),
        ratePercent: parseNumericInput(rateInput),
        mode,
      }),
    [amountInput, rateInput, mode],
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('vatCalculator') }} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="receipt-outline" size={20} color={colors.primary} />
            <AppText variant="subheading">{t('vatCalculator')}</AppText>
          </View>

          <Segmented<VatMode>
            options={[
              { value: 'exclusive', label: t('vatModeExclusive') },
              { value: 'inclusive', label: t('vatModeInclusive') },
            ]}
            value={mode}
            onChange={setMode}
          />

          <TextField
            label={mode === 'exclusive' ? t('amountBeforeVat') : t('totalWithVat')}
            value={amountInput}
            onChangeText={setAmountInput}
            keyboardType="decimal-pad"
            placeholder="1000"
          />

          <TextField
            label={t('vatRatePercent')}
            value={rateInput}
            onChangeText={setRateInput}
            keyboardType="decimal-pad"
            placeholder="13"
          />

          <AppText variant="caption" tone="muted">
            {t('nepalStandardVatHint')}
          </AppText>
        </View>

        <View style={[styles.resultCard, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
          <View style={styles.row}>
            <AppText variant="label" tone="muted">
              {t('amountBeforeVat')}
            </AppText>
            <AppText variant="subheading">
              {t('nprPrefix')} {formatNpr(result.baseAmount, edition, 2)}
            </AppText>
          </View>

          <View style={styles.row}>
            <AppText variant="label" tone="muted">
              {t('vatAmount')} ({localDigits(result.ratePercent, edition)}%)
            </AppText>
            <AppText variant="subheading" style={{ color: colors.brand }}>
              {t('nprPrefix')} {formatNpr(result.vatAmount, edition, 2)}
            </AppText>
          </View>

          <View style={[styles.totalRow, { borderTopColor: colors.brandBorder }]}>
            <AppText variant="label">{t('totalWithVat')}</AppText>
            <AppText variant="heading" style={{ color: colors.brand }}>
              {t('nprPrefix')} {formatNpr(result.totalAmount, edition, 2)}
            </AppText>
          </View>
        </View>
        </View>
        <SiteFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.lg },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  resultCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  totalRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
