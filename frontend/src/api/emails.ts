import { api } from './client';
import type { InboxStats, ScanJob, SenderEmailsResponse, SenderGroup } from '@/types/email';

export async function startScan(): Promise<{ jobId: number }> {
  const { data } = await api.post<{ jobId: number }>('/emails/scan');
  return data;
}

export async function getScanStatus(jobId: number): Promise<ScanJob> {
  const { data } = await api.get<ScanJob>(`/emails/status/${jobId}`);
  return data;
}

export async function getSenders(params?: {
  sort?: string;
  order?: string;
  filter?: string;
}): Promise<SenderGroup[]> {
  const { data } = await api.get<SenderGroup[]>('/emails/senders', { params });
  return data;
}

export async function getStats(): Promise<InboxStats> {
  const { data } = await api.get<InboxStats>('/emails/stats');
  return data;
}

export async function getSenderEmails(senderEmail: string, page = 1): Promise<SenderEmailsResponse> {
  const { data } = await api.get<SenderEmailsResponse>(
    `/emails/sender/${encodeURIComponent(senderEmail)}`,
    { params: { page } }
  );
  return data;
}

export async function scanMore(): Promise<{ jobId: number }> {
  const { data } = await api.post<{ jobId: number }>('/emails/scan/more');
  return data;
}
