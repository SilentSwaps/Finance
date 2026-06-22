import { createHash } from 'crypto';
import { TxnType } from './enums';

export interface ParsedRow {
  date: string; // YYYY-MM-DD
  amountCents: number; // ondertekend: < 0 = uitgave
  type: TxnType.INCOME | TxnType.EXPENSE;
  description: string;
  merchant: string; // groeperingssleutel (tegenpartij)
  externalRef: string;
}

/** "01-05-2026" → "2026-05-01" */
function toIsoDate(d: string): string {
  const [dd, mm, yyyy] = d.split('-');
  return `${yyyy}-${mm}-${dd}`;
}

/** Merchant uit de omschrijving: alles vóór '>' (BEA-betalingen), anders de hele tekst. */
function deriveMerchant(omschrijving: string): string {
  const head = omschrijving.includes('>') ? omschrijving.split('>')[0] : omschrijving;
  return head.replace(/\s+/g, ' ').trim();
}

/**
 * Parse een SNS-bankexport (komma-gescheiden, 19 kolommen). Robuust tegen komma's
 * in de omschrijving: alleen die kolom mag komma's bevatten.
 */
export function parseSnsCsv(text: string): ParsedRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rows: ParsedRow[] = [];

  for (const line of lines) {
    const parts = line.split(',');
    if (parts.length < 19) continue; // header of onvolledige regel
    // Header overslaan.
    if (parts[0].trim().toLowerCase() === 'datum') continue;

    const iban = parts[1].trim();
    const naam = parts[3].trim();
    const bedrag = parts[10].trim();
    const volgnummer = parts[15].trim();
    // Omschrijving kan komma's bevatten: alles tussen kolom 17 en de laatste kolom.
    const omschrijvingRaw = parts.slice(17, parts.length - 1).join(',').trim();
    const omschrijving = omschrijvingRaw.replace(/^'|'$/g, '').trim();

    const date = toIsoDate(parts[0].trim());
    const amountCents = Math.round(parseFloat(bedrag.replace(',', '.')) * 100);
    if (!Number.isFinite(amountCents)) continue;

    const type = amountCents < 0 ? TxnType.EXPENSE : TxnType.INCOME;
    const merchant = naam || deriveMerchant(omschrijving) || 'Onbekend';
    const description = naam || merchant;
    const externalRef = createHash('sha1')
      .update(`${iban}|${date}|${amountCents}|${volgnummer}|${omschrijving}`)
      .digest('hex');

    rows.push({ date, amountCents, type, description, merchant, externalRef });
  }

  return rows;
}
