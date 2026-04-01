import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { detectSubscription } from './subscriptionDetector';
import { config } from '../config';

const MAX_MESSAGES = config.SCAN_MAX_MESSAGES;
const PAGE_SIZE = 500;
const BATCH_SIZE = 20;
const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 32000;
const MAX_RETRIES = 5;

export interface FetchedEmailMetadata {
  messageId: string;
  senderEmail: string;
  senderName: string | null;
  subject: string | null;
  dateTs: number | null;
  isSubscription: boolean;
  unsubscribeUrl: string | null;
  isRead: boolean;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      const status = (err as { code?: number; status?: number })?.code ??
                     (err as { code?: number; status?: number })?.status;
      if ((status === 429 || status === 500 || status === 503) && attempt < retries) {
        const backoff = Math.min(BASE_BACKOFF_MS * Math.pow(2, attempt), MAX_BACKOFF_MS);
        await sleep(backoff);
        attempt++;
      } else {
        throw err;
      }
    }
  }
}

function parseFrom(from: string): { email: string; name: string | null } {
  const match = from.match(/^(?:"?([^"<]*)"?\s*)?<?([^>]+)>?$/);
  if (match) {
    const name = match[1]?.trim() || null;
    const email = match[2]?.trim().toLowerCase() ?? from.toLowerCase();
    return { name, email };
  }
  return { email: from.toLowerCase(), name: null };
}

export interface ScanInboxResult {
  emails: FetchedEmailMetadata[];
  nextPageToken: string | null;
}

export async function scanInbox(
  auth: OAuth2Client,
  onProgress: (count: number, estimate: number | null) => void,
  maxMessages = MAX_MESSAGES,
  startPageToken?: string
): Promise<ScanInboxResult> {
  const gmail = google.gmail({ version: 'v1', auth });
  const messageIds: string[] = [];
  let pageToken: string | undefined = startPageToken;
  let totalEstimate: number | null = null;

  do {
    const response = await withRetry(() =>
      gmail.users.messages.list({
        userId: 'me',
        labelIds: ['INBOX'],
        maxResults: PAGE_SIZE,
        pageToken,
        fields: 'messages(id),nextPageToken,resultSizeEstimate',
      })
    );

    const data = response.data;
    if (totalEstimate === null && data.resultSizeEstimate) {
      totalEstimate = data.resultSizeEstimate;
    }

    const ids = (data.messages ?? []).map((m) => m.id!).filter(Boolean);
    messageIds.push(...ids);
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken && messageIds.length < maxMessages);

  const remainingPageToken = pageToken ?? null;

  const capped = messageIds.slice(0, maxMessages);
  // Ensure estimate is never lower than the actual number of messages we will process
  if (totalEstimate === null || totalEstimate < capped.length) {
    totalEstimate = capped.length;
  }
  const results: FetchedEmailMetadata[] = [];

  for (let i = 0; i < capped.length; i += BATCH_SIZE) {
    const chunk = capped.slice(i, i + BATCH_SIZE);
    const fetched = await Promise.all(
      chunk.map((id) =>
        withRetry(() =>
          gmail.users.messages.get({
            userId: 'me',
            id,
            format: 'metadata',
            metadataHeaders: ['From', 'Subject', 'Date', 'List-Unsubscribe'],
          })
        )
      )
    );

    for (const msg of fetched) {
      const headers = msg.data.payload?.headers ?? [];
      const get = (name: string) =>
        headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? null;

      const from = get('From');
      if (!from) continue;

      const { email: senderEmail, name: senderName } = parseFrom(from);
      const subject = get('Subject');
      const dateStr = get('Date');
      const dateTs = dateStr ? Math.floor(new Date(dateStr).getTime() / 1000) : null;
      const listUnsubscribe = get('List-Unsubscribe');
      const snippet = msg.data.snippet ?? null;

      const { isSubscription, unsubscribeUrl } = detectSubscription(listUnsubscribe, snippet);
      const labelIds = msg.data.labelIds ?? [];
      const isRead = !labelIds.includes('UNREAD');

      results.push({
        messageId: msg.data.id!,
        senderEmail,
        senderName,
        subject,
        dateTs,
        isSubscription,
        unsubscribeUrl,
        isRead,
      });
    }

    onProgress(results.length, totalEstimate);

    if (i + BATCH_SIZE < capped.length) {
      await sleep(200);
    }
  }

  return { emails: results, nextPageToken: remainingPageToken };
}

export interface InboxLabelStats {
  messagesTotal: number;
  messagesUnread: number;
}

export async function getInboxLabelStats(auth: OAuth2Client): Promise<InboxLabelStats> {
  const gmail = google.gmail({ version: 'v1', auth });
  const res = await withRetry(() =>
    gmail.users.labels.get({ userId: 'me', id: 'INBOX' })
  );
  return {
    messagesTotal: res.data.messagesTotal ?? 0,
    messagesUnread: res.data.messagesUnread ?? 0,
  };
}

const MODIFY_CHUNK = 1000;

async function batchModify(
  gmail: ReturnType<typeof google.gmail>,
  messageIds: string[],
  body: { addLabelIds?: string[]; removeLabelIds?: string[] }
): Promise<void> {
  for (let i = 0; i < messageIds.length; i += MODIFY_CHUNK) {
    const chunk = messageIds.slice(i, i + MODIFY_CHUNK);
    await withRetry(() =>
      gmail.users.messages.batchModify({
        userId: 'me',
        requestBody: { ids: chunk, ...body },
      })
    );
    if (i + MODIFY_CHUNK < messageIds.length) await sleep(500);
  }
}

export async function deleteMessages(auth: OAuth2Client, messageIds: string[]): Promise<void> {
  const gmail = google.gmail({ version: 'v1', auth });
  await batchModify(gmail, messageIds, { addLabelIds: ['TRASH'], removeLabelIds: ['INBOX'] });
}

export async function modifyMessages(
  auth: OAuth2Client,
  messageIds: string[],
  removeLabelIds: string[]
): Promise<void> {
  const gmail = google.gmail({ version: 'v1', auth });
  await batchModify(gmail, messageIds, { removeLabelIds });
}
