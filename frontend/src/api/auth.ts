import { api } from './client';
import type { User } from '@/types/auth';

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>('/auth/me');
  return data;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export function getGoogleLoginUrl(): string {
  return `${api.defaults.baseURL}/auth/google`;
}
