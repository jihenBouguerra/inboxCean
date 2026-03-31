export interface EmailMetadataRow {
  id: number;
  user_id: number;
  message_id: string;
  sender_email: string;
  sender_name: string | null;
  subject: string | null;
  date_ts: number | null;
  is_subscription: number;
  unsubscribe_url: string | null;
  scan_job_id: number | null;
}

export interface SenderGroup {
  senderEmail: string;
  senderName: string | null;
  count: number;
  unreadCount: number;
  isSubscription: boolean;
  unsubscribeUrl: string | null;
  latestDate: number | null;
}

export interface ScanJobRow {
  id: number;
  user_id: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  scanned_count: number;
  total_estimate: number | null;
  error_message: string | null;
  started_at: number | null;
  completed_at: number | null;
  created_at: number;
}
