export interface ForecastPoint {
  month: string; // YYYY-MM
  projectedNet: number;
  projectedTotalBalance: number;
}

/**
 * Pure projectie: vanaf het huidige saldo, tel elke maand het gemiddelde netto op.
 * `fromMonthIndex` is 0-gebaseerd (0 = januari). De eerste punt is de volgende maand.
 */
export function projectForecast(
  currentTotalBalance: number,
  avgMonthlyNet: number,
  horizonMonths: number,
  fromYear: number,
  fromMonthIndex: number,
): ForecastPoint[] {
  const points: ForecastPoint[] = [];
  let running = currentTotalBalance;
  for (let i = 1; i <= horizonMonths; i++) {
    const d = new Date(fromYear, fromMonthIndex + i, 1);
    running += avgMonthlyNet;
    points.push({
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      projectedNet: avgMonthlyNet,
      projectedTotalBalance: running,
    });
  }
  return points;
}
