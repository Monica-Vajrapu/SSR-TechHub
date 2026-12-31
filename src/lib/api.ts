import { auth } from './firebase';

let inMemoryToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function isCredentialAuthRoute(path: string): boolean {
  return (
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/admin-login') ||
    path.startsWith('/api/auth/register') ||
    path.startsWith('/api/auth/admin-setup')
  );
}

async function resolveBearerHeader(forceRefreshFirebase = false): Promise<{
  token: string | null;
  source: 'memory' | 'firebase' | 'none';
}> {
  if (inMemoryToken) {
    return { token: inMemoryToken, source: 'memory' };
  }
  const fbUser = auth.currentUser;
  if (fbUser) {
    try {
      const idToken = await fbUser.getIdToken(forceRefreshFirebase);
      return { token: idToken, source: 'firebase' };
    } catch {
      return { token: null, source: 'none' };
    }
  }
  return { token: null, source: 'none' };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  _retried = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'SSR-TechHub');
  }

  let usedSource: 'memory' | 'firebase' | 'none' = 'none';
  let sentToken: string | null = null;

  if (!headers.has('Authorization')) {
    const resolved = await resolveBearerHeader(_retried);
    sentToken = resolved.token;
    usedSource = resolved.source;
    if (sentToken) {
      headers.set('Authorization', `Bearer ${sentToken}`);
    }
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 401 &&
      usedSource === 'firebase' &&
      !_retried &&
      auth.currentUser &&
      !isCredentialAuthRoute(path)
    ) {
      return apiRequest<T>(path, options, true);
    }

    if (
      res.status === 401 &&
      !isCredentialAuthRoute(path) &&
      path !== '/api/auth/me' &&
      ((usedSource === 'memory' && sentToken === inMemoryToken) ||
        usedSource === 'firebase' ||
        usedSource === 'none')
    ) {
      onUnauthorizedHandler?.();
    }
    const errMsg =
      typeof data?.error === 'string'
        ? data.error
        : 'Request failed. / అభ్యర్థన విఫలమైంది.';
    throw new ApiError(errMsg, res.status);
  }
  return data as T;
}
