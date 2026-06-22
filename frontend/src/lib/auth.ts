import { browser } from '$app/environment';

const KEY = 'finance_token';

export function getToken(): string | null {
  return browser ? localStorage.getItem(KEY) : null;
}

export function setToken(token: string): void {
  if (browser) localStorage.setItem(KEY, token);
}

export function clearToken(): void {
  if (browser) localStorage.removeItem(KEY);
}

export function isLoggedIn(): boolean {
  return !!getToken();
}
