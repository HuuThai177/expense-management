import { Platform } from 'react-native';
import { getSyncState } from '../db/syncState';

const DEFAULT_API_BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8000/api',
  default: 'http://127.0.0.1:8000/api',
});

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL;

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
) {
  const authToken = token ?? await getSyncState('auth_token');
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.message ?? `API request failed with status ${response.status} at ${url}`;
    throw new Error(message);
  }

  return payload as T;
}
