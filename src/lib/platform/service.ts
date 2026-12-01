import type Database from 'better-sqlite3';
import { randomBytes, randomUUID, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { Account, Application, Campaign, Order, Snapshot, Delivery, Event, Transfer } from './types';
export class PlatformError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const fail = (status: number, message: string): never => { throw new PlatformError(status, message); };
const id = () => randomUUID();
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const cents = z.number().int().min(1).max(100_000_000);
const text = (max: number) => z.string().trim().min(1).max(max);
const credentials = z.object({ email: z.string().trim().email().max(254).transform(v => v.toLowerCase()), password: z.string().min(8).max(128) });
const signup = credentials.extend({ name: text(80), role: z.enum(['seller', 'creator']) });
const campaignInput = z.object({ title: text(150), description: text(5000), category: text(80), budget_cents: cents, requirements: text(5000) });
const applicationInput = z.object({ pitch: text(2000), quote_cents: cents });
const deliveryInput = z.object({ url: z.url().max(2000).refine(v => ['https:', 'http:'].includes(new URL(v).protocol), '仅支持 HTTP/HTTPS 链接'), note: text(3000) });
export class PlatformService {
  constructor(readonly db: Database.Database) {}
  private account(userId: string): Account {
    return this.db.prepare('SELECT id,email,name,role FROM accounts WHERE id=?').get(userId) as Account || fail(401, '请先登录合作工作台');
  }
  private role(userId: string, role: string) {
    const u = this.account(userId); if (u.role !== role) fail(403, '当前角色无权执行此操作'); return u;
  }
  private event(orderId: string, actorId: string, action: string, note = '') {
    this.db.prepare('INSERT INTO order_events(order_id,actor_id,action,note) VALUES(?,?,?,?)').run(orderId, actorId, action, note);
  }
  private transfer(orderId: string, kind: string, debit: string, credit: string, amount: number) {
    this.db.prepare('INSERT INTO transfers(id,order_id,kind,debit_account,credit_account,amount_cents) VALUES(?,?,?,?,?,?)').run(id(), orderId, kind, debit, credit, amount);
  }
  // Database-backed per-email throttling; edge/global abuse controls remain a deployment requirement.
  private attempt(email: string) {
    const key = hash(email.trim().toLowerCase()); const now = Date.now();
    this.db.transaction(() => {
      this.db.prepare('DELETE FROM auth_attempts WHERE reset_at < ?').run(now);
      const row = this.db.prepare('SELECT count FROM auth_attempts WHERE key=?').get(key) as { count: number } | undefined;
      if (row && row.count >= 10) fail(429, '尝试过多，请 15 分钟后重试');
      this.db.prepare('INSERT INTO auth_attempts(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1').run(key, now + 900000);
    }).immediate();
  }
  register(body: unknown) {
    const input = signup.parse(body); this.attempt(input.email);
    const salt = randomBytes(16).toString('hex');
    const passwordHash = `${salt}:${scryptSync(input.password, salt, 64).toString('hex')}`;
    return this.db.transaction(() => {
      if (this.db.prepare('SELECT id FROM accounts WHERE email=?').get(input.email)) fail(409, '此邮箱已注册');
      const userId = id();
      this.db.prepare('INSERT INTO accounts(id,email,name,role,password_hash) VALUES(?,?,?,?,?)').run(userId, input.email, input.name, input.role, passwordHash);
      return this.session(userId);
    }).immediate();
  }
  login(body: unknown) {
    const input = credentials.parse(body); this.attempt(input.email);
    const row = this.db.prepare('SELECT id,password_hash FROM accounts WHERE email=?').get(input.email) as { id: string; password_hash: string } | undefined;
    const [salt, stored] = row?.password_hash.split(':') || ['00000000000000000000000000000000', '00'.repeat(64)];
    const actual = scryptSync(input.password, salt, 64);
    if (!timingSafeEqual(actual, Buffer.from(stored, 'hex')) || !row) fail(401, '邮箱或密码不正确');
    return this.session(row!.id);
  }
  private session(userId: string) {
    const token = randomBytes(32).toString('hex');
    this.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    this.db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hash(token), userId, Date.now() + 7 * 86400000);
    return { user: this.account(userId), token };
  }
  authenticate(token?: string) {
    if (!token || !/^[a-f0-9]{64}$/.test(token)) fail(401, '请先登录合作工作台');
    const row = this.db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(hash(token!), Date.now()) as { user_id: string } | undefined;
    return row ? this.account(row.user_id) : fail(401, '登录已过期，请重新登录');
  }
  logout(token: string) { this.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(token)); }
  createCampaign(userId: string, body: unknown) {
    this.role(userId, 'seller'); const input = campaignInput.parse(body); const campaignId = id();
    this.db.prepare('INSERT INTO campaigns(id,seller_id,title,description,category,budget_cents,requirements) VALUES(?,?,?,?,?,?,?)').run(campaignId, userId, input.title, input.description, input.category, input.budget_cents, input.requirements);
    return { id: campaignId };
  }
  apply(userId: string, campaignId: string, body: unknown) {
    this.role(userId, 'creator'); const input = applicationInput.parse(body);
    return this.db.transaction(() => {
      const campaign = this.db.prepare('SELECT * FROM campaigns WHERE id=?').get(campaignId) as Campaign | undefined;
      if (!campaign) fail(404, '产品不存在');
      if (campaign!.status !== 'open') fail(409, '该产品已停止招募');
      if (input.quote_cents > campaign!.budget_cents) fail(400, '报价不能高于合作预算');
      if (this.db.prepare('SELECT id FROM applications WHERE campaign_id=? AND creator_id=?').get(campaignId, userId)) fail(409, '你已申请过该产品');
      const applicationId = id();
      this.db.prepare('INSERT INTO applications(id,campaign_id,creator_id,pitch,quote_cents) VALUES(?,?,?,?,?)').run(applicationId, campaignId, userId, input.pitch, input.quote_cents);
      return { id: applicationId };
    }).immediate();
  }
  decide(userId: string, applicationId: string, decision: 'accept' | 'reject' | 'withdraw') {
    return this.db.transaction(() => {
      const a = this.db.prepare('SELECT * FROM applications WHERE id=?').get(applicationId) as Application | undefined;
      if (!a) fail(404, '申请不存在');
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id=?').get(a!.campaign_id) as Campaign;
      if (decision === 'withdraw') {
        this.role(userId, 'creator'); if (a!.creator_id !== userId) fail(403, '无权撤回他人申请');
      } else {
        this.role(userId, 'seller'); if (c.seller_id !== userId) fail(403, '无权处理其他卖家的申请');
      }
      // Idempotent accept is scoped to the campaign owner, never the request body.
      if (decision === 'accept' && a!.status === 'accepted') return this.db.prepare('SELECT id FROM orders WHERE campaign_id=?').get(c.id);
      if (a!.status !== 'pending' || c.status !== 'open') fail(409, '申请状态已变化，请刷新');
      if (decision !== 'accept') {
        this.db.prepare('UPDATE applications SET status=? WHERE id=?').run(decision === 'withdraw' ? 'withdrawn' : 'rejected', applicationId); return { ok: true };
      }
      const orderId = id(); const fee = Math.round(a!.quote_cents * 18 / 100);
      this.db.prepare("INSERT INTO orders(id,campaign_id,seller_id,creator_id,gross_cents,fee_cents,creator_cents,status) VALUES(?,?,?,?,?,?,?,'awaiting_payment')").run(orderId, c.id, userId, a!.creator_id, a!.quote_cents, fee, a!.quote_cents - fee);
      this.db.prepare("UPDATE applications SET status=CASE WHEN id=? THEN 'accepted' ELSE 'rejected' END WHERE campaign_id=? AND status='pending'").run(applicationId, c.id);
      this.db.prepare("UPDATE campaigns SET status='contracted' WHERE id=?").run(c.id);
      this.event(orderId, userId, 'accepted', '报价与 18% 服务费已锁定；等待模拟付款');
      return { id: orderId };
    }).immediate();
  }
  act(userId: string, orderId: string, action: string, body: unknown = {}) {
    return this.db.transaction(() => {
      const o = this.db.prepare('SELECT * FROM orders WHERE id=?').get(orderId) as Order | undefined;
      if (!o) fail(404, '订单不存在');
      const order = o!;
      if (![order.seller_id, order.creator_id].includes(userId)) fail(403, '无权操作此订单');
      const isCreatorAction = action === 'deliver' || action === 'consent_refund';
      if (isCreatorAction ? userId !== order.creator_id : userId !== order.seller_id) fail(403, '当前身份不能执行此订单操作');
      if (action === 'pay') {
        if (['in_progress', 'submitted', 'revision_requested', 'completed'].includes(order.status)) return { ok: true, repeated: true };
        if (order.status !== 'awaiting_payment') fail(409, '当前状态不能付款');
        this.transfer(order.id, 'payment', `simulated_external:${order.seller_id}`, `escrow:${order.id}`, order.gross_cents);
        this.db.prepare("UPDATE orders SET status='in_progress' WHERE id=?").run(order.id);
        this.event(order.id, userId, 'simulated_payment', '仅测试资金，无真实扣款');
      } else if (action === 'deliver') {
        if (!['in_progress', 'revision_requested'].includes(order.status)) fail(409, '付款后或收到修改要求后才能交付');
        const input = deliveryInput.parse(body);
        this.db.prepare('INSERT INTO deliveries(id,order_id,url,note) VALUES(?,?,?,?)').run(id(), order.id, input.url, input.note);
        this.db.prepare("UPDATE orders SET status='submitted' WHERE id=?").run(order.id);
        this.event(order.id, userId, 'delivered', input.note);
      } else if (action === 'revise') {
        if (order.status !== 'submitted') fail(409, '仅可对已提交的内容要求修改');
        const { note } = z.object({ note: text(3000) }).parse(body);
        this.db.prepare("UPDATE orders SET status='revision_requested' WHERE id=?").run(order.id);
        this.event(order.id, userId, 'revision_requested', note);
      } else if (action === 'approve') {
        if (order.status === 'completed') return { ok: true, repeated: true };
        if (order.status !== 'submitted') fail(409, '创作者交付后才能验收');
        this.transfer(order.id, 'platform_fee', `escrow:${order.id}`, 'simulated_platform_revenue', order.fee_cents);
        this.transfer(order.id, 'creator_earning', `escrow:${order.id}`, `simulated_creator:${order.creator_id}`, order.creator_cents);
        this.db.prepare("UPDATE orders SET status='completed' WHERE id=?").run(order.id);
        this.db.prepare("UPDATE campaigns SET status='completed' WHERE id=?").run(order.campaign_id);
        this.event(order.id, userId, 'approved', '模拟结算完成，不代表真实可提现余额');
      } else if (action === 'cancel') {
        if (order.status === 'cancelled') return { ok: true, repeated: true };
        if (order.status !== 'awaiting_payment') fail(409, '付款后不能直接取消；需要双方同意退款');
        this.db.prepare("UPDATE orders SET status='cancelled' WHERE id=?").run(order.id);
        this.db.prepare("UPDATE campaigns SET status='closed' WHERE id=?").run(order.campaign_id);
        this.event(order.id, userId, 'cancelled');
      } else if (action === 'request_refund') {
        if (!['in_progress', 'submitted', 'revision_requested'].includes(order.status)) fail(409, '当前状态不能申请退款');
        const { note } = z.object({ note: text(3000) }).parse(body);
        // A request does not transfer money; the creator must explicitly consent.
        this.event(order.id, userId, 'refund_requested', note);
      } else if (action === 'consent_refund') {
        if (order.status === 'refunded') return { ok: true, repeated: true };
        if (!['in_progress', 'submitted', 'revision_requested'].includes(order.status)) fail(409, '当前状态不能退款');
        if (!this.db.prepare("SELECT id FROM order_events WHERE order_id=? AND action='refund_requested'").get(order.id)) fail(409, '卖家尚未提出退款申请');
        this.transfer(order.id, 'refund', `escrow:${order.id}`, `simulated_refund:${order.seller_id}`, order.gross_cents);
        this.db.prepare("UPDATE orders SET status='refunded' WHERE id=?").run(order.id);
        this.db.prepare("UPDATE campaigns SET status='closed' WHERE id=?").run(order.campaign_id);
        this.event(order.id, userId, 'refund_consented', '创作者同意全额模拟退款，无服务费或创作者收入');
      } else fail(400, '不支持的订单操作');
      return { ok: true };
    }).immediate();
  }
  snapshot(userId: string): Snapshot {
    const user = this.account(userId);
    const campaigns = (user.role === 'seller'
      ? this.db.prepare('SELECT * FROM campaigns WHERE seller_id=? ORDER BY created_at DESC').all(userId)
      : this.db.prepare("SELECT * FROM campaigns WHERE status='open' ORDER BY created_at DESC").all()) as Campaign[];
    const applications = (user.role === 'seller'
      ? this.db.prepare('SELECT a.*,u.name creator_name,c.title campaign_title FROM applications a JOIN campaigns c ON c.id=a.campaign_id JOIN accounts u ON u.id=a.creator_id WHERE c.seller_id=?').all(userId)
      : this.db.prepare('SELECT a.*,c.title campaign_title FROM applications a JOIN campaigns c ON c.id=a.campaign_id WHERE a.creator_id=?').all(userId)) as Application[];
    const scope = 'SELECT id FROM orders WHERE seller_id=@userId OR creator_id=@userId';
    const orders = this.db.prepare('SELECT o.*,c.title campaign_title,u.name creator_name,s.name seller_name FROM orders o JOIN campaigns c ON c.id=o.campaign_id JOIN accounts u ON u.id=o.creator_id JOIN accounts s ON s.id=o.seller_id WHERE o.seller_id=? OR o.creator_id=? ORDER BY o.created_at DESC').all(userId,userId) as Order[];
    const deliveries = this.db.prepare(`SELECT * FROM deliveries WHERE order_id IN (${scope}) ORDER BY created_at`).all({ userId }) as Delivery[];
    const events = this.db.prepare(`SELECT * FROM order_events WHERE order_id IN (${scope}) ORDER BY id`).all({ userId }) as Event[];
    const transfers = this.db.prepare(`SELECT * FROM transfers WHERE order_id IN (${scope}) ORDER BY created_at`).all({ userId }) as Transfer[];
    const sum = (kind: string) => transfers.filter(t => t.kind === kind).reduce((a,t) => a + t.amount_cents, 0);
    return { user, campaigns, applications, orders, deliveries, events, transfers, totals: {
      paid_cents: sum('payment'), escrow_cents: sum('payment') - sum('platform_fee') - sum('creator_earning') - sum('refund'),
      platform_cents: sum('platform_fee'), creator_cents: sum('creator_earning'), refunded_cents: sum('refund'),
    } };
  }
}
