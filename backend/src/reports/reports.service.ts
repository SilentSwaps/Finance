import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';
import { Account } from '../accounts/account.entity';
import { projectForecast } from '../common/forecast';

export interface MonthlyRow {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  net: number;
}

export interface CategoryRow {
  categoryId: string;
  categoryName: string;
  kind: string;
  total: number;
}

export interface CategoryMatrix {
  year: number;
  months: string[]; // ['01' .. '12']
  rows: Array<{
    categoryId: string;
    categoryName: string;
    kind: string;
    monthly: number[]; // 12 waarden, index 0 = januari
    total: number;
  }>;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly txns: Repository<Transaction>,
    @InjectRepository(Account)
    private readonly accounts: Repository<Account>,
  ) {}

  /** Per maand: totaal inkomsten, uitgaven, netto. Transfers tellen niet mee. */
  async monthly(year: number): Promise<MonthlyRow[]> {
    const rows: Array<{ month: string; income: string; expense: string }> =
      await this.txns.query(
        `
        SELECT to_char(date, 'YYYY-MM') AS month,
               COALESCE(SUM(amount) FILTER (WHERE type = 'INCOME'), 0)  AS income,
               COALESCE(SUM(amount) FILTER (WHERE type = 'EXPENSE'), 0) AS expense
        FROM transactions
        WHERE EXTRACT(YEAR FROM date) = $1
          AND type IN ('INCOME', 'EXPENSE')
        GROUP BY month
        ORDER BY month
      `,
        [year],
      );
    return rows.map((r) => {
      const income = Number(r.income);
      const expense = Number(r.expense);
      return { month: r.month, income, expense, net: income - expense };
    });
  }

  /** Totalen per categorie binnen een periode. */
  async byCategory(from?: string, to?: string): Promise<CategoryRow[]> {
    const conditions: string[] = [`t.type IN ('INCOME', 'EXPENSE')`];
    const params: unknown[] = [];
    if (from) {
      params.push(from);
      conditions.push(`t.date >= $${params.length}`);
    }
    if (to) {
      params.push(to);
      conditions.push(`t.date <= $${params.length}`);
    }
    const rows: Array<{
      category_id: string;
      category_name: string;
      kind: string;
      total: string;
    }> = await this.txns.query(
      `
      SELECT c.id AS category_id, c.name AS category_name, c.kind AS kind,
             COALESCE(SUM(t.amount), 0) AS total
      FROM categories c
      JOIN transactions t ON t.category_id = c.id
      WHERE ${conditions.join(' AND ')}
      GROUP BY c.id, c.name, c.kind
      ORDER BY total DESC
    `,
      params,
    );
    return rows.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.category_name,
      kind: r.kind,
      total: Number(r.total),
    }));
  }

  /** Categorie × maand: per categorie een rij met 12 maandtotalen voor het jaar. */
  async categoryMatrix(year: number): Promise<CategoryMatrix> {
    const rows: Array<{
      category_id: string;
      category_name: string;
      kind: string;
      month: string; // '01'..'12'
      total: string;
    }> = await this.txns.query(
      `
      SELECT c.id AS category_id, c.name AS category_name, c.kind AS kind,
             to_char(t.date, 'MM') AS month,
             SUM(t.amount) AS total
      FROM categories c
      JOIN transactions t ON t.category_id = c.id
      WHERE EXTRACT(YEAR FROM t.date) = $1 AND t.type IN ('INCOME', 'EXPENSE')
      GROUP BY c.id, c.name, c.kind, month
      ORDER BY c.kind, c.name
    `,
      [year],
    );

    const byCat = new Map<string, CategoryMatrix['rows'][number]>();
    for (const r of rows) {
      let row = byCat.get(r.category_id);
      if (!row) {
        row = {
          categoryId: r.category_id,
          categoryName: r.category_name,
          kind: r.kind,
          monthly: Array(12).fill(0),
          total: 0,
        };
        byCat.set(r.category_id, row);
      }
      const idx = Number(r.month) - 1;
      const amount = Number(r.total);
      row.monthly[idx] = amount;
      row.total += amount;
    }

    return {
      year,
      months: Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')),
      rows: [...byCat.values()],
    };
  }

  /**
   * Forecast: projecteer het totale saldo over `horizonMonths` maanden op basis
   * van het gemiddelde maandelijkse netto over de laatste `lookbackMonths` maanden.
   */
  async forecast(horizonMonths = 12, lookbackMonths = 3) {
    const [{ avg }]: Array<{ avg: string | null }> = await this.txns.query(
      `
      SELECT AVG(net) AS avg FROM (
        SELECT to_char(date, 'YYYY-MM') AS month,
               SUM(CASE WHEN type = 'INCOME' THEN amount
                        WHEN type = 'EXPENSE' THEN -amount ELSE 0 END) AS net
        FROM transactions
        WHERE type IN ('INCOME', 'EXPENSE')
          AND date >= (date_trunc('month', CURRENT_DATE) - ($1::int - 1) * INTERVAL '1 month')
        GROUP BY month
      ) m
    `,
      [lookbackMonths],
    );
    const avgMonthlyNet = avg === null ? 0 : Math.round(Number(avg));

    const [{ balance }]: Array<{ balance: string | null }> = await this.accounts.query(`
      SELECT
        COALESCE((SELECT SUM(opening_balance) FROM accounts), 0)
        + COALESCE((
            SELECT SUM(CASE WHEN type = 'INCOME' THEN amount ELSE -amount END)
            FROM transactions WHERE type IN ('INCOME', 'EXPENSE')
          ), 0) AS balance
    `);
    const currentTotalBalance = balance === null ? 0 : Number(balance);

    const now = new Date();
    const points = projectForecast(
      currentTotalBalance,
      avgMonthlyNet,
      horizonMonths,
      now.getFullYear(),
      now.getMonth(),
    );
    return { avgMonthlyNet, currentTotalBalance, points };
  }
}
