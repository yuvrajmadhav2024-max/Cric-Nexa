import type { PublicAppState, UserPublic } from '../shared/types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = (data && typeof data.error === 'string' && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPublicState(): Promise<PublicAppState> {
  return apiRequest<PublicAppState>('/api/state');
}

export async function bootstrapAdmin(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: UserPublic }> {
  return apiRequest<{ token: string; user: UserPublic }>('/api/auth/bootstrap', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserPublic }> {
  return apiRequest<{ token: string; user: UserPublic }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
