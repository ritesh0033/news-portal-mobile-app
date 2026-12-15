import { nepalTodayIso } from '@/lib/format';
import { TOLA_IN_GRAMS } from '@/lib/rates';
import type { BullionPayload, BullionRateItem, ForexPayload, ForexRateItem } from './types';

const CURRENCY_NAMES_NP: Record<string, string> = {
  INR: 'भारतीय रुपैयाँ',
  USD: 'अमेरिकी डलर',
  EUR: 'युरोपेली युरो',
  GBP: 'पाउण्ड स्टर्लिङ',
  CHF: 'स्विस फ्र्याङ्क',
  AUD: 'अष्ट्रेलियन डलर',
  CAD: 'क्यानेडियन डलर',
  SGD: 'सिंगापुर डलर',
  JPY: 'जापानी येन',
  CNY: 'चिनियाँ युआन',
  SAR: 'साउदी रियाल',
  QAR: 'कतारी रियाल',
  THB: 'थाई भाट',
  AED: 'युएई दिराम',
  MYR: 'मलेसियन रिङ्गेट',
  KRW: 'दक्षिण कोरियन वन',
  SEK: 'स्विडिस क्रोनर',
  DKK: 'डेनिस क्रोनर',
  HKD: 'हङकङ डलर',
  KWD: 'कुवेती दिनार',
  BHD: 'बहराइन दिनार',
  OMR: 'ओमानी रियाल',
};

function toNum(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '' || raw === '-') return null;
  const parsed = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(parsed) ? Math.round(parsed * 10000) / 10000 : null;
}

interface NrbEntry {
  date?: string;
  published_on?: string;
  modified_on?: string;
  rates?: {
    currency?: { iso3?: string; name?: string; unit?: number };
    buy?: string | number | null;
    sell?: string | number | null;
  }[];
}

export function parseNrbForexPayload(json: unknown, targetDate?: string): ForexPayload | null {
  const payload = (json as { data?: { payload?: NrbEntry[] } } | null)?.data?.payload;
  if (!Array.isArray(payload) || payload.length === 0) return null;

  const sorted = [...payload]
    .filter((entry) => typeof entry?.date === 'string' && Array.isArray(entry.rates))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (sorted.length === 0) return null;

  const currentIdx = targetDate ? Math.max(0, sorted.findIndex((e) => e.date === targetDate)) : 0;
  const current = sorted[currentIdx];
  const previous = sorted[currentIdx + 1] ?? null;

  const prevByCode = new Map<string, { buy: number | null; sell: number | null }>();
  for (const row of previous?.rates ?? []) {
    const code = row.currency?.iso3?.toUpperCase().trim();
    if (code) prevByCode.set(code, { buy: toNum(row.buy), sell: toNum(row.sell) });
  }

  const rates: ForexRateItem[] = [];
  for (const row of current.rates ?? []) {
    const code = row.currency?.iso3?.toUpperCase().trim();
    if (!code) continue;
    const buy = toNum(row.buy);
    const sell = toNum(row.sell);
    if (buy === null && sell === null) continue;
    const prev = prevByCode.get(code);
    const nameEn = (row.currency?.name ?? code).trim();
    rates.push({
      currency_code: code,
      currency_name: nameEn,
      currency_name_np: CURRENCY_NAMES_NP[code] ?? nameEn,
      unit: Number(row.currency?.unit) || 1,
      buy,
      sell,
      buy_change: prev && buy !== null && prev.buy !== null ? Math.round((buy - prev.buy) * 10000) / 10000 : null,
      sell_change: prev && sell !== null && prev.sell !== null ? Math.round((sell - prev.sell) * 10000) / 10000 : null,
    });
  }

  if (rates.length === 0 || !current.date) return null;

  return {
    rate_date: current.date,
    previous_date: previous?.date ?? null,
    published_on: current.published_on ?? current.modified_on ?? '',
    source: 'NRB',
    fetched_at: new Date().toISOString(),
    rates,
  };
}

interface FenegosidaRow {
  todayDate?: string;
  yestardayDate?: string;
  yesterdayDate?: string;
  rateType?: string;
  todayBaseRatePerGram?: number | string;
  yestardayBaseRatePerGram?: number | string;
  yesterdayBaseRatePerGram?: number | string;
}

