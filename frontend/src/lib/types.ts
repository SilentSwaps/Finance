export type AccountType = 'CHECKING' | 'SAVINGS' | 'INVESTMENT' | 'CASH';
export type CategoryKind = 'INCOME' | 'EXPENSE';
export type TxnType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  currency: string;
  archived: boolean;
  currentBalance: number;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string | null;
  archived: boolean;
}

export interface Transaction {
  id: string;
  type: TxnType;
  amount: number;
  date: string;
  description: string | null;
  categoryId: string | null;
  accountId: string;
  counterAccountId: string | null;
  recurringId: string | null;
  externalRef: string | null;
  category?: Category | null;
  account?: Account;
  counterAccount?: Account | null;
}

export interface MonthlyRow {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryRow {
  categoryId: string;
  categoryName: string;
  kind: CategoryKind;
  total: number;
}

export interface Forecast {
  avgMonthlyNet: number;
  currentTotalBalance: number;
  points: { month: string; projectedNet: number; projectedTotalBalance: number }[];
}

export interface RecurringTransaction {
  id: string;
  type: TxnType;
  amount: number;
  dayOfMonth: number;
  description: string | null;
  categoryId: string | null;
  accountId: string;
  counterAccountId: string | null;
  startDate: string | null;
  endDate: string | null;
  active: boolean;
  lastGeneratedMonth: string | null;
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  category?: Category;
}

export interface BudgetStatus {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  spent: number;
  remaining: number;
  exceeded: boolean;
}

export interface ImportRow {
  index: number;
  date: string;
  amountCents: number; // ondertekend
  type: TxnType;
  description: string;
  merchant: string;
  externalRef: string;
  alreadyExists: boolean;
}

export interface ImportPreview {
  period: { from: string; to: string } | null;
  rows: ImportRow[];
  systemOnly: {
    id: string;
    date: string;
    amount: number;
    type: TxnType;
    description: string | null;
  }[];
}

export interface CategoryMatrix {
  year: number;
  months: string[];
  rows: {
    categoryId: string;
    categoryName: string;
    kind: CategoryKind;
    monthly: number[];
    total: number;
  }[];
}
