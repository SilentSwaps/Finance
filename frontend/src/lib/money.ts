// Bedragen worden als centen (integer) verstuurd/ontvangen; UI toont euro's.

export function centsToEuro(cents: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

export function euroToCents(euro: string | number): number {
  const value = typeof euro === 'string' ? Number(euro.replace(',', '.')) : euro;
  return Math.round(value * 100);
}
