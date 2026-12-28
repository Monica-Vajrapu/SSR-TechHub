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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const sentToken = inMemoryToken;
  if (sentToken) {
    headers.set('Authorization', `Bearer ${sentToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && sentToken && !isCredentialAuthRoute(path) && sentToken === inMemoryToken) {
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
