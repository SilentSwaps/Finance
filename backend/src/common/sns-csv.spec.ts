import { parseSnsCsv } from './sns-csv';
import { TxnType } from './enums';

const HEADER =
  'Datum,Je rekening,Van / naar,Naam,Adres,Postcode,Woonplaats,Valuta saldo,Saldo voor boeking,Valuta,Bedrag bij / af,Verwerkingsdatum,Valutadatum,Code,Type,Volgnummer,Betalingskenmerk,Omschrijving,Afschriftnummer';

// BEA-betaling zonder Naam (merchant uit omschrijving).
const BEA =
  "01-05-2026,NL50SNSB0948304723,,,,,,EUR,3530.09,EUR,-34.99,01-05-2026,01-05-2026,7913,BEA,2117216,,'BLOKKER NEW STEENWIJK >STEENWIJK 1.05.2026 12U32 KV007 50331995 MCC:5200 Contactloze betaling NLNEDERLAND',9";

// Incasso mét Naam.
const EIC =
  "06-05-2026,NL50SNSB0948304723,NL12COBA0733959555,ODIDO NETHERLANDS B.V.,,,,EUR,2394.94,EUR,-7.66,06-05-2026,06-05-2026,9714,EIC,1367474,,'Europese incasso: NL-Mob 097008466142',10";

describe('parseSnsCsv', () => {
  it('slaat de header over en parseert datarijen', () => {
    const rows = parseSnsCsv([HEADER, BEA, EIC].join('\n'));
    expect(rows).toHaveLength(2);
  });

  it('zet datum, bedrag (centen, ondertekend) en type correct', () => {
    const [bea] = parseSnsCsv([HEADER, BEA].join('\n'));
    expect(bea.date).toBe('2026-05-01');
    expect(bea.amountCents).toBe(-3499);
    expect(bea.type).toBe(TxnType.EXPENSE);
  });

  it('leidt merchant af uit de omschrijving als Naam leeg is', () => {
    const [bea] = parseSnsCsv([HEADER, BEA].join('\n'));
    expect(bea.merchant).toBe('BLOKKER NEW STEENWIJK');
  });

  it('gebruikt Naam als tegenpartij wanneer aanwezig', () => {
    const [eic] = parseSnsCsv([HEADER, EIC].join('\n'));
    expect(eic.merchant).toBe('ODIDO NETHERLANDS B.V.');
    expect(eic.description).toBe('ODIDO NETHERLANDS B.V.');
  });

  it('genereert een stabiele externalRef', () => {
    const a = parseSnsCsv([HEADER, BEA].join('\n'))[0].externalRef;
    const b = parseSnsCsv([HEADER, BEA].join('\n'))[0].externalRef;
    expect(a).toBe(b);
    expect(a).toHaveLength(40); // sha1 hex
  });

  it('verschillende regels geven verschillende externalRef', () => {
    const rows = parseSnsCsv([HEADER, BEA, EIC].join('\n'));
    expect(rows[0].externalRef).not.toBe(rows[1].externalRef);
  });
});
