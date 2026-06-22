import { monthsToGenerate, nextMonth } from './recurring-schedule';

describe('nextMonth', () => {
  it('telt een maand op', () => {
    expect(nextMonth('2026-06')).toBe('2026-07');
  });
  it('rolt over het jaareinde', () => {
    expect(nextMonth('2026-12')).toBe('2027-01');
  });
});

describe('monthsToGenerate', () => {
  it('genereert vanaf startDate t/m huidige maand', () => {
    const r = monthsToGenerate({ startDate: '2026-04-01', endDate: null, lastGeneratedMonth: null }, '2026-06');
    expect(r).toEqual(['2026-04', '2026-05', '2026-06']);
  });

  it('gaat verder na de laatst gegenereerde maand', () => {
    const r = monthsToGenerate({ startDate: '2026-01-01', endDate: null, lastGeneratedMonth: '2026-04' }, '2026-06');
    expect(r).toEqual(['2026-05', '2026-06']);
  });

  it('genereert niets als alles al gegenereerd is', () => {
    const r = monthsToGenerate({ startDate: null, endDate: null, lastGeneratedMonth: '2026-06' }, '2026-06');
    expect(r).toEqual([]);
  });

  it('respecteert de einddatum', () => {
    const r = monthsToGenerate({ startDate: '2026-01-01', endDate: '2026-03-31', lastGeneratedMonth: null }, '2026-06');
    expect(r).toEqual(['2026-01', '2026-02', '2026-03']);
  });

  it('zonder startDate begint het bij de huidige maand', () => {
    const r = monthsToGenerate({ startDate: null, endDate: null, lastGeneratedMonth: null }, '2026-06');
    expect(r).toEqual(['2026-06']);
  });
});
