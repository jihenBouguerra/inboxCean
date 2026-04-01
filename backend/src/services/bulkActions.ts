import { getDb } from '../db/client';
import { getOAuthClientForUser } from './googleOAuth';
import { deleteMessages, modifyMessages } from './gmailApi';

function getMessageIdsBySender(userId: number, senderEmails: string[]): string[] {
  const db = getDb();
  const placeholders = senderEmails.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT message_id FROM email_metadata WHERE user_id = ? AND sender_email IN (${placeholders})`
  ).all(userId, ...senderEmails) as { message_id: string }[];
  return rows.map((r) => r.message_id);
}

function removeLocalMetadata(userId: number, senderEmails: string[]): void {
  const db = getDb();
  const placeholders = senderEmails.map(() => '?').join(',');
  db.prepare(
    `DELETE FROM email_metadata WHERE user_id = ? AND sender_email IN (${placeholders})`
  ).run(userId, ...senderEmails);
}

export async function deleteBySenders(userId: number, senderEmails: string[]): Promise<{ deleted: number }> {
  const messageIds = getMessageIdsBySender(userId, senderEmails);
  if (messageIds.length > 0) {
    const auth = await getOAuthClientForUser(userId);
    await deleteMessages(auth, messageIds);
  }
  removeLocalMetadata(userId, senderEmails);
  return { deleted: messageIds.length };
}

export async function archiveBySenders(userId: number, senderEmails: string[]): Promise<{ archived: number }> {
  const messageIds = getMessageIdsBySender(userId, senderEmails);
  if (messageIds.length > 0) {
    const auth = await getOAuthClientForUser(userId);
    await modifyMessages(auth, messageIds, ['INBOX']);
  }
  removeLocalMetadata(userId, senderEmails);
  return { archived: messageIds.length };
}

export async function markReadBySenders(userId: number, senderEmails: string[]): Promise<{ updated: number }> {
  const messageIds = getMessageIdsBySender(userId, senderEmails);
  if (messageIds.length > 0) {
    const auth = await getOAuthClientForUser(userId);
    await modifyMessages(auth, messageIds, ['UNREAD']);
  }
  // Update local DB so unread counts refresh immediately
  const db = getDb();
  const placeholders = senderEmails.map(() => '?').join(',');
  db.prepare(
    `UPDATE email_metadata SET is_read = 1 WHERE user_id = ? AND sender_email IN (${placeholders})`
  ).run(userId, ...senderEmails);
  return { updated: messageIds.length };
}

export async function unsubscribeAllSenders(
  userId: number,
  senderEmails: string[]
): Promise<{ results: { email: string; status: 'ok' | 'failed' | 'skipped'; message?: string }[] }> {
  const db = getDb();
  const results: { email: string; status: 'ok' | 'failed' | 'skipped'; message?: string }[] = [];

  for (const email of senderEmails) {
    const row = db.prepare(
      `SELECT unsubscribe_url FROM email_metadata
       WHERE user_id = ? AND sender_email = ? AND unsubscribe_url IS NOT NULL
       LIMIT 1`
    ).get(userId, email) as { unsubscribe_url: string } | undefined;

    if (!row?.unsubscribe_url) {
      results.push({ email, status: 'skipped', message: 'No unsubscribe URL found' });
      continue;
    }

    const url = row.unsubscribe_url;

    if (url.startsWith('mailto:')) {
      results.push({ email, status: 'skipped', message: 'mailto: link cannot be handled server-side' });
      continue;
    }

    try {
      await fetch(url, {
        method: 'GET',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; InboxClean/1.0)' },
        redirect: 'follow',
        signal: AbortSignal.timeout(5000),
      });
      results.push({ email, status: 'ok' });
    } catch (err) {
      results.push({ email, status: 'failed', message: (err as Error).message });
    }
  }

  return { results };
}

export async function unsubscribeFromSender(userId: number, senderEmail: string): Promise<{ success: boolean; message: string; url?: string }> {
  const db = getDb();
  const row = db.prepare(
    `SELECT unsubscribe_url FROM email_metadata
     WHERE user_id = ? AND sender_email = ? AND unsubscribe_url IS NOT NULL
     LIMIT 1`
  ).get(userId, senderEmail) as { unsubscribe_url: string } | undefined;

  if (!row?.unsubscribe_url) {
    return { success: false, message: 'No unsubscribe URL found for this sender' };
  }

  const url = row.unsubscribe_url;

  if (url.startsWith('mailto:')) {
    return { success: true, message: 'Mailto unsubscribe link — open in email client', url };
  }

  // Return the URL so the frontend can open it in a new tab
  // Server-side fetching often fails due to anti-bot protections
  return { success: true, message: 'Opening unsubscribe page', url };
}
