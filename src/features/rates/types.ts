// Normalized rate types parsed from NRB Forex and FENEGOSIDA APIs.

export interface ForexRateItem {
  currency_code: string;
  currency_name: string;
  currency_name_np: string;
  unit: number;
  buy: number | null;
  sell: number | null;
  buy_change: number | null;
  sell_change: number | null;
}

export interface ForexPayload {
  rate_date: string;
  previous_date: string | null;
  published_on: string;
  source: string;
  fetched_at: string;
  rates: ForexRateItem[];
}

export interface BullionRateItem {
  rate_date: string;
  hallmark_gold_tola: string;
  tejabi_gold_tola: string | null;
  silver_tola: string;
  hallmark_gold_10g: string | null;
  tejabi_gold_10g: string | null;
  silver_10g: string | null;
  hallmark_gold_change: string | null;
  tejabi_gold_change: string | null;
  silver_change: string | null;
  source: string;
  notes: string;
  updated_at: string;
}

export interface BullionPayload {
  latest: BullionRateItem | null;
  history: BullionRateItem[];
}
