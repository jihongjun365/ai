import type Database from 'better-sqlite3';

// 附加的幂等迁移：需求采集与 Agent Researcher 研究，不修改既有表。
export function migrateDemands(db: Database.Database) {
  // 证据 ID（e1、e2…）是报告内序号，主键必须按报告隔离；
  // 早期开发版用全局 id 主键，会让第二个报告插入 e1 时撞唯一约束。
  const existing = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='demand_evidence'").get() as { sql: string } | undefined;
  if (existing && !existing.sql.includes('PRIMARY KEY (report_id, id)')) {
    db.exec('DROP TABLE demand_evidence');
  }
  db.exec(`
CREATE TABLE IF NOT EXISTS demand_runs (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES accounts(id), topic TEXT NOT NULL,
 channels_json TEXT NOT NULL, mode TEXT NOT NULL CHECK(mode IN ('demo','live')),
 status TEXT NOT NULL DEFAULT 'collecting' CHECK(status IN ('collecting','ready','failed','cancelled')),
 error TEXT NOT NULL DEFAULT '', errors_json TEXT NOT NULL DEFAULT '[]',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS demand_items (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES demand_runs(id), channel TEXT NOT NULL,
 title TEXT NOT NULL, url TEXT NOT NULL, excerpt TEXT NOT NULL, published_at TEXT NOT NULL DEFAULT '',
 author TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL CHECK(kind IN ('demo','live')),
 score_total INTEGER, verdict TEXT, score_json TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS demand_reports (
 id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES demand_runs(id), item_id TEXT NOT NULL REFERENCES demand_items(id),
 owner_id TEXT NOT NULL REFERENCES accounts(id), mode TEXT NOT NULL CHECK(mode IN ('demo','live')),
 status TEXT NOT NULL DEFAULT 'ready' CHECK(status IN ('ready','running','failed','completed')),
 phases_json TEXT NOT NULL DEFAULT '{}', model_calls INTEGER NOT NULL DEFAULT 0, search_calls INTEGER NOT NULL DEFAULT 0,
 error TEXT NOT NULL DEFAULT '', lease_token TEXT, lease_until INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 UNIQUE(run_id, item_id)
);
CREATE TABLE IF NOT EXISTS demand_evidence (
 id TEXT NOT NULL, report_id TEXT NOT NULL REFERENCES demand_reports(id), angle TEXT NOT NULL,
 title TEXT NOT NULL, url TEXT NOT NULL, excerpt TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('demo','reach')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY (report_id, id)
);
CREATE INDEX IF NOT EXISTS demand_runs_owner ON demand_runs(owner_id);
CREATE INDEX IF NOT EXISTS demand_items_run ON demand_items(run_id);
CREATE INDEX IF NOT EXISTS demand_reports_run ON demand_reports(run_id);
CREATE INDEX IF NOT EXISTS demand_evidence_report ON demand_evidence(report_id);
`);
}
