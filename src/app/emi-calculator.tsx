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
import { calculateEmi, type EmiTenureUnit, formatNpr, parseNumericInput } from '@/lib/rates';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function EmiCalculatorScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();

  const [principalInput, setPrincipalInput] = useState('1000000');
  const [rateInput, setRateInput] = useState('11.5');
  const [tenureInput, setTenureInput] = useState('5');
  const [tenureUnit, setTenureUnit] = useState<EmiTenureUnit>('years');

  const principal = useMemo(() => parseNumericInput(principalInput), [principalInput]);
  const calc = useMemo(
    () =>
      calculateEmi({
        principal,
        annualRatePercent: parseNumericInput(rateInput),
        tenure: parseNumericInput(tenureInput),
        tenureUnit,
      }),
    [principal, rateInput, tenureInput, tenureUnit],
  );

  const principalShare = calc.totalPayment > 0 ? (principal / calc.totalPayment) * 100 : 100;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('emiCalculator') }} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="calculator-outline" size={20} color={colors.primary} />
            <AppText variant="subheading">{t('emiCalculator')}</AppText>
          </View>

          <TextField
            label={t('loanAmount')}
            value={principalInput}
            onChangeText={setPrincipalInput}
            keyboardType="decimal-pad"
            placeholder="1000000"
          />

          <View style={styles.pairRow}>
            <View style={styles.col}>
              <TextField
                label={t('annualInterestRate')}
                value={rateInput}
                onChangeText={setRateInput}
                keyboardType="decimal-pad"
                placeholder="11.5"
              />
            </View>
            <View style={styles.col}>
              <TextField
                label={t('loanTenure')}
                value={tenureInput}
                onChangeText={setTenureInput}
                keyboardType="decimal-pad"
                placeholder="5"
              />
            </View>
          </View>

          <Segmented<EmiTenureUnit>
            options={[
              { value: 'years', label: t('years') },
              { value: 'months', label: t('months') },
            ]}
            value={tenureUnit}
            onChange={setTenureUnit}
          />
        </View>

        <View style={[styles.resultCard, { backgroundColor: colors.brandSoft, borderColor: colors.brandBorder }]}>
          <AppText variant="caption" style={{ color: colors.brand, fontWeight: '700' }}>
            {t('monthlyEmi').toUpperCase()}
          </AppText>
          <AppText variant="title" style={{ color: colors.brand }}>
            {t('nprPrefix')} {formatNpr(calc.monthlyEmi, edition, 2)}
          </AppText>

          <View style={[styles.ratioTrack, { backgroundColor: colors.surfaceRaised }]}>
            <View style={[styles.ratioFill, { width: `${Math.min(100, Math.max(0, principalShare))}%`, backgroundColor: colors.indigo }]} />
          </View>

          <View style={styles.summaryRow}>
            <AppText variant="caption" tone="muted">
              {t('principalAmount')}
            </AppText>
            <AppText variant="label">
              {t('nprPrefix')} {formatNpr(principal, edition, 0)}
            </AppText>
          </View>
          <View style={styles.summaryRow}>
            <AppText variant="caption" tone="muted">
              {t('totalInterest')}
            </AppText>
            <AppText variant="label" style={{ color: colors.brand }}>
              {t('nprPrefix')} {formatNpr(calc.totalInterest, edition, 0)}
            </AppText>
          </View>
          <View style={[styles.summaryRow, styles.totalDivider, { borderTopColor: colors.brandBorder }]}>
            <AppText variant="label">{t('totalPayable')}</AppText>
            <AppText variant="subheading">
              {t('nprPrefix')} {formatNpr(calc.totalPayment, edition, 0)}
            </AppText>
          </View>
        </View>

        {calc.schedule.length > 0 ? (
          <View style={[styles.tableCard, { borderColor: colors.border, backgroundColor: colors.surfaceRaised }]}>
            <AppText variant="label" style={styles.tableTitle}>
              {t('yearlyBreakdown')}
            </AppText>
            <View style={[styles.tableRow, styles.tableHead, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="caption" tone="muted" style={styles.colYear}>
                {t('year')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colNum}>
                {t('principalPaid')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colNum}>
                {t('interestPaid')}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.colNum}>
                {t('balance')}
              </AppText>
            </View>
            {calc.schedule.map((row) => (
              <View key={row.year} style={[styles.tableRow, { borderColor: colors.border }]}>
                <AppText variant="caption" style={styles.colYear}>
                  {t('yearN', { n: localDigits(row.year, edition) })}
                </AppText>
                <AppText variant="caption" style={styles.colNum}>
                  {formatNpr(row.principalPaid, edition, 0)}
                </AppText>
                <AppText variant="caption" style={[styles.colNum, { color: colors.brand }]}>
                  {formatNpr(row.interestPaid, edition, 0)}
                </AppText>
                <AppText variant="caption" tone="muted" style={styles.colNum}>
                  {formatNpr(row.endingBalance, edition, 0)}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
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
  pairRow: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1 },
  resultCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
  },
  ratioTrack: {
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginVertical: spacing.sm,
  },
  ratioFill: { height: '100%' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  tableCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  tableTitle: { padding: spacing.md, paddingBottom: spacing.sm },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  tableHead: { paddingVertical: spacing.xs + 2 },
  colYear: { flex: 0.9 },
  colNum: { flex: 1.1, textAlign: 'right' },
});
