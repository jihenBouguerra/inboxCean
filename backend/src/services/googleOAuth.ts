import { OAuth2Client } from 'google-auth-library';
import { google } from 'googleapis';
import { config } from '../config';
import { getDb } from '../db/client';
import { encrypt, decrypt } from './tokenStore';
import { logger } from '../index';

export function createOAuthClient(): OAuth2Client {
  return new google.auth.OAuth2(
    config.GOOGLE_CLIENT_ID,
    config.GOOGLE_CLIENT_SECRET,
    config.GOOGLE_CALLBACK_URL
  );
}

export function getAuthorizationUrl(state: string): string {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/gmail.modify',
    ],
    state,
  });
}

export async function exchangeCode(code: string): Promise<{
  access_token: string;
  refresh_token?: string | null;
  expiry_date?: number | null;
  scope?: string;
}> {
  const client = createOAuthClient();
  const { tokens } = await client.getToken(code);
  return {
    access_token: tokens.access_token ?? '',
    refresh_token: tokens.refresh_token,
    expiry_date: tokens.expiry_date,
    scope: tokens.scope,
  };
}

export async function getGoogleUserInfo(accessToken: string): Promise<{
  googleId: string;
  email: string;
  name: string;
  picture: string;
}> {
  const client = createOAuthClient();
  client.setCredentials({ access_token: accessToken });
  const oauth2 = google.oauth2({ version: 'v2', auth: client });
  const { data } = await oauth2.userinfo.get();
  return {
    googleId: data.id ?? '',
    email: data.email ?? '',
    name: data.name ?? '',
    picture: data.picture ?? '',
  };
}

export function upsertUserAndTokens(
  googleId: string,
  email: string,
  name: string,
  picture: string,
  tokens: {
    access_token: string;
    refresh_token?: string | null;
    expiry_date?: number | null;
    scope?: string;
  }
): number {
  const db = getDb();

  const existingUser = db.prepare(
    'SELECT id FROM users WHERE google_id = ?'
  ).get(googleId) as { id: number } | undefined;

  let userId: number;

  if (existingUser) {
    db.prepare(
      'UPDATE users SET email = ?, name = ?, picture = ?, updated_at = unixepoch() WHERE id = ?'
    ).run(email, name, picture, existingUser.id);
    userId = existingUser.id;
  } else {
    const result = db.prepare(
      'INSERT INTO users (google_id, email, name, picture) VALUES (?, ?, ?, ?)'
    ).run(googleId, email, name, picture);
    userId = result.lastInsertRowid as number;
  }

  const encryptedAccess = encrypt(tokens.access_token);
  const encryptedRefresh = tokens.refresh_token ? encrypt(tokens.refresh_token) : null;

  db.prepare(`
    INSERT INTO user_tokens (user_id, access_token, refresh_token, expiry_date, scope, updated_at)
    VALUES (?, ?, ?, ?, ?, unixepoch())
    ON CONFLICT(user_id) DO UPDATE SET
      access_token = excluded.access_token,
      refresh_token = COALESCE(excluded.refresh_token, refresh_token),
      expiry_date = excluded.expiry_date,
      scope = excluded.scope,
      updated_at = unixepoch()
  `).run(userId, encryptedAccess, encryptedRefresh, tokens.expiry_date ?? null, tokens.scope ?? null);

  return userId;
}

export async function getOAuthClientForUser(userId: number): Promise<OAuth2Client> {
  const db = getDb();
  const tokenRow = db.prepare(
    'SELECT access_token, refresh_token, expiry_date FROM user_tokens WHERE user_id = ?'
  ).get(userId) as { access_token: string; refresh_token: string | null; expiry_date: number | null } | undefined;

  if (!tokenRow) throw new Error('No tokens found for user');

  const client = createOAuthClient();
  const accessToken = decrypt(tokenRow.access_token);
  const refreshToken = tokenRow.refresh_token ? decrypt(tokenRow.refresh_token) : null;

  client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
    expiry_date: tokenRow.expiry_date,
  });

  client.on('tokens', (newTokens) => {
    if (newTokens.access_token) {
      try {
        const encryptedAccess = encrypt(newTokens.access_token);
        db.prepare(
          'UPDATE user_tokens SET access_token = ?, expiry_date = ?, updated_at = unixepoch() WHERE user_id = ?'
        ).run(encryptedAccess, newTokens.expiry_date ?? null, userId);
      } catch (err) {
        logger.error({ err, userId }, 'Failed to persist refreshed access token');
      }
    }
  });

  return client;
}
