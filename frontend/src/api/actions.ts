import { api } from './client';
import type { ActionResult } from '@/types/actions';

export async function deleteSenders(senderEmails: string[]): Promise<ActionResult> {
  const { data } = await api.post<ActionResult>('/actions/delete', { senderEmails });
  return data;
}

export async function archiveSenders(senderEmails: string[]): Promise<ActionResult> {
  const { data } = await api.post<ActionResult>('/actions/archive', { senderEmails });
  return data;
}

export async function markReadSenders(senderEmails: string[]): Promise<ActionResult> {
  const { data } = await api.post<ActionResult>('/actions/read', { senderEmails });
  return data;
}

export async function unsubscribeFromSender(senderEmail: string): Promise<ActionResult> {
  const { data } = await api.post<ActionResult>('/actions/unsubscribe', { senderEmail });
  return data;
}

export async function unsubscribeAllSenders(
  senderEmails: string[]
): Promise<{ results: { email: string; status: 'ok' | 'failed' | 'skipped'; message?: string }[] }> {
  const { data } = await api.post('/actions/unsubscribe-all', { senderEmails });
  return data;
}
