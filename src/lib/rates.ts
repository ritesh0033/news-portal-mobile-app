import NepaliDate from 'nepali-datetime';
import type { Edition } from './edition';
import { bsDateKey, englishWeekday, formatBsDate, nepaliWeekday, toDevanagariDigits } from './format';

export const TOLA_IN_GRAMS = 11.6638038;
export const LAL_PER_TOLA = 100;
export const ANNA_PER_TOLA = 16;

export interface MonthOption {
  index: number; // 0-based
  en: string;
  np: string;
}

export const BS_MONTHS: MonthOption[] = [
  { index: 0, en: 'Baisakh', np: 'बैशाख' },
  { index: 1, en: 'Jestha', np: 'जेठ' },
  { index: 2, en: 'Ashadh', np: 'असार' },
  { index: 3, en: 'Shrawan', np: 'साउन' },
  { index: 4, en: 'Bhadra', np: 'भदौ' },
  { index: 5, en: 'Ashwin', np: 'असोज' },
  { index: 6, en: 'Kartik', np: 'कार्तिक' },
  { index: 7, en: 'Mangsir', np: 'मंसिर' },
  { index: 8, en: 'Poush', np: 'पुष' },
  { index: 9, en: 'Magh', np: 'माघ' },
  { index: 10, en: 'Falgun', np: 'फागुन' },
  { index: 11, en: 'Chaitra', np: 'चैत' },
];

export const AD_MONTHS: MonthOption[] = [
  { index: 0, en: 'January', np: 'जनवरी' },
  { index: 1, en: 'February', np: 'फेब्रुअरी' },
  { index: 2, en: 'March', np: 'मार्च' },
  { index: 3, en: 'April', np: 'अप्रिल' },
  { index: 4, en: 'May', np: 'मे' },
  { index: 5, en: 'June', np: 'जुन' },
  { index: 6, en: 'July', np: 'जुलाई' },
  { index: 7, en: 'August', np: 'अगस्ट' },
  { index: 8, en: 'September', np: 'सेप्टेम्बर' },
  { index: 9, en: 'October', np: 'अक्टोबर' },
  { index: 10, en: 'November', np: 'नोभेम्बर' },
  { index: 11, en: 'December', np: 'डिसेम्बर' },
];

export interface ConvertedDate {
  bsKey: string;
  adIso: string;
  bsYear: number;
  bsMonthIndex: number;
  bsDay: number;
  adYear: number;
  adMonthIndex: number;
  adDay: number;
  weekday: number;
  bsLabelEn: string;
  bsLabelNp: string;
  adLabelEn: string;
  adLabelNp: string;
  weekdayEn: string;
  weekdayNp: string;
}

export function getBsYearBounds(): { minYear: number; maxYear: number } {
  return {
    minYear: NepaliDate.minSupportedNepaliDate().getYear(),
    maxYear: NepaliDate.maxSupportedNepaliDate().getYear(),
  };
}

export function getAdYearBounds(): { minYear: number; maxYear: number } {
  return {
    minYear: NepaliDate.minSupportedDate().getUTCFullYear() + 1,
    maxYear: NepaliDate.maxSupportedDate().getUTCFullYear() - 1,
  };
}

export function getBsDaysInMonth(year: number, monthIndex: number): number {
  try {
    return NepaliDate.getDaysOfMonth(year, monthIndex);
  } catch {
    return 30;
  }
}

export function getAdDaysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function buildConvertedDate(nd: NepaliDate): ConvertedDate {
  const bsYear = nd.getYear();
  const bsMonthIndex = nd.getMonth();
  const bsDay = nd.getDate();
  const adYear = nd.getEnglishYear();
  const adMonthIndex = nd.getEnglishMonth();
  const adDay = nd.getEnglishDate();
  const weekday = nd.getDay();

  const adMonthEn = AD_MONTHS[adMonthIndex]?.en ?? '';
  const adMonthNp = AD_MONTHS[adMonthIndex]?.np ?? '';

  return {
    bsKey: bsDateKey(nd),
    adIso: `${adYear}-${String(adMonthIndex + 1).padStart(2, '0')}-${String(adDay).padStart(2, '0')}`,
    bsYear,
    bsMonthIndex,
    bsDay,
    adYear,
    adMonthIndex,
    adDay,
    weekday,
    bsLabelEn: formatBsDate(nd, 'en'),
    bsLabelNp: formatBsDate(nd, 'ne'),
    adLabelEn: `${adMonthEn} ${adDay}, ${adYear}`,
    adLabelNp: `${adMonthNp} ${toDevanagariDigits(adDay)}, ${toDevanagariDigits(adYear)}`,
    weekdayEn: englishWeekday(weekday),
    weekdayNp: nepaliWeekday(weekday),
  };
}

