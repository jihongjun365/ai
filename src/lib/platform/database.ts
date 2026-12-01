import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
export const schema = `
CREATE TABLE IF NOT EXISTS accounts (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('seller','creator')), password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES accounts(id), expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS campaigns (
 id TEXT PRIMARY KEY, seller_id TEXT NOT NULL REFERENCES accounts(id), title TEXT NOT NULL,
 description TEXT NOT NULL, category TEXT NOT NULL, budget_cents INTEGER NOT NULL CHECK(budget_cents>0), requirements TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','contracted','completed','closed')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS applications (
 id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES campaigns(id), creator_id TEXT NOT NULL REFERENCES accounts(id),
 pitch TEXT NOT NULL, quote_cents INTEGER NOT NULL CHECK(quote_cents>0),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected','withdrawn')),
 UNIQUE(campaign_id,creator_id)
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL UNIQUE REFERENCES campaigns(id), seller_id TEXT NOT NULL REFERENCES accounts(id),
 creator_id TEXT NOT NULL REFERENCES accounts(id), gross_cents INTEGER NOT NULL CHECK(gross_cents>0),
 fee_cents INTEGER NOT NULL CHECK(fee_cents>=0), creator_cents INTEGER NOT NULL CHECK(creator_cents>=0),
 status TEXT NOT NULL CHECK(status IN ('awaiting_payment','in_progress','submitted','revision_requested','completed','refunded','cancelled')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 CHECK(gross_cents=fee_cents+creator_cents), CHECK(seller_id<>creator_id)
);
CREATE TABLE IF NOT EXISTS deliveries (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), url TEXT NOT NULL, note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS order_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES orders(id), actor_id TEXT NOT NULL REFERENCES accounts(id),
 action TEXT NOT NULL, note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS transfers (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), kind TEXT NOT NULL CHECK(kind IN ('payment','platform_fee','creator_earning','refund')),
 debit_account TEXT NOT NULL, credit_account TEXT NOT NULL, amount_cents INTEGER NOT NULL CHECK(amount_cents>=0),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(order_id,kind), CHECK(debit_account<>credit_account)
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS campaigns_seller ON campaigns(seller_id);
CREATE INDEX IF NOT EXISTS applications_creator ON applications(creator_id);
CREATE INDEX IF NOT EXISTS orders_creator ON orders(creator_id);
CREATE INDEX IF NOT EXISTS orders_seller ON orders(seller_id);
CREATE TABLE IF NOT EXISTS auth_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
PRAGMA user_version=1;
`;
export function openDatabase(path = process.env.VERIFYKIT_DB_PATH || resolve(process.cwd(), 'data/platform.sqlite')) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new Database(path);
  const version = db.pragma('user_version', { simple: true }) as number;
  if (version > 1) { db.close(); throw new Error('Database schema is newer than this application'); }
  db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON'); db.pragma('busy_timeout = 5000');
  db.exec(schema);
  return db;
}
