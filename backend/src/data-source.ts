import 'reflect-metadata';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { Account } from './accounts/account.entity';
import { Category } from './categories/category.entity';
import { Transaction } from './transactions/transaction.entity';
import { RecurringTransaction } from './recurring/recurring.entity';
import { Budget } from './budgets/budget.entity';

// Gebruikt door de TypeORM CLI (migration:generate/run) én herbruikt
// door de app voor het migrations-pad.
export const dataSourceOptions = {
  type: 'postgres' as const,
  url: process.env.DATABASE_URL,
  entities: [Account, Category, Transaction, RecurringTransaction, Budget],
  migrations: [join(__dirname, 'migrations', '*.{js,ts}')],
  synchronize: false,
};

export default new DataSource(dataSourceOptions);