export function convertBsToAd(year: number, monthIndex: number, day: number): ConvertedDate | null {
  if (monthIndex < 0 || monthIndex > 11 || day < 1) return null;
  try {
    const maxDay = NepaliDate.getDaysOfMonth(year, monthIndex);
    if (day > maxDay) return null;
    const nd = new NepaliDate(year, monthIndex, day);
    return buildConvertedDate(nd);
  } catch {
    return null;
  }
}

export function convertAdToBs(year: number, monthIndex: number, day: number): ConvertedDate | null {
  if (monthIndex < 0 || monthIndex > 11 || day < 1) return null;
  const check = new Date(Date.UTC(year, monthIndex, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== monthIndex ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  try {
    const nd = NepaliDate.fromEnglishDate(year, monthIndex, day);
    return buildConvertedDate(nd);
  } catch {
    return null;
  }
}

export interface ForexCalculableRate {
  currency_code: string;
  unit: number;
  buy: number | null;
  sell: number | null;
}

export type ForexRateMode = 'buy' | 'sell';

function perUnitRate(rate: ForexCalculableRate, mode: ForexRateMode): number | null {
  const raw = mode === 'buy' ? (rate.buy ?? rate.sell) : (rate.sell ?? rate.buy);
  if (raw === null || !Number.isFinite(raw) || raw <= 0 || rate.unit <= 0) return null;
  return raw / rate.unit;
}

export function convertForexAmount(params: {
  amount: number;
  fromCode: string;
  toCode: string;
  mode: ForexRateMode;
  rates: ForexCalculableRate[];
}): number | null {
  const { amount, fromCode, toCode, mode, rates } = params;
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (fromCode === toCode) return amount;

  const byCode = new Map(rates.map((r) => [r.currency_code, r]));

  let nprAmount: number;
  if (fromCode === 'NPR') {
    nprAmount = amount;
  } else {
    const fromRate = byCode.get(fromCode);
    const perUnit = fromRate ? perUnitRate(fromRate, mode) : null;
    if (perUnit === null) return null;
    nprAmount = amount * perUnit;
  }

  if (toCode === 'NPR') return nprAmount;

  const toRate = byCode.get(toCode);
  const toPerUnit = toRate ? perUnitRate(toRate, mode) : null;
  if (toPerUnit === null) return null;
  return nprAmount / toPerUnit;
}

export type BullionWeightUnit = 'tola' | 'gram' | 'lal' | 'anna';

export function weightToTola(weight: number, unit: BullionWeightUnit): number {
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  switch (unit) {
    case 'tola':
      return weight;
    case 'gram':
      return weight / TOLA_IN_GRAMS;
    case 'lal':
      return weight / LAL_PER_TOLA;
    case 'anna':
      return weight / ANNA_PER_TOLA;
  }
}

export function tolaToAllUnits(tola: number): Record<BullionWeightUnit, number> {
  const safe = Number.isFinite(tola) && tola > 0 ? tola : 0;
  return {
    tola: safe,
    gram: safe * TOLA_IN_GRAMS,
    lal: safe * LAL_PER_TOLA,
    anna: safe * ANNA_PER_TOLA,
  };
}

export interface BullionCalculation {
  tola: number;
  equivalents: Record<BullionWeightUnit, number>;
  basePrice: number;
  wastageAmount: number;
  makingCharge: number;
  totalPrice: number;
}

export function calculateBullionPrice(params: {
  weight: number;
  unit: BullionWeightUnit;
  ratePerTola: number;
  wastagePercent?: number;
  makingCharge?: number;
}): BullionCalculation {
  const tola = weightToTola(params.weight, params.unit);
  const rate = Number.isFinite(params.ratePerTola) && params.ratePerTola > 0 ? params.ratePerTola : 0;
  const wastagePct =
    params.wastagePercent !== undefined && Number.isFinite(params.wastagePercent) && params.wastagePercent > 0
      ? params.wastagePercent
      : 0;
  const making =
    params.makingCharge !== undefined && Number.isFinite(params.makingCharge) && params.makingCharge > 0
      ? params.makingCharge
      : 0;

  const basePrice = tola * rate;
  const wastageAmount = basePrice * (wastagePct / 100);
  const totalPrice = basePrice + wastageAmount + (tola > 0 ? making : 0);

  return {
    tola,
    equivalents: tolaToAllUnits(tola),
    basePrice,
    wastageAmount,
    makingCharge: tola > 0 ? making : 0,
    totalPrice,
  };
}

/** Formats NPR currency cleanly without Intl (Hermes-safe). Uses Indian/Nepali 3,2,2 comma grouping. */
export function formatNpr(amount: number, edition: Edition, decimals = 2): string {
  if (!Number.isFinite(amount)) return edition === 'ne' ? '०' : '0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const grouped = groupNepaliDigits(intPart);
  const formatted = decimals > 0 && decPart ? `${sign}${grouped}.${decPart}` : `${sign}${grouped}`;
  return edition === 'ne' ? toDevanagariDigits(formatted) : formatted;
}

function groupNepaliDigits(intStr: string): string {
  if (intStr.length <= 3) return intStr;
  const lastThree = intStr.slice(-3);
  const rest = intStr.slice(0, -3);
  const pairs: string[] = [];
  for (let i = rest.length; i > 0; i -= 2) {
    pairs.unshift(rest.slice(Math.max(0, i - 2), i));
  }
  return `${pairs.join(',')},${lastThree}`;
}

export function formatDecimal(value: number, edition: Edition, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return edition === 'ne' ? '०' : '0';
  const fixed = value.toFixed(maxDecimals).replace(/\.?0+$/, '');
  return edition === 'ne' ? toDevanagariDigits(fixed) : fixed;
}

export function toAsciiDigits(raw: string): string {
  return raw.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
}

export function parseNumericInput(raw: string): number {
  const cleaned = toAsciiDigits(raw).replace(/,/g, '').trim();
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function formatSignedDelta(delta: number | null, edition: Edition, decimals = 2): string | null {
  if (delta === null || !Number.isFinite(delta) || delta === 0) return null;
  const prefix = delta > 0 ? '+' : '-';
  return `${prefix}${formatNpr(Math.abs(delta), edition, decimals)}`;
}

export type VatMode = 'exclusive' | 'inclusive';

export interface VatCalculation {
  baseAmount: number;
  vatAmount: number;
  totalAmount: number;
  ratePercent: number;
}

export function calculateVat(params: { amount: number; ratePercent: number; mode: VatMode }): VatCalculation {
  const amount = Number.isFinite(params.amount) && params.amount > 0 ? params.amount : 0;
  const ratePercent = Number.isFinite(params.ratePercent) && params.ratePercent >= 0 ? params.ratePercent : 0;
  const ratio = ratePercent / 100;

  if (amount === 0) {
    return { baseAmount: 0, vatAmount: 0, totalAmount: 0, ratePercent };
  }

  if (params.mode === 'inclusive') {
    const baseAmount = ratio > 0 ? amount / (1 + ratio) : amount;
    const vatAmount = amount - baseAmount;
    return { baseAmount, vatAmount, totalAmount: amount, ratePercent };
  }

  const vatAmount = amount * ratio;
  return { baseAmount: amount, vatAmount, totalAmount: amount + vatAmount, ratePercent };
}

export type EmiTenureUnit = 'years' | 'months';

export interface EmiYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  endingBalance: number;
}

export interface EmiCalculation {
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  months: number;
  schedule: EmiYearRow[];
}

export function calculateEmi(params: {
  principal: number;
  annualRatePercent: number;
  tenure: number;
  tenureUnit: EmiTenureUnit;
}): EmiCalculation {
  const principal = Number.isFinite(params.principal) && params.principal > 0 ? params.principal : 0;
  const annualRate =
    Number.isFinite(params.annualRatePercent) && params.annualRatePercent > 0 ? params.annualRatePercent : 0;
  const rawTenure = Number.isFinite(params.tenure) && params.tenure > 0 ? params.tenure : 0;
  const months = Math.min(600, Math.max(0, Math.round(params.tenureUnit === 'years' ? rawTenure * 12 : rawTenure)));

  if (principal === 0 || months === 0) {
    return { monthlyEmi: 0, totalPayment: 0, totalInterest: 0, months: 0, schedule: [] };
  }

  const monthlyRate = annualRate / 12 / 100;
  let monthlyEmi: number;
  if (monthlyRate === 0) {
    monthlyEmi = principal / months;
  } else {
    const factor = Math.pow(1 + monthlyRate, months);
    monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
  }

  const totalPayment = monthlyEmi * months;
  const totalInterest = Math.max(0, totalPayment - principal);

  const schedule: EmiYearRow[] = [];
  let balance = principal;
  let yearPrincipal = 0;
  let yearInterest = 0;

  for (let m = 1; m <= months; m += 1) {
    const interest = balance * monthlyRate;
    const principalPart = Math.min(balance, monthlyEmi - interest);
    balance = Math.max(0, balance - principalPart);
    yearPrincipal += principalPart;
    yearInterest += interest;

    if (m % 12 === 0 || m === months) {
      schedule.push({
        year: Math.ceil(m / 12),
        principalPaid: yearPrincipal,
        interestPaid: yearInterest,
        endingBalance: balance,
      });
      yearPrincipal = 0;
      yearInterest = 0;
    }
  }

  return { monthlyEmi, totalPayment, totalInterest, months, schedule };
}

