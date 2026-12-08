const API_BASE = ((import.meta as any).env?.VITE_API_URL || '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!API_BASE || /^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export class ApiError extends Error {
  statusCode?: number;
  code?: string;
  planLimit?: { resource: string };
  constructor(message: string, statusCode?: number, code?: string, planLimit?: { resource: string }) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.planLimit = planLimit;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    });
    return res.ok;
  } catch {
    return false;
  }
}

function isAuthEndpoint(url: string): boolean {
  return /\/api\/auth\/(login|register|google|refresh|config|logout|me)(\?|$)/.test(url);
}

function redirectToLogin(): void {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname;
  if (path === '/login' || path === '/admin/login') return;
  window.location.replace(path.startsWith('/admin') ? '/admin/login' : '/login');
}

async function parseBody(response: Response): Promise<any> {
  const text = await response.text();
  if (!text) return undefined;
  try { return JSON.parse(text); } catch { return text; }
}

export async function authFetch<T>(url: string, options?: RequestInit, retry = true): Promise<T> {
  const response = await fetch(apiUrl(url), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    credentials: 'include',
  });

  if (response.ok) {
    return (await parseBody(response)) as T;
  }

  const statusCode = response.status;
  let code = 'API_ERROR';
  let message = `API error ${statusCode}`;
  try {
    const body = await parseBody(response);
    if (body && typeof body === 'object') {
      code = body.error || body.code || code;
      message = body.message || message;
    } else if (body) {
      message = String(body);
    }
  } catch {
  }

  if (statusCode === 401 && retry && !isAuthEndpoint(url)) {
    if (!refreshPromise) {
      refreshPromise = refreshSession().finally(() => { refreshPromise = null; });
    }
    const refreshed = await refreshPromise;
    if (refreshed) {
      return authFetch<T>(url, options, false);
    }
  }

  const isAuthFailure = statusCode === 401 || (statusCode === 403 && code === 'UNAUTHORIZED');
  if (isAuthFailure && !isAuthEndpoint(url)) {
    redirectToLogin();
  }

  throw new ApiError(message, statusCode, code);
}

export async function safeFetch<T>(
  url: string,
  options?: RequestInit,
  fallback?: T
): Promise<T> {
  try {
    return await authFetch<T>(url, options);
  } catch {
    return fallback as T;
  }
}
