import { projectForecast } from './forecast';

describe('projectForecast', () => {
  it('telt het gemiddelde netto per maand op vanaf de volgende maand', () => {
    const points = projectForecast(100000, 5000, 3, 2026, 5); // juni (index 5)
    expect(points).toHaveLength(3);
    expect(points[0]).toEqual({ month: '2026-07', projectedNet: 5000, projectedTotalBalance: 105000 });
    expect(points[1].projectedTotalBalance).toBe(110000);
    expect(points[2].projectedTotalBalance).toBe(115000);
  });

  it('rolt over het jaareinde heen', () => {
    const points = projectForecast(0, 0, 2, 2026, 11); // december (index 11)
    expect(points[0].month).toBe('2027-01');
    expect(points[1].month).toBe('2027-02');
  });

  it('verwerkt een negatief gemiddelde (saldo daalt)', () => {
    const points = projectForecast(10000, -4000, 2, 2026, 0);
    expect(points[0].projectedTotalBalance).toBe(6000);
    expect(points[1].projectedTotalBalance).toBe(2000);
  });
});
