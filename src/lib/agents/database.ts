import type Database from 'better-sqlite3';
// Additive, idempotent migration; the original platform v1 tables remain intact.
export function migrateAgents(db: Database.Database) {
  db.exec(`
CREATE TABLE IF NOT EXISTS agent_runs (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES accounts(id), mode TEXT NOT NULL CHECK(mode IN ('demo','live')),
 status TEXT NOT NULL DEFAULT 'ready' CHECK(status IN ('ready','running','failed','completed','cancelled')),
 input_json TEXT NOT NULL, model_calls INTEGER NOT NULL DEFAULT 0, search_calls INTEGER NOT NULL DEFAULT 0,
 error TEXT NOT NULL DEFAULT '', lease_token TEXT, lease_until INTEGER NOT NULL DEFAULT 0, model_name TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS agent_steps (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES agent_runs(id), agent TEXT NOT NULL, position INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending', engine TEXT NOT NULL, output_json TEXT, error TEXT NOT NULL DEFAULT '', attempts INTEGER NOT NULL DEFAULT 0,
 UNIQUE(run_id,agent), UNIQUE(run_id,position)
);
CREATE TABLE IF NOT EXISTS agent_sources (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES agent_runs(id), title TEXT NOT NULL, url TEXT NOT NULL, excerpt TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('demo','search_excerpt')), retrieved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS agent_traces (
 id INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL REFERENCES agent_runs(id), agent TEXT NOT NULL,
 tool TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS agent_drafts (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL UNIQUE REFERENCES agent_runs(id), owner_id TEXT NOT NULL REFERENCES accounts(id),
 title TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL, budget_cents INTEGER NOT NULL, requirements TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS agent_runs_owner ON agent_runs(owner_id);
CREATE INDEX IF NOT EXISTS agent_traces_run ON agent_traces(run_id);
CREATE INDEX IF NOT EXISTS agent_sources_run ON agent_sources(run_id);
`);
}
