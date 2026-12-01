import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '@/lib/platform/database';
import { PlatformService, PlatformError } from '@/lib/platform/service';
let s: PlatformService;
let seller: string, creator: string, outsider: string, otherCreator: string;
beforeEach(() => {
  s = new PlatformService(openDatabase(':memory:'));
  seller = s.register({ email: 'seller@test.com', password: 'password123', name: 'Seller', role: 'seller' }).user.id;
  creator = s.register({ email: 'creator@test.com', password: 'password123', name: 'Creator', role: 'creator' }).user.id;
  outsider = s.register({ email: 'outsider@test.com', password: 'password123', name: 'Other seller', role: 'seller' }).user.id;
  otherCreator = s.register({ email: 'othercreator@test.com', password: 'password123', name: 'Other creator', role: 'creator' }).user.id;
});
afterEach(() => s.db.close());
function campaign() { return s.createCampaign(seller, { title: 'Product', description: 'A real brief', category: 'Beauty / US', budget_cents: 10000, requirements: 'One video within 7 days' }).id; }
function contract() {
  const c = campaign(); const a = s.apply(creator,c,{pitch: 'I can make a tutorial',quote_cents:10000});
  const o = s.decide(seller,a.id,'accept') as { id: string }; return {c,a:a.id,o:o.id};
}
const delivered = (order: string) => s.act(creator,order,'deliver',{url:'https://example.com/video',note:'Version one'});
const code = (fn: () => unknown, status: number) => {
  try { fn(); throw new Error('Expected failure'); } catch(e) { expect(e).toBeInstanceOf(PlatformError); expect((e as PlatformError).status).toBe(status); }
};
describe('server accounts and permissions', () => {
  it('stores hashed passwords/tokens, expires sessions and revokes logout', () => {
    const result = s.login({email:'SELLER@test.com',password:'password123'});
    expect(s.authenticate(result.token).id).toBe(seller);
    const stored = s.db.prepare('SELECT password_hash FROM accounts WHERE id=?').get(seller) as {password_hash:string};
    expect(stored.password_hash).not.toContain('password123');
    expect(JSON.stringify(s.db.prepare('SELECT * FROM sessions').all())).not.toContain(result.token);
    s.logout(result.token); code(() => s.authenticate(result.token),401);
    const next = s.login({email:'seller@test.com',password:'password123'});
    s.db.prepare('UPDATE sessions SET expires_at=0').run(); code(() => s.authenticate(next.token),401);
    code(() => s.login({email:'seller@test.com',password:'incorrect'}),401);
  });
  it('enforces email uniqueness and rejects client-controlled roles and prices', () => {
    code(() => s.register({email:'SELLER@test.com',password:'password123',name:'Duplicate',role:'seller'}),409);
    expect(() => s.register({email:'x@test.com',password:'password123',name:'Bad',role:'admin'})).toThrow();
    code(() => s.createCampaign(creator,{}),403);
    code(() => s.apply(seller,campaign(),{}),403);
    expect(() => s.createCampaign(seller,{title:'x',description:'x',category:'x',budget_cents:1.5,requirements:'x'})).toThrow();
  });
  it('throttles repeated authentication attempts per email', () => {
    for(let i=0;i<9;i++) code(() => s.login({email:'seller@test.com',password:'incorrect'}),401);
    code(() => s.login({email:'seller@test.com',password:'incorrect'}),429);
  });
});
describe('selection and state machine', () => {
  it('rejects duplicate applications, over-budget quotes and unauthorized acceptance', () => {
    const c = campaign();
    code(() => s.apply(creator,c,{pitch:'Test',quote_cents:10001}),400);
    const a = s.apply(creator,c,{pitch:'Test',quote_cents:10000});
    code(() => s.apply(creator,c,{pitch:'Test',quote_cents:10000}),409);
    code(() => s.decide(outsider,a.id,'accept'),403);
    code(() => s.decide(creator,a.id,'accept'),403);
  });
  it('selects one creator and locks the quote, declining all remaining applicants atomically', () => {
    const c = campaign(); const a = s.apply(creator,c,{pitch:'Test',quote_cents:9999});
    const b = s.apply(otherCreator,c,{pitch:'Test',quote_cents:9000});
    const first = s.decide(seller,a.id,'accept'); expect(s.decide(seller,a.id,'accept')).toEqual(first);
    code(() => s.decide(seller,b.id,'accept'),409);
    const snapshot = s.snapshot(seller);
    expect(snapshot.orders).toHaveLength(1); expect(snapshot.orders[0].gross_cents).toBe(9999);
    expect(snapshot.orders[0].fee_cents).toBe(1800); expect(snapshot.orders[0].creator_cents).toBe(8199);
    expect(snapshot.applications.find(x=>x.id===b.id)?.status).toBe('rejected');
  });
  it('supports withdrawal, rejection and unpaid cancellation', () => {
    const c=campaign(); const a=s.apply(creator,c,{pitch:'x',quote_cents:100});
    code(()=>s.decide(otherCreator,a.id,'withdraw'),403);
    s.decide(creator,a.id,'withdraw'); code(()=>s.decide(seller,a.id,'accept'),409);
    const b=s.apply(otherCreator,c,{pitch:'x',quote_cents:100}); s.decide(seller,b.id,'reject');
    const {o}=contract(); s.act(seller,o,'cancel'); s.act(seller,o,'cancel');
    expect(s.snapshot(seller).orders[0].status).toBe('cancelled');
    code(()=>s.act(seller,o,'pay'),409); expect(s.snapshot(seller).transfers).toEqual([]);
  });
  it('prevents premature delivery/approval, wrong-role operations and order IDOR', () => {
    const {o}=contract();
    code(()=>delivered(o),409); code(()=>s.act(seller,o,'approve'),409);
    code(()=>s.act(creator,o,'pay'),403); code(()=>s.act(outsider,o,'pay'),403);
    code(()=>s.act(otherCreator,o,'deliver',{}),403);
    s.act(seller,o,'pay');
    code(()=>s.act(seller,o,'cancel'),409);
    expect(()=>s.act(creator,o,'deliver',{url:'javascript:alert(1)',note:'x'})).toThrow();
  });
});
describe('delivery, simulated ledger and refunds', () => {
  it('runs payment → delivery → revision → redelivery → approval with idempotent financial entries', () => {
    const {o}=contract(); s.act(seller,o,'pay');s.act(seller,o,'pay');
    expect(s.snapshot(seller).totals.escrow_cents).toBe(10000);
    delivered(o); s.act(seller,o,'revise',{note:'Please show the packaging'}); delivered(o);
    s.act(seller,o,'approve');s.act(seller,o,'approve');s.act(seller,o,'pay');
    const snap=s.snapshot(seller);
    expect(snap.deliveries).toHaveLength(2); expect(snap.transfers).toHaveLength(3);
    expect(snap.totals).toEqual({paid_cents:10000,escrow_cents:0,platform_cents:1800,creator_cents:8200,refunded_cents:0});
    expect(snap.orders[0].status).toBe('completed');
    code(()=>s.act(seller,o,'request_refund',{note:'Late'}),409);
    code(()=>delivered(o),409);
  });
  it('requires seller request and creator consent before a full refund', () => {
    const {o}=contract();s.act(seller,o,'pay');
    code(()=>s.act(creator,o,'consent_refund'),409);
    s.act(seller,o,'request_refund',{note:'Please cancel'});
    code(()=>s.act(seller,o,'consent_refund'),403);
    expect(s.snapshot(seller).totals.escrow_cents).toBe(10000);
    s.act(creator,o,'consent_refund');s.act(creator,o,'consent_refund');
    const snap=s.snapshot(seller);
    expect(snap.transfers).toHaveLength(2);
    expect(snap.totals).toEqual({paid_cents:10000,escrow_cents:0,platform_cents:0,creator_cents:0,refunded_cents:10000});
    code(()=>s.act(seller,o,'approve'),409);code(()=>s.act(seller,o,'pay'),409);
  });
  it('never exposes another participant’s private applications, orders, deliveries or ledger', () => {
    const {o}=contract();s.act(seller,o,'pay');delivered(o);
    const hidden=s.snapshot(outsider);
    expect(hidden.orders).toEqual([]);expect(hidden.applications).toEqual([]);expect(hidden.deliveries).toEqual([]);expect(hidden.transfers).toEqual([]);expect(hidden.events).toEqual([]);
    expect(s.snapshot(otherCreator).orders).toEqual([]);
    expect(s.snapshot(creator).orders).toHaveLength(1);
  });
  it('rolls back payment state and all events when a transaction fails', () => {
    const {o}=contract();
    s.db.exec("CREATE TRIGGER fail_transfer BEFORE INSERT ON transfers BEGIN SELECT RAISE(ABORT, 'test failure'); END;");
    expect(()=>s.act(seller,o,'pay')).toThrow('test failure');
    const snap=s.snapshot(seller);expect(snap.orders[0].status).toBe('awaiting_payment');expect(snap.transfers).toEqual([]);expect(snap.events).toHaveLength(1);
  });
});

describe('durable database', () => {
  it('persists accounts, sessions and campaigns after closing and reopening the database', () => {
    const directory = mkdtempSync(join(tmpdir(), 'verifykit-test-'));
    const path = join(directory, 'test.sqlite');
    let db = openDatabase(path);
    try {
      let service = new PlatformService(db);
      const result = service.register({email:'persist@test.com',password:'password123',name:'Persistent',role:'seller'});
      service.createCampaign(result.user.id,{title:'Persistent brief',description:'Test',category:'Home',budget_cents:1000,requirements:'One video'});
      db.close();db = openDatabase(path);service = new PlatformService(db);
      expect(service.authenticate(result.token).id).toBe(result.user.id);
      expect(service.snapshot(result.user.id).campaigns[0].title).toBe('Persistent brief');
      expect(db.pragma('integrity_check', {simple:true})).toBe('ok');
    } finally { db.close();rmSync(directory,{recursive:true,force:true}); }
  });
});
