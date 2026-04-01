import { getDb } from '../db/client';
import { getOAuthClientForUser } from './googleOAuth';
import { scanInbox } from './gmailApi';
import { logger } from '../index';

export async function startScanJob(userId: number): Promise<number> {
  const db = getDb();

  const active = db.prepare(
    `SELECT id FROM scan_jobs WHERE user_id = ? AND status IN ('pending', 'running') LIMIT 1`
  ).get(userId);
  if (active) throw new Error('A scan is already in progress');

  const result = db.prepare(
    `INSERT INTO scan_jobs (user_id, status, created_at)
     VALUES (?, 'pending', unixepoch())`
  ).run(userId);
  const jobId = result.lastInsertRowid as number;

  setImmediate(() => {
    runScanJob(userId, jobId).catch((err) => {
      logger.error({ err, jobId }, 'Unexpected scan job failure');
    });
  });

  return jobId;
}

export async function continueScanJob(userId: number): Promise<number> {
  const db = getDb();

  const lastJob = db.prepare(`
    SELECT next_page_token
    FROM scan_jobs
    WHERE user_id = ? AND status = 'completed' AND next_page_token IS NOT NULL
    ORDER BY completed_at DESC
    LIMIT 1
  `).get(userId) as { next_page_token: string } | undefined;

  if (!lastJob) throw new Error('No more pages to scan');

  const result = db.prepare(
    `INSERT INTO scan_jobs (user_id, status, created_at)
     VALUES (?, 'pending', unixepoch())`
  ).run(userId);
  const jobId = result.lastInsertRowid as number;

  setImmediate(() => {
    runScanJob(userId, jobId, lastJob.next_page_token).catch((err) => {
      logger.error({ err, jobId }, 'Unexpected scan job failure');
    });
  });

  return jobId;
}

async function runScanJob(userId: number, jobId: number, startPageToken?: string): Promise<void> {
  const db = getDb();

  db.prepare(
    `UPDATE scan_jobs SET status = 'running', started_at = unixepoch() WHERE id = ?`
  ).run(jobId);

  try {
    const auth = await getOAuthClientForUser(userId);

    const insertMeta = db.prepare(`
      INSERT OR REPLACE INTO email_metadata
        (user_id, message_id, sender_email, sender_name, subject, date_ts,
         is_subscription, unsubscribe_url, scan_job_id, is_read)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((rows: unknown[][]) => {
      for (const row of rows) insertMeta.run(...row);
    });

    const { emails, nextPageToken } = await scanInbox(
      auth,
      (count, estimate) => {
        db.prepare(
          'UPDATE scan_jobs SET scanned_count = ?, total_estimate = ? WHERE id = ?'
        ).run(count, estimate, jobId);
      },
      undefined,
      startPageToken
    );

    const rows = emails.map((e) => [
      userId,
      e.messageId,
      e.senderEmail,
      e.senderName,
      e.subject,
      e.dateTs,
      e.isSubscription ? 1 : 0,
      e.unsubscribeUrl,
      jobId,
      e.isRead ? 1 : 0,
    ] as unknown[]);

    insertMany(rows);

    db.prepare(
      `UPDATE scan_jobs
       SET status = 'completed', scanned_count = ?, completed_at = unixepoch(), next_page_token = ?
       WHERE id = ?`
    ).run(emails.length, nextPageToken, jobId);
  } catch (err) {
    logger.error({ err, jobId }, 'Scan job failed');
    db.prepare(
      `UPDATE scan_jobs SET status = 'failed', error_message = ? WHERE id = ?`
    ).run((err as Error).message, jobId);
  }
}
