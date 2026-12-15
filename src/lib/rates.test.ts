import {
  calculateBullionPrice,
  calculateEmi,
  calculateVat,
  convertAdToBs,
  convertBsToAd,
  convertForexAmount,
  formatNpr,
  TOLA_IN_GRAMS,
  weightToTola,
} from './rates';

describe('BS <-> AD date converter', () => {
  it('converts BS to AD and back symmetrically', () => {
    const ad = convertBsToAd(2083, 8, 29); // Poush 29, 2083 -> around Jan 2027
    expect(ad).not.toBeNull();
    if (!ad) return;
    const roundTrip = convertAdToBs(ad.adYear, ad.adMonthIndex, ad.adDay);
    expect(roundTrip?.bsKey).toBe(ad.bsKey);
  });

  it('rejects invalid calendar dates like Feb 30 or BS day 35', () => {
    expect(convertAdToBs(2026, 1, 30)).toBeNull();
    expect(convertBsToAd(2083, 0, 35)).toBeNull();
  });
});

describe('Forex converter', () => {
  const sampleRates = [
    { currency_code: 'USD', unit: 1, buy: 134.5, sell: 135.1 },
    { currency_code: 'JPY', unit: 10, buy: 8.8, sell: 8.85 },
  ];

  it('converts foreign to NPR accounting for unit', () => {
    expect(convertForexAmount({ amount: 100, fromCode: 'USD', toCode: 'NPR', mode: 'buy', rates: sampleRates })).toBeCloseTo(
      13450,
      4,
    );
    expect(convertForexAmount({ amount: 1000, fromCode: 'JPY', toCode: 'NPR', mode: 'sell', rates: sampleRates })).toBeCloseTo(
      885,
      4,
    );
  });

  it('converts NPR to foreign and cross-currency via NPR', () => {
    expect(convertForexAmount({ amount: 13510, fromCode: 'NPR', toCode: 'USD', mode: 'sell', rates: sampleRates })).toBeCloseTo(
      100,
      4,
    );
    expect(convertForexAmount({ amount: 100, fromCode: 'USD', toCode: 'JPY', mode: 'buy', rates: sampleRates })).toBeCloseTo(
      (100 * 134.5) / (8.8 / 10),
      4,
    );
  });
});

describe('Bullion calculator', () => {
  it('converts units to tola accurately', () => {
    expect(weightToTola(TOLA_IN_GRAMS, 'gram')).toBeCloseTo(1, 6);
    expect(weightToTola(50, 'lal')).toBeCloseTo(0.5, 6);
    expect(weightToTola(8, 'anna')).toBeCloseTo(0.5, 6);
  });

  it('calculates base, wastage, and making charge', () => {
    const res = calculateBullionPrice({
      weight: 1,
      unit: 'tola',
      ratePerTola: 160000,
      wastagePercent: 10,
      makingCharge: 2500,
    });
    expect(res.basePrice).toBeCloseTo(160000, 2);
    expect(res.wastageAmount).toBeCloseTo(16000, 2);
    expect(res.totalPrice).toBeCloseTo(178500, 2);
  });

  it('formats NPR with Nepali grouping and Devanagari digits', () => {
    expect(formatNpr(161250.5, 'en')).toBe('1,61,250.50');
    expect(formatNpr(161250.5, 'ne')).toBe('१,६१,२५०.५०');
  });
});

describe('VAT calculator', () => {
  it('adds 13% VAT in exclusive mode', () => {
    const res = calculateVat({ amount: 1000, ratePercent: 13, mode: 'exclusive' });
    expect(res.baseAmount).toBeCloseTo(1000, 2);
    expect(res.vatAmount).toBeCloseTo(130, 2);
    expect(res.totalAmount).toBeCloseTo(1130, 2);
  });

  it('extracts 13% VAT in inclusive mode', () => {
    const res = calculateVat({ amount: 1130, ratePercent: 13, mode: 'inclusive' });
    expect(res.baseAmount).toBeCloseTo(1000, 2);
    expect(res.vatAmount).toBeCloseTo(130, 2);
    expect(res.totalAmount).toBeCloseTo(1130, 2);
  });
});

describe('EMI calculator', () => {
  it('computes monthly EMI, total interest, and amortization schedule', () => {
    const res = calculateEmi({ principal: 1000000, annualRatePercent: 12, tenure: 2, tenureUnit: 'years' });
    expect(res.months).toBe(24);
    expect(res.monthlyEmi).toBeCloseTo(47073.47, 1);
    expect(res.totalPayment).toBeCloseTo(res.monthlyEmi * 24, 1);
    expect(res.totalInterest).toBeCloseTo(res.totalPayment - 1000000, 1);
    expect(res.schedule).toHaveLength(2);
    expect(res.schedule[1].endingBalance).toBeCloseTo(0, 1);
  });

  it('handles 0% interest cleanly', () => {
    const res = calculateEmi({ principal: 120000, annualRatePercent: 0, tenure: 12, tenureUnit: 'months' });
    expect(res.monthlyEmi).toBeCloseTo(10000, 2);
    expect(res.totalInterest).toBe(0);
  });
});
