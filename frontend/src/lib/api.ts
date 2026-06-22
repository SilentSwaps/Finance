import { browser } from '$app/environment';
import { clearToken, getToken } from './auth';
import type {
  Account,
  Category,
  CategoryKind,
  Budget,
  BudgetStatus,
  CategoryMatrix,
  ImportPreview,
  CategoryRow,
  Forecast,
  MonthlyRow,
  RecurringTransaction,
  Transaction,
  TxnType,
} from './types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401 && browser && path !== '/auth/login') {
    clearToken();
    window.location.href = '/login';
    throw new Error('Sessie verlopen');
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = Array.isArray(body.message) ? body.message.join(', ') : body.message ?? detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  login: (username: string, password: string) =>
    request<{ access_token: string; username: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  // Accounts
  accounts: () => request<Account[]>('/accounts'),
  createAccount: (body: {
    name: string;
    type: string;
    openingBalance?: number;
    currency?: string;
  }) => request<Account>('/accounts', { method: 'POST', body: JSON.stringify(body) }),
  updateAccount: (id: string, body: Partial<Account>) =>
    request<Account>(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Categories
  categories: (kind?: CategoryKind) =>
    request<Category[]>(`/categories${kind ? `?kind=${kind}` : ''}`),
  createCategory: (body: { name: string; kind: CategoryKind; color?: string }) =>
    request<Category>('/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id: string, body: Partial<Category>) =>
    request<Category>(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Transactions
  transactions: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<Transaction[]>(`/transactions${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (body: {
    type: TxnType;
    amount: number;
    date: string;
    description?: string;
    categoryId?: string;
    accountId: string;
    counterAccountId?: string;
  }) => request<Transaction>('/transactions', { method: 'POST', body: JSON.stringify(body) }),
  updateTransaction: (
    id: string,
    body: Partial<{
      type: TxnType;
      amount: number;
      date: string;
      description?: string;
      categoryId?: string;
      counterAccountId?: string;
    }>,
  ) => request<Transaction>(`/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteTransaction: (id: string) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),

  // Recurring
  recurring: () => request<RecurringTransaction[]>('/recurring'),
  createRecurring: (body: {
    type: TxnType;
    amount: number;
    dayOfMonth: number;
    description?: string;
    categoryId?: string;
    accountId: string;
    counterAccountId?: string;
    startDate?: string;
    endDate?: string;
  }) => request<RecurringTransaction>('/recurring', { method: 'POST', body: JSON.stringify(body) }),
  updateRecurring: (id: string, body: Partial<RecurringTransaction>) =>
    request<RecurringTransaction>(`/recurring/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteRecurring: (id: string) => request<void>(`/recurring/${id}`, { method: 'DELETE' }),
  runRecurring: () => request<{ generated: number }>('/recurring/run', { method: 'POST' }),
  generateRecurringMonth: (id: string, month: string) =>
    request<{ created: boolean }>(`/recurring/${id}/generate`, {
      method: 'POST',
      body: JSON.stringify({ month }),
    }),

  // Budgets
  budgets: () => request<Budget[]>('/budgets'),
  budgetStatus: (month: string) => request<BudgetStatus[]>(`/budgets/status?month=${month}`),
  createBudget: (body: { categoryId: string; amount: number }) =>
    request<Budget>('/budgets', { method: 'POST', body: JSON.stringify(body) }),
  updateBudget: (id: string, amount: number) =>
    request<Budget>(`/budgets/${id}`, { method: 'PATCH', body: JSON.stringify({ amount }) }),
  deleteBudget: (id: string) => request<void>(`/budgets/${id}`, { method: 'DELETE' }),

  // Import
  importPreview: (accountId: string, csv: string) =>
    request<ImportPreview>('/import/preview', {
      method: 'POST',
      body: JSON.stringify({ accountId, csv }),
    }),
  importCommit: (
    accountId: string,
    rows: {
      type: TxnType;
      amount: number;
      date: string;
      categoryId: string;
      description?: string;
      externalRef: string;
    }[],
  ) =>
    request<{ created: number; skipped: number }>('/import/commit', {
      method: 'POST',
      body: JSON.stringify({ accountId, rows }),
    }),

  // Reports
  monthly: (year: number) => request<MonthlyRow[]>(`/reports/monthly?year=${year}`),
  byCategory: (from?: string, to?: string) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    return request<CategoryRow[]>(`/reports/by-category?${qs.toString()}`);
  },
  categoryMatrix: (year: number) =>
    request<CategoryMatrix>(`/reports/category-matrix?year=${year}`),
  forecast: (horizonMonths = 12, lookbackMonths = 3) =>
    request<Forecast>(
      `/reports/forecast?horizonMonths=${horizonMonths}&lookbackMonths=${lookbackMonths}`,
    ),
};
