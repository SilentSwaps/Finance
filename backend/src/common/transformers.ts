import { ValueTransformer } from 'typeorm';

/**
 * Postgres `bigint` komt standaard als string terug uit pg.
 * We slaan bedragen op als bigint (centen) maar werken in de app met `number`.
 */
export const bigintTransformer: ValueTransformer = {
  to: (value?: number | null): number | null | undefined => value,
  from: (value?: string | null): number | null | undefined =>
    value === null || value === undefined ? value : Number(value),
};
