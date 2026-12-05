import { afterAll, beforeAll, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { openWenlu, WenluService } from '../backend/legacy/service';
import { GET, POST } from '../backend/legacy/routes';

const dir = mkdtempSync(join(tmpdir(), 'wenlu-auth-'));
const originalDb = process.env.WENLU_DB_PATH;
const originalPreview = process.env.WENLU_PREVIEW_BEARER;
const context = (path: string) => ({ params: Promise.resolve({ path: [path] }) });
const url = 'https://preview.example/api/wenlu/';

beforeAll(() => {
  process.env.WENLU_DB_PATH = join(dir, 'test.sqlite');
  process.env.WENLU_PREVIEW_BEARER = '1';
  const db = openWenlu();
  const code = 'test-invitation';
  db.prepare('INSERT INTO wl_invites VALUES(?,?,?,?)').run(createHash('sha256').update(code).digest('hex'), 1, Date.now() + 60000, Date.now());
  new WenluService(db).register({ email: 'preview@example.com', password: 'test-password', invite: code });
  db.close();
});
afterAll(() => {
  if (originalDb === undefined) delete process.env.WENLU_DB_PATH; else process.env.WENLU_DB_PATH = originalDb;
  if (originalPreview === undefined) delete process.env.WENLU_PREVIEW_BEARER; else process.env.WENLU_PREVIEW_BEARER = originalPreview;
  rmSync(dir, { recursive: true, force: true });
});

it('authenticates preview requests without cookies or the Authorization header and revokes logout', async () => {
  const login = await POST(new NextRequest(url + 'login', { method: 'POST', headers: { host: 'preview.example', origin: 'https://preview.example', 'content-type': 'application/json', 'x-wenlu-preview': '1' }, body: JSON.stringify({ email: 'preview@example.com', password: 'test-password', remember: true }) }), context('login'));
  expect(login.status).toBe(200);
  const { previewToken } = await login.json();
  expect(previewToken).toMatch(/^[a-f0-9]{64}$/);
  const headers = { 'x-wenlu-session': previewToken };
  expect((await GET(new NextRequest(url + 'legacy-auth-probe', { headers }), context('legacy-auth-probe'))).status).toBe(404);
  process.env.WENLU_PREVIEW_BEARER = '0';
  expect((await GET(new NextRequest(url + 'legacy-auth-probe', { headers }), context('legacy-auth-probe'))).status).toBe(401);
  process.env.WENLU_PREVIEW_BEARER = '1';
  const logout = await POST(new NextRequest(url + 'logout', { method: 'POST', headers: { ...headers, host: 'preview.example', origin: 'https://preview.example', 'content-type': 'application/json' }, body: '{}' }), context('logout'));
  expect(logout.status).toBe(200);
  expect((await GET(new NextRequest(url + 'legacy-auth-probe', { headers }), context('legacy-auth-probe'))).status).toBe(401);
});
