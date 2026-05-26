import { getSyncState, setSyncState } from '../db/syncState';
import { apiRequest } from './api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface StoredAuth {
  token: string;
  user: AuthUser;
}

export async function login(email: string, password: string, deviceName = 'mobile') {
  const response = await apiRequest<AuthResponse>('/login', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      device_name: deviceName,
    }),
  }, null);

  await persistAuth(response);

  return response;
}

export async function register(
  name: string,
  email: string,
  password: string,
  deviceName = 'mobile',
) {
  const response = await apiRequest<AuthResponse>('/register', {
    method: 'POST',
    body: JSON.stringify({
      name,
      email,
      password,
      device_name: deviceName,
    }),
  }, null);

  await persistAuth(response);

  return response;
}

export async function logout() {
  try {
    await apiRequest('/logout', { method: 'POST' });
  } catch {
    // Local logout must still work when the API is offline.
  }

  await setSyncState('auth_token', null);
  await setSyncState('auth_user', null);
}

export async function getStoredAuth(): Promise<StoredAuth | null> {
  const [token, userJson] = await Promise.all([
    getSyncState('auth_token'),
    getSyncState('auth_user'),
  ]);

  if (!token || !userJson) {
    return null;
  }

  try {
    return {
      token,
      user: JSON.parse(userJson) as AuthUser,
    };
  } catch {
    await setSyncState('auth_user', null);
    return null;
  }
}

async function persistAuth(response: AuthResponse) {
  await setSyncState('auth_token', response.token);
  await setSyncState('auth_user', JSON.stringify(response.user));
}
