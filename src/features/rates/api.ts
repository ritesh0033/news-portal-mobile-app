import { fetchWithTimeout } from '@/api/http';
import { nepalTodayIso } from '@/lib/format';
import { parseFenegosidaDashboard, parseNrbForexPayload } from './parsers';
import type { BullionPayload, ForexPayload } from './types';

const NRB_FOREX_URL = 'https://www.nrb.org.np/api/forex/v1/rates';
const FENEGOSIDA_TODAY_URL = 'https://api.fenegosida.org/api/website/v1/Dashboard/today';

export async function getForexRates(date?: string, signal?: AbortSignal): Promise<ForexPayload> {
  const end = date ?? nepalTodayIso();
  const endMs = Date.parse(`${end}T00:00:00Z`);
  const from = Number.isFinite(endMs) ? nepalTodayIso(new Date(endMs - 10 * 86_400_000)) : end;
  const url = `${NRB_FOREX_URL}?page=1&per_page=10&from=${encodeURIComponent(from)}&to=${encodeURIComponent(end)}`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, signal);
  if (!res.ok) throw new Error(`NRB forex HTTP ${res.status}`);
  const parsed = parseNrbForexPayload(await res.json(), date);
  if (!parsed) throw new Error('NRB forex returned empty data');
  return parsed;
}

export async function getBullionRates(_date?: string, signal?: AbortSignal): Promise<BullionPayload> {
  const res = await fetchWithTimeout(FENEGOSIDA_TODAY_URL, { headers: { Accept: 'application/json' } }, signal);
  if (!res.ok) throw new Error(`FENEGOSIDA HTTP ${res.status}`);
  const parsed = parseFenegosidaDashboard(await res.json());
  if (!parsed) throw new Error('FENEGOSIDA returned empty bullion data');
  return parsed;
}