function to10gString(perTola: number | null): string | null {
  if (perTola === null || !Number.isFinite(perTola)) return null;
  return ((perTola * 10) / TOLA_IN_GRAMS).toFixed(2);
}

function deltaString(curr: number | null, prev: number | null): string | null {
  if (curr === null || prev === null) return null;
  return (curr - prev).toFixed(2);
}

function validFloor(raw: unknown, floor: number): number | null {
  const num = toNum(raw);
  return num !== null && num >= floor ? num : null;
}

function nepalIsoFromApiTimestamp(raw: unknown): string | null {
  if (!raw) return null;
  const ms = Date.parse(String(raw));
  if (Number.isFinite(ms)) return nepalTodayIso(new Date(ms));
  const slice = String(raw).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(slice) ? slice : null;
}

export function parseFenegosidaDashboard(json: unknown): BullionPayload | null {
  if (!Array.isArray(json) || json.length === 0) return null;

  let todayDate: string | null = null;
  let yesterdayDate: string | null = null;
  let updatedAt = new Date().toISOString();
  let todayHallmark: number | null = null;
  let todayTejabi: number | null = null;
  let todaySilver: number | null = null;
  let prevHallmark: number | null = null;
  let prevTejabi: number | null = null;
  let prevSilver: number | null = null;

  for (const row of json as FenegosidaRow[]) {
    const type = String(row?.rateType ?? '');
    if (!type.includes('१ तोला') && !type.toLowerCase().includes('1 tola')) continue;

    todayDate = todayDate ?? nepalIsoFromApiTimestamp(row.todayDate);
    yesterdayDate = yesterdayDate ?? nepalIsoFromApiTimestamp(row.yestardayDate ?? row.yesterdayDate);
    if (row.todayDate) updatedAt = String(row.todayDate);

    const lower = type.toLowerCase();
    if (type.includes('छापावाल') || lower.includes('hallmark') || lower.includes('fine')) {
      todayHallmark = validFloor(row.todayBaseRatePerGram, 50_000);
      prevHallmark = validFloor(row.yestardayBaseRatePerGram ?? row.yesterdayBaseRatePerGram, 50_000);
    } else if (type.includes('तेजाबी') || lower.includes('tejabi')) {
      todayTejabi = validFloor(row.todayBaseRatePerGram, 50_000);
      prevTejabi = validFloor(row.yestardayBaseRatePerGram ?? row.yesterdayBaseRatePerGram, 50_000);
    } else if (type.includes('चाँदी') || lower.includes('silver')) {
      todaySilver = validFloor(row.todayBaseRatePerGram, 500);
      prevSilver = validFloor(row.yestardayBaseRatePerGram ?? row.yesterdayBaseRatePerGram, 500);
    }
  }

  if (todayHallmark === null || todaySilver === null) return null;

  const latest: BullionRateItem = {
    rate_date: todayDate ?? nepalTodayIso(),
    hallmark_gold_tola: todayHallmark.toFixed(2),
    tejabi_gold_tola: todayTejabi !== null ? todayTejabi.toFixed(2) : null,
    silver_tola: todaySilver.toFixed(2),
    hallmark_gold_10g: to10gString(todayHallmark),
    tejabi_gold_10g: to10gString(todayTejabi),
    silver_10g: to10gString(todaySilver),
    hallmark_gold_change: deltaString(todayHallmark, prevHallmark),
    tejabi_gold_change: deltaString(todayTejabi, prevTejabi),
    silver_change: deltaString(todaySilver, prevSilver),
    source: 'FENEGOSIDA',
    notes: '',
    updated_at: updatedAt,
  };

  const history: BullionRateItem[] = [latest];
  if (yesterdayDate && prevHallmark !== null && prevSilver !== null) {
    history.push({
      rate_date: yesterdayDate,
      hallmark_gold_tola: prevHallmark.toFixed(2),
      tejabi_gold_tola: prevTejabi !== null ? prevTejabi.toFixed(2) : null,
      silver_tola: prevSilver.toFixed(2),
      hallmark_gold_10g: to10gString(prevHallmark),
      tejabi_gold_10g: to10gString(prevTejabi),
      silver_10g: to10gString(prevSilver),
      hallmark_gold_change: null,
      tejabi_gold_change: null,
      silver_change: null,
      source: 'FENEGOSIDA',
      notes: '',
      updated_at: updatedAt,
    });
  }

  return { latest, history };
}
