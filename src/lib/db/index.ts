import Database from "better-sqlite3"
import path from "node:path"
import fs from "node:fs"
import os from "node:os"

// ---------------------------------------------------------------------------
// Singleton database instance
// ---------------------------------------------------------------------------

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (db) return db

  const dbDir = path.join(os.homedir(), ".morphly")
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  const dbPath = path.join(dbDir, "prism.db")
  db = new Database(dbPath)

  // Enable WAL mode for better concurrent read performance
  db.pragma("journal_mode = WAL")
  db.pragma("foreign_keys = ON")

  initializeSchema(db)

  return db
}

// ---------------------------------------------------------------------------
// Schema creation
// ---------------------------------------------------------------------------

function initializeSchema(db: Database.Database): void {
  db.exec(`
    -- Contacts
    CREATE TABLE IF NOT EXISTS contacts (
      id                TEXT PRIMARY KEY,
      display_name      TEXT NOT NULL,
      style_profile_id  TEXT,
      relationship      TEXT NOT NULL DEFAULT 'unknown',
      metadata          TEXT NOT NULL DEFAULT '{}',
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Contact identities (email, slack, etc.)
    CREATE TABLE IF NOT EXISTS contact_identities (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id  TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      type        TEXT NOT NULL,  -- 'email' | 'slack'
      value       TEXT NOT NULL,
      UNIQUE(type, value)
    );
    CREATE INDEX IF NOT EXISTS idx_contact_identities_contact
      ON contact_identities(contact_id);
    CREATE INDEX IF NOT EXISTS idx_contact_identities_value
      ON contact_identities(type, value);

    -- Style profiles
    CREATE TABLE IF NOT EXISTS style_profiles (
      contact_id   TEXT PRIMARY KEY REFERENCES contacts(id) ON DELETE CASCADE,
      source       TEXT NOT NULL DEFAULT 'auto',
      confidence   REAL NOT NULL DEFAULT 0,
      data_points  INTEGER NOT NULL DEFAULT 0,
      last_updated TEXT NOT NULL DEFAULT (datetime('now')),
      dimensions   TEXT NOT NULL DEFAULT '{}',
      patterns     TEXT NOT NULL DEFAULT '{}',
      overrides    TEXT
    );

    -- Invariants (semantic extraction cache)
    CREATE TABLE IF NOT EXISTS invariants (
      id               TEXT PRIMARY KEY,
      source_email_id  TEXT NOT NULL UNIQUE,
      extracted_at     TEXT NOT NULL DEFAULT (datetime('now')),
      model_used       TEXT NOT NULL,
      confidence       REAL NOT NULL DEFAULT 0,
      subject          TEXT NOT NULL DEFAULT '',
      facts            TEXT NOT NULL DEFAULT '[]',
      action_items     TEXT NOT NULL DEFAULT '[]',
      questions        TEXT NOT NULL DEFAULT '[]',
      decisions        TEXT NOT NULL DEFAULT '[]',
      context          TEXT NOT NULL DEFAULT '{}',
      sentiment        TEXT NOT NULL DEFAULT '{}',
      "references"     TEXT NOT NULL DEFAULT '[]',
      thread_context   TEXT NOT NULL DEFAULT '{}'
    );
    CREATE INDEX IF NOT EXISTS idx_invariants_source_email
      ON invariants(source_email_id);
    CREATE INDEX IF NOT EXISTS idx_invariants_extracted_at
      ON invariants(extracted_at);

    -- Renders (style-adapted output cache)
    CREATE TABLE IF NOT EXISTS renders (
      id                      TEXT PRIMARY KEY,
      invariant_id            TEXT NOT NULL REFERENCES invariants(id) ON DELETE CASCADE,
      target_contact_id       TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      style_profile_version   INTEGER NOT NULL DEFAULT 1,
      subject                 TEXT NOT NULL DEFAULT '',
      body_html               TEXT NOT NULL DEFAULT '',
      body_plain_text         TEXT NOT NULL DEFAULT '',
      metadata                TEXT NOT NULL DEFAULT '{}',
      created_at              TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_renders_invariant
      ON renders(invariant_id);
    CREATE INDEX IF NOT EXISTS idx_renders_contact
      ON renders(target_contact_id);

    -- User preferences
    CREATE TABLE IF NOT EXISTS preferences (
      user_id    TEXT PRIMARY KEY,
      reading    TEXT NOT NULL DEFAULT '{}',
      composing  TEXT NOT NULL DEFAULT '{}',
      privacy    TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Gmail message cache
    CREATE TABLE IF NOT EXISTS gmail_messages (
      id            TEXT PRIMARY KEY,
      thread_id     TEXT NOT NULL,
      label_ids     TEXT NOT NULL DEFAULT '[]',
      from_address  TEXT NOT NULL DEFAULT '',
      from_name     TEXT NOT NULL DEFAULT '',
      to_addresses  TEXT NOT NULL DEFAULT '[]',
      cc_addresses  TEXT NOT NULL DEFAULT '[]',
      subject       TEXT NOT NULL DEFAULT '',
      snippet       TEXT NOT NULL DEFAULT '',
      body          TEXT NOT NULL DEFAULT '',
      date          TEXT NOT NULL DEFAULT '',
      is_read       INTEGER NOT NULL DEFAULT 0,
      raw_json      TEXT NOT NULL DEFAULT '{}'
    );
    CREATE INDEX IF NOT EXISTS idx_gmail_messages_thread
      ON gmail_messages(thread_id);
    CREATE INDEX IF NOT EXISTS idx_gmail_messages_date
      ON gmail_messages(date DESC);
    CREATE INDEX IF NOT EXISTS idx_gmail_messages_from
      ON gmail_messages(from_address);
    CREATE INDEX IF NOT EXISTS idx_gmail_messages_is_read
      ON gmail_messages(is_read);

    -- Gmail thread cache
    CREATE TABLE IF NOT EXISTS gmail_threads (
      id                 TEXT PRIMARY KEY,
      subject            TEXT NOT NULL DEFAULT '',
      snippet            TEXT NOT NULL DEFAULT '',
      last_message_date  TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_gmail_threads_date
      ON gmail_threads(last_message_date DESC);

    -- Slack tokens
    CREATE TABLE IF NOT EXISTS slack_tokens (
      user_id        TEXT PRIMARY KEY,
      access_token   TEXT NOT NULL,
      team_id        TEXT NOT NULL DEFAULT '',
      team_name      TEXT NOT NULL DEFAULT '',
      bot_user_id    TEXT,
      authed_user_id TEXT NOT NULL DEFAULT '',
      scope          TEXT NOT NULL DEFAULT '',
      created_at     TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Slack messages cache
    CREATE TABLE IF NOT EXISTS slack_messages (
      channel_id     TEXT NOT NULL,
      ts             TEXT NOT NULL,
      user_id        TEXT NOT NULL DEFAULT '',
      text           TEXT NOT NULL DEFAULT '',
      thread_ts      TEXT,
      reply_count    INTEGER NOT NULL DEFAULT 0,
      is_link_share  INTEGER NOT NULL DEFAULT 0,
      is_system_msg  INTEGER NOT NULL DEFAULT 0,
      subtype        TEXT,
      attachments    TEXT NOT NULL DEFAULT '[]',
      reactions      TEXT NOT NULL DEFAULT '[]',
      raw_json       TEXT NOT NULL DEFAULT '{}',
      PRIMARY KEY (channel_id, ts)
    );
    CREATE INDEX IF NOT EXISTS idx_slack_messages_channel_ts
      ON slack_messages(channel_id, ts DESC);
    CREATE INDEX IF NOT EXISTS idx_slack_messages_user
      ON slack_messages(user_id);

    -- Slack users cache
    CREATE TABLE IF NOT EXISTS slack_users (
      id          TEXT PRIMARY KEY,
      team_id     TEXT NOT NULL DEFAULT '',
      name        TEXT NOT NULL DEFAULT '',
      real_name   TEXT NOT NULL DEFAULT '',
      email       TEXT NOT NULL DEFAULT '',
      avatar_url  TEXT NOT NULL DEFAULT '',
      is_bot      INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_slack_users_email
      ON slack_users(email);
  `)
}
