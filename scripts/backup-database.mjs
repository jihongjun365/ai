import Database from 'better-sqlite3';
import { mkdirSync, existsSync, chmodSync } from 'node:fs';
import { resolve } from 'node:path';
const source = process.env.VERIFYKIT_DB_PATH || resolve('data/platform.sqlite');
if (!existsSync(source)) throw new Error('数据库不存在，请先启动应用并创建合作账号');
mkdirSync('backups', { recursive: true, mode: 0o700 });
const destination = resolve('backups', `platform-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`);
const db = new Database(source, { readonly: true, fileMustExist: true });
try {
  if (db.pragma('integrity_check', {simple: true}) !== 'ok') throw new Error('源数据库完整性检查失败');
  // SQLite online backup API includes committed WAL data; do not copy only the .sqlite file while live.
  await db.backup(destination); chmodSync(destination, 0o600);
  console.log(`数据库备份完成: ${destination}。备份包含账户数据，请安全保管。`);
} finally {db.close();}
