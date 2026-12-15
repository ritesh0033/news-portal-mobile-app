import { parseFenegosidaDashboard, parseNrbForexPayload } from './parsers';

describe('Direct rate parsers', () => {
  it('parses NRB forex payload and computes day-over-day changes', () => {
    const nrbJson = {
      data: {
        payload: [
          {
            date: '2026-12-13',
            rates: [{ currency: { iso3: 'USD', name: 'U.S. Dollar', unit: 1 }, buy: '134.00', sell: '134.60' }],
          },
          {
            date: '2026-12-14',
            published_on: '2026-12-14 00:00:00',
            rates: [
              { currency: { iso3: 'USD', name: 'U.S. Dollar', unit: 1 }, buy: '134.50', sell: '135.10' },
              { currency: { iso3: 'JPY', name: 'Japanese Yen', unit: 10 }, buy: '8.80', sell: '8.85' },
            ],
          },
        ],
      },
    };

    const parsed = parseNrbForexPayload(nrbJson);
    expect(parsed).not.toBeNull();
    expect(parsed?.rate_date).toBe('2026-12-14');
    expect(parsed?.previous_date).toBe('2026-12-13');
    expect(parsed?.rates[0].buy_change).toBe(0.5);
    expect(parsed?.rates[0].currency_name_np).toBe('अमेरिकी डलर');
    expect(parsed?.rates[1].unit).toBe(10);
  });

  it('parses FENEGOSIDA dashboard JSON and ignores placeholder tejabi 1.0', () => {
    const fenJson = [
      {
        todayDate: '2026-12-15T04:58:36.571+00:00',
        yestardayDate: '2026-12-14T05:08:15.019+00:00',
        rateType: 'छापावाल सुन (१ तोला)',
        todayBaseRatePerGram: 249300,
        yestardayBaseRatePerGram: 250900,
      },
      {
        todayDate: '2026-12-15T04:58:36.571+00:00',
        yestardayDate: '2026-12-14T05:08:15.019+00:00',
        rateType: 'असली चाँदी दर (१ तोला)',
        todayBaseRatePerGram: 3100,
        yestardayBaseRatePerGram: 3170,
      },
      {
        todayDate: '2026-12-15T04:58:36.571+00:00',
        yestardayDate: '2026-12-14T05:08:15.019+00:00',
        rateType: 'तेजाबी सुन(१ तोला)',
        todayBaseRatePerGram: 1,
        yestardayBaseRatePerGram: 1,
      },
    ];

    const parsed = parseFenegosidaDashboard(fenJson);
    expect(parsed).not.toBeNull();
    expect(parsed?.latest?.hallmark_gold_tola).toBe('249300.00');
    expect(parsed?.latest?.hallmark_gold_change).toBe('-1600.00');
    expect(parsed?.latest?.tejabi_gold_tola).toBeNull();
    expect(parsed?.latest?.silver_tola).toBe('3100.00');
    expect(parsed?.latest?.silver_change).toBe('-70.00');
    expect(parsed?.history).toHaveLength(2);
  });
});
