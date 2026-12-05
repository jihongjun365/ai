// Create an initial invitation locally. Never share the database or secrets.
import Database from 'better-sqlite3';
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
const path=process.env.WENLU_DB_PATH || resolve('data/wenlu.sqlite');
mkdirSync(dirname(path),{recursive:true,mode:0o700});
const db=new Database(path); db.exec('CREATE TABLE IF NOT EXISTS wl_invites(code_hash TEXT PRIMARY KEY,remaining INTEGER NOT NULL,expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL)');
const code=randomBytes(24).toString('base64url');
db.prepare('INSERT INTO wl_invites VALUES(?,?,?,?)').run(createHash('sha256').update(code).digest('hex'),1,Date.now()+7*86400000,Date.now());
console.log(`One-use invitation (valid 7 days): ${code}`); db.close();
