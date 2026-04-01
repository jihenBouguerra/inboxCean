export interface SenderGroup {
  senderEmail: string;
  senderName: string | null;
  count: number;
  unreadCount: number;
  isSubscription: boolean;
  unsubscribeUrl: string | null;
  latestDate: number | null;
}

export interface InboxStats {
  totalMessages: number | null;
  unreadMessages: number | null;
  scannedCount: number;
  senderCount: number;
  subscriptionCount: number;
  hasMorePages: boolean;
  batchSize: number;
  completedBatches: number;
}

export interface SenderEmail {
  message_id: string;
  subject: string | null;
  date_ts: number | null;
}

export interface SenderEmailsResponse {
  emails: SenderEmail[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ScanJob {
  id: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  scanned_count: number;
  total_estimate: number | null;
  error_message: string | null;
  started_at: number | null;
  completed_at: number | null;
}
