import type Database from 'better-sqlite3';

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      google_id  TEXT    NOT NULL UNIQUE,
      email      TEXT    NOT NULL,
      name       TEXT,
      picture    TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS user_tokens (
      user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_token  TEXT    NOT NULL,
      refresh_token TEXT,
      expiry_date   INTEGER,
      scope         TEXT,
      updated_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS scan_jobs (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status          TEXT    NOT NULL DEFAULT 'pending',
      scanned_count   INTEGER NOT NULL DEFAULT 0,
      total_estimate  INTEGER,
      error_message   TEXT,
      started_at      INTEGER,
      completed_at    INTEGER,
      created_at      INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE INDEX IF NOT EXISTS idx_scan_jobs_user ON scan_jobs(user_id);

    CREATE TABLE IF NOT EXISTS email_metadata (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message_id       TEXT    NOT NULL,
      sender_email     TEXT    NOT NULL,
      sender_name      TEXT,
      subject          TEXT,
      date_ts          INTEGER,
      is_subscription  INTEGER NOT NULL DEFAULT 0,
      unsubscribe_url  TEXT,
      scan_job_id      INTEGER REFERENCES scan_jobs(id),
      UNIQUE(user_id, message_id)
    );

    CREATE INDEX IF NOT EXISTS idx_email_metadata_user_sender
      ON email_metadata(user_id, sender_email);

    CREATE INDEX IF NOT EXISTS idx_email_metadata_subscription
      ON email_metadata(user_id, is_subscription);
  `);

  // Incremental migrations
  try {
    db.exec(`ALTER TABLE scan_jobs ADD COLUMN next_page_token TEXT`);
  } catch { /* column already exists */ }
  try {
    db.exec(`ALTER TABLE email_metadata ADD COLUMN is_read INTEGER NOT NULL DEFAULT 1`);
  } catch { /* column already exists */ }
}
