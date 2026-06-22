/** Volgende maand als 'YYYY-MM'. */
export function nextMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m, 1); // m is 1-gebaseerd ⇒ dit is de volgende maand
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Welke maanden (YYYY-MM) moeten nog gegenereerd worden, t/m de huidige maand?
 * - Start: maand na de laatst gegenereerde, anders de startmaand, anders nu.
 * - Eind: huidige maand, of eerder als er een einddatum is.
 */
export function monthsToGenerate(
  opts: { startDate: string | null; endDate: string | null; lastGeneratedMonth: string | null },
  currentMonth: string,
): string[] {
  const startMonth = opts.lastGeneratedMonth
    ? nextMonth(opts.lastGeneratedMonth)
    : opts.startDate
      ? opts.startDate.slice(0, 7)
      : currentMonth;

  let endMonth = currentMonth;
  if (opts.endDate && opts.endDate.slice(0, 7) < endMonth) {
    endMonth = opts.endDate.slice(0, 7);
  }

  const months: string[] = [];
  let cur = startMonth;
  // 'YYYY-MM' vergelijkt lexicografisch correct. Cap als veiligheid.
  for (let i = 0; cur <= endMonth && i < 600; i++) {
    months.push(cur);
    cur = nextMonth(cur);
  }
  return months;
}
