import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { startScanJob, continueScanJob } from '../services/scanJob';
import { getDb } from '../db/client';
import { getInboxLabelStats } from '../services/gmailApi';
import { getOAuthClientForUser } from '../services/googleOAuth';
import { config } from '../config';
import { logger } from '../index';
import type { SenderGroup } from '../types/gmail';

const router = Router();

router.post('/scan', requireAuth, async (req: Request, res: Response) => {
  const userId = req.currentUser!.id;
  try {
    const jobId = await startScanJob(userId);
    res.json({ jobId });
  } catch (err) {
    res.status(409).json({ error: (err as Error).message });
  }
});

router.get('/status/:jobId', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const job = db.prepare(
    `SELECT id, status, scanned_count, total_estimate, error_message, started_at, completed_at
     FROM scan_jobs WHERE id = ? AND user_id = ?`
  ).get(req.params.jobId, req.currentUser!.id);

  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

router.get('/senders', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const userId = req.currentUser!.id;
  const { sort = 'count', order = 'desc', filter } = req.query as Record<string, string>;

  const validSort = ['count', 'senderEmail', 'latestDate'].includes(sort) ? sort : 'count';
  const validOrder = order === 'asc' ? 'ASC' : 'DESC';

  const sortCol = validSort === 'count'
    ? 'count'
    : validSort === 'senderEmail'
    ? 'sender_email'
    : 'latest_date';

  const subscriptionFilter = filter === 'subscriptions' ? 'AND is_subscription = 1' : '';

  const rows = db.prepare(`
    SELECT
      sender_email,
      MAX(sender_name) as sender_name,
      COUNT(*) as count,
      SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread_count,
      MAX(is_subscription) as is_subscription,
      MAX(unsubscribe_url) as unsubscribe_url,
      MAX(date_ts) as latest_date
    FROM email_metadata
    WHERE user_id = ? ${subscriptionFilter}
    GROUP BY sender_email
    ORDER BY ${sortCol} ${validOrder}
  `).all(userId) as {
    sender_email: string;
    sender_name: string | null;
    count: number;
    unread_count: number;
    is_subscription: number;
    unsubscribe_url: string | null;
    latest_date: number | null;
  }[];

  const senders: SenderGroup[] = rows.map((r) => ({
    senderEmail: r.sender_email,
    senderName: r.sender_name,
    count: r.count,
    unreadCount: r.unread_count,
    isSubscription: r.is_subscription === 1,
    unsubscribeUrl: r.unsubscribe_url,
    latestDate: r.latest_date,
  }));

  res.json(senders);
});

router.get('/sender/:senderEmail', requireAuth, (req: Request, res: Response) => {
  const db = getDb();
  const userId = req.currentUser!.id;
  const senderEmail = decodeURIComponent(req.params.senderEmail);
  const page = Math.max(1, parseInt((req.query.page as string) ?? '1', 10));
  const limit = 20;
  const offset = (page - 1) * limit;

  const { count: total } = db.prepare(
    `SELECT COUNT(*) as count FROM email_metadata WHERE user_id = ? AND sender_email = ?`
  ).get(userId, senderEmail) as { count: number };

  const emails = db.prepare(`
    SELECT message_id, subject, date_ts
    FROM email_metadata
    WHERE user_id = ? AND sender_email = ?
    ORDER BY date_ts DESC
    LIMIT ? OFFSET ?
  `).all(userId, senderEmail, limit, offset) as {
    message_id: string;
    subject: string | null;
    date_ts: number | null;
  }[];

  res.json({ emails, total, page, totalPages: Math.ceil(total / limit) });
});

router.post('/scan/more', requireAuth, async (req: Request, res: Response) => {
  const userId = req.currentUser!.id;
  try {
    const jobId = await continueScanJob(userId);
    res.json({ jobId });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get('/stats', requireAuth, async (req: Request, res: Response) => {
  const userId = req.currentUser!.id;
  const db = getDb();

  const dbStats = db.prepare(`
    SELECT
      COUNT(*) as scannedCount,
      COUNT(DISTINCT sender_email) as senderCount,
      SUM(CASE WHEN is_subscription = 1 THEN 1 ELSE 0 END) as subscriptionCount
    FROM email_metadata
    WHERE user_id = ?
  `).get(userId) as { scannedCount: number; senderCount: number; subscriptionCount: number };

  const hasMore = db.prepare(`
    SELECT 1 FROM scan_jobs
    WHERE user_id = ? AND status = 'completed' AND next_page_token IS NOT NULL
    LIMIT 1
  `).get(userId);

  const { count: completedBatches } = db.prepare(`
    SELECT COUNT(*) as count FROM scan_jobs WHERE user_id = ? AND status = 'completed'
  `).get(userId) as { count: number };

  try {
    const auth = await getOAuthClientForUser(userId);
    const labelStats = await getInboxLabelStats(auth);
    res.json({
      totalMessages: labelStats.messagesTotal,
      unreadMessages: labelStats.messagesUnread,
      scannedCount: dbStats.scannedCount,
      senderCount: dbStats.senderCount,
      subscriptionCount: dbStats.subscriptionCount,
      hasMorePages: !!hasMore,
      batchSize: config.SCAN_MAX_MESSAGES,
      completedBatches,
    });
  } catch (err) {
    logger.warn({ err }, 'Could not fetch Gmail label stats, returning DB-only stats');
    res.json({
      totalMessages: null,
      unreadMessages: null,
      scannedCount: dbStats.scannedCount,
      senderCount: dbStats.senderCount,
      subscriptionCount: dbStats.subscriptionCount,
      hasMorePages: !!hasMore,
      batchSize: config.SCAN_MAX_MESSAGES,
      completedBatches,
    });
  }
});

export default router;
