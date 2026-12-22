import { beforeEach, afterEach, beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { openDatabase } from '@/lib/platform/database';
import { PlatformService, PlatformError } from '@/lib/platform/service';
import { DemandService, type DemandDeps } from '@/lib/demands/service';
import { DEMAND_DIMENSIONS, scoreDemand, verdictOf } from '@/lib/scoring/demand';
import { collectDemands, normalizeItem, reachWebSearch, type ReachRunner } from '@/lib/demands/collector';
import type { DemandReport, ResearchAngles } from '@/lib/demands/types';
import { SDKResearchModel, type ResearchModel } from '@/lib/research/researcher';

let p: PlatformService;
let seller: string;
let other: string;

beforeEach(() => {
  p = new PlatformService(openDatabase(':memory:'));
  seller = p.register({ email: 'seller@test.com', password: 'password123', name: 'Seller', role: 'seller' }).user.id;
  other = p.register({ email: 'other@test.com', password: 'password123', name: 'Other', role: 'seller' }).user.id;
});
afterEach(() => {
  p.db.close();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function status(fn: () => unknown, code: number) {
  try {
    fn();
    throw new Error('Expected failure');
  } catch (e) {
    expect(e).toBeInstanceOf(PlatformError);
    expect((e as PlatformError).status).toBe(code);
  }
}

async function statusAsync(fn: () => Promise<unknown>, code: number) {
  try {
    await fn();
    throw new Error('Expected failure');
  } catch (e) {
    expect(e).toBeInstanceOf(PlatformError);
    expect((e as PlatformError).status).toBe(code);
  }
}

function fakeModel(overrides?: Partial<ResearchModel>): ResearchModel {
  return {
    plan: async ({ reserveCall }) => {
      reserveCall();
      return { angles: [{ title: '付费信号', question: 'Q1' }, { title: '竞争格局', question: 'Q2' }] } satisfies ResearchAngles;
    },
    work: async ({ reserveCall }) => {
      reserveCall();
      return { summary: '研究笔记', key_points: ['要点一', '要点二'] };
    },
    synthesize: async ({ reserveCall, evidence }) => {
      reserveCall();
      return {
        headline: '综合结论',
        summary: '综合摘要',
        claims: evidence.length ? [{ statement: '有证据的结论', source_ids: [evidence[0].id] }] : [],
        plan: { mvp: 'MVP 范围', milestones: ['第 1 周验证'], monetization: ['订阅制'], risks: ['竞争风险'] },
        gaps: ['样本不足'],
      } satisfies DemandReport;
    },
    ...overrides,
  };
}

function fakeDeps(overrides?: Partial<DemandDeps>): DemandDeps {
  return {
    probe: async () => ({ ready: true, channels: ['web', 'github', 'v2ex', 'bilibili', 'youtube'] }),
    collect: async (input) => ({
      items: [
        {
          channel: 'web',
          title: `${input.topic} 求购帖`,
          url: 'https://example.com/live/1',
          excerpt: `关于${input.topic}的真实需求讨论，求购并附预算。`.repeat(10),
          published_at: new Date().toISOString().slice(0, 10),
          author: 'someone',
          kind: 'live',
        },
      ],
      errors: [],
    }),
    searchWeb: async (query) => [{ title: `结果：${query}`, url: 'https://example.com/s/1', excerpt: '检索摘要'.repeat(60) }],
    liveModel: fakeModel(),
    liveReady: () => true,
    ...overrides,
  };
}

async function advanceAll(s: DemandService, runId: string, reportId: string) {
  let detail = await s.researchAdvance(seller, runId, { report_id: reportId });
  detail = await s.researchAdvance(seller, runId, { report_id: reportId });
  detail = await s.researchAdvance(seller, runId, { report_id: reportId });
  return detail;
}

describe('demand scoring engine', () => {
  it('uses weighted dimensions, deterministic verdicts, and separates strong from dead signals', () => {
    expect(DEMAND_DIMENSIONS.reduce((sum, d) => sum + d.weight, 0)).toBeCloseTo(1, 5);
    expect(verdictOf(80)).toBe('GREENLIGHT');
    expect(verdictOf(65)).toBe('GO');
    expect(verdictOf(50)).toBe('FIX');
    expect(verdictOf(49)).toBe('KILL');

    const hot = scoreDemand({
      channel: 'web',
      title: '急求 求购 需要：付费订阅 SaaS 按次计费外包接单',
      url: 'https://example.com/hot',
      excerpt: '预算五万，急求按次计费的付费方案，愿意签年费订阅，本周就要演示。'.repeat(8),
      published_at: new Date().toISOString().slice(0, 10),
    });
    const dead = scoreDemand({
      channel: 'bilibili',
      title: '随便看看',
      url: 'https://example.com/dead',
      excerpt: '开源 竞品 已有替代品 awesome 清单 收录 alternative 一堆方案',
      published_at: '2020-01-01',
    });
    expect(hot.total).toBeGreaterThan(dead.total);
    expect(['GO', 'GREENLIGHT']).toContain(hot.verdict);
    expect(dead.verdict).toBe('KILL');
    expect(hot.dimensions).toHaveLength(DEMAND_DIMENSIONS.length);
    expect(hot.dimensions.every((d) => d.notes.length > 0)).toBe(true);
    // 两次调用结果完全一致（确定性）。
    expect(scoreDemand({ channel: 'web', title: 't', url: '', excerpt: 'e', published_at: '' })).toEqual(
      scoreDemand({ channel: 'web', title: 't', url: '', excerpt: 'e', published_at: '' }),
    );
  });
});

describe('agent-reach collector', () => {
  it('normalizes CLI items and drops empty titles', () => {
    expect(normalizeItem('web', { title: '  标题  ', url: 'u' }, 'live')?.title).toBe('标题');
    expect(normalizeItem('web', { title: '   ' }, 'live')).toBeNull();
    expect(normalizeItem('github', { title: 'x', text: 'y' }, 'live')?.kind).toBe('live');
  });

  it('collects in parallel and records per-channel errors instead of failing wholesale', async () => {
    const runner: ReachRunner = async (args) =>
      args[0] === 'github'
        ? { ok: true, items: [{ title: 'repo', url: 'https://github.com/a/b', text: 'desc' }] }
        : { ok: false, error: { code: 'UPSTREAM_BROKEN', message: 'network error: TLS/SSL connection has been closed' } };
    const result = await collectDemands({ topic: 'AI 工具', channels: ['github', 'v2ex'], per_channel: 5, mode: 'live' }, runner);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].channel).toBe('github');
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({ channel: 'v2ex', code: 'UPSTREAM_BROKEN' });
  });
});

describe('demand lab workflow (collect → score → research)', () => {
  it('runs the demo flow end to end with marked placeholders and zero model calls', async () => {
    const s = new DemandService(p.db, fakeDeps());
    const created = await s.create(seller, { topic: '跨境电商选品', mode: 'demo' });
    expect(created.run.status).toBe('ready');
    expect(created.items.length).toBeGreaterThan(3);
    expect(created.items.every((i) => i.kind === 'demo')).toBe(true);

    const scored = s.score(seller, created.run.id);
    expect(scored.items.every((i) => i.score_total !== null && i.verdict !== null)).toBe(true);
    // 结果按分数降序返回。
    const totals = scored.items.map((i) => i.score_total!);
    expect([...totals].sort((a, b) => b - a)).toEqual(totals);

    const top = scored.items[0];
    let research = s.researchInit(seller, created.run.id, { item_id: top.id });
    expect(research.report.status).toBe('ready');
    status(() => s.researchInit(seller, created.run.id, { item_id: top.id }), 409);

    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id });
    expect(research.phases.plan?.status).toBe('completed');
    expect((research.phases.plan?.output as ResearchAngles).angles.length).toBeGreaterThan(0);

    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id });
    expect(research.phases.research?.status).toBe('completed');
    expect(research.evidence.length).toBeGreaterThan(0);
    expect(research.evidence.every((e) => e.kind === 'demo' && e.url.startsWith('https://example.com'))).toBe(true);

    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id });
    expect(research.report.status).toBe('completed');
    expect(research.report.model_calls).toBe(0);
    const report = research.phases.synthesize?.output as DemandReport;
    expect(report.headline).toContain('演示');
    expect(report.plan.mvp.length).toBeGreaterThan(0);
    expect(report.gaps.length).toBeGreaterThan(0);
    expect(research.evidence.some((e) => e.id === 'e1')).toBe(true);
  });

  it('gates live research behind model configuration', async () => {
    const s = new DemandService(p.db, fakeDeps({ liveReady: () => false }));
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    status(() => s.researchInit(seller, created.run.id, { item_id: created.items[0].id, mode: 'live' }), 503);
    expect(() => s.researchInit(seller, created.run.id, { item_id: created.items[0].id, mode: 'demo' })).not.toThrow();
  });

  it('rejects fabricated evidence ids from the live model', async () => {
    const deps = fakeDeps({
      liveModel: fakeModel({
        synthesize: async ({ reserveCall }) => {
          reserveCall();
          return {
            headline: '伪造引用',
            summary: 's',
            claims: [{ statement: '编造的结论', source_ids: ['e999'] }],
            plan: { mvp: 'm', milestones: [], monetization: [], risks: [] },
            gaps: [],
          };
        },
      }),
    });
    const s = new DemandService(p.db, deps);
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    let research = s.researchInit(seller, created.run.id, { item_id: created.items[0].id, mode: 'live' });
    research = await advanceAll(s, created.run.id, research.report.id);
    expect(research.report.status).toBe('failed');
    expect(research.phases.synthesize?.status).toBe('failed');
    expect(research.phases.synthesize?.error).toContain('不存在');
  });

  it('enforces the shared model-call budget across phases', async () => {
    const deps = fakeDeps({
      liveModel: fakeModel({
        plan: async ({ reserveCall }) => {
          reserveCall();
          // 超过 schema 上限的 5 个角度，迫使 synthesize 阶段撞到预算墙。
          return { angles: Array.from({ length: 5 }, (_, i) => ({ title: `角度${i}`, question: 'Q' })) };
        },
      }),
    });
    const s = new DemandService(p.db, deps);
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    let research = s.researchInit(seller, created.run.id, { item_id: created.items[0].id, mode: 'live' });
    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id }); // plan 1
    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id }); // workers 5 → 6 total
    expect(research.report.model_calls).toBe(6);
    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id }); // synthesize 超预算
    expect(research.report.status).toBe('failed');
    expect(research.report.error).toContain('预算');
    // 失败的阶段可以重试，尝试次数递增且有上限。
    expect(research.phases.synthesize?.attempts).toBe(1);
  });

  it('isolates ownership and enforces the daily run quota', async () => {
    const s = new DemandService(p.db, fakeDeps());
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    status(() => s.detail(other, created.run.id), 404);
    status(() => s.score(other, created.run.id), 404);
    status(() => s.researchInit(other, created.run.id, { item_id: created.items[0].id }), 404);

    for (let i = 0; i < 9; i++) await s.create(seller, { topic: `工具${i}`, mode: 'demo' });
    // 配额检查发生在采集之前，超出直接 429。
    await statusAsync(() => s.create(seller, { topic: '超出配额', mode: 'demo' }), 429);
    const runs = s.db.prepare('SELECT count(*) n FROM demand_runs WHERE owner_id=?').get(seller) as { n: number };
    expect(runs.n).toBe(10);
  });
});

describe('cancellation flows', () => {
  it('cancels a research task, allows restart, and cancels the whole run', async () => {
    const s = new DemandService(p.db, fakeDeps());
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    const scored = s.score(seller, created.run.id);
    let research = s.researchInit(seller, created.run.id, { item_id: scored.items[0].id });
    research = await s.researchAdvance(seller, created.run.id, { report_id: research.report.id }); // plan 完成

    const cancelled = s.cancelResearch(seller, created.run.id, { report_id: research.report.id });
    expect(cancelled.report.status).toBe('failed');
    expect(cancelled.report.error).toContain('已取消');
    await statusAsync(() => s.researchAdvance(seller, created.run.id, { report_id: research.report.id }), 409);

    // 重新开始：同一行被重置为 ready。
    const restarted = s.researchInit(seller, created.run.id, { item_id: scored.items[0].id });
    expect(restarted.report.id).toBe(research.report.id);
    expect(restarted.report.status).toBe('ready');
    expect(restarted.report.error).toBe('');

    // 取消整个采集任务后，研究不能再开始或推进。
    const afterCancel = s.cancel(seller, created.run.id);
    expect(afterCancel.run.status).toBe('cancelled');
    status(() => s.researchInit(seller, created.run.id, { item_id: scored.items[0].id }), 409);
    await statusAsync(() => s.researchAdvance(seller, created.run.id, { report_id: research.report.id }), 409);
    // 已取消的任务重复取消是幂等的。
    expect(s.cancel(seller, created.run.id).run.status).toBe('cancelled');
  });
});

describe('search fallback chain', () => {
  it('falls back from web search to github search and reports when both fail', async () => {
    const fallbackRunner: ReachRunner = async (args) =>
      args[0] === 'web'
        ? { ok: false, error: { code: 'UPSTREAM_BROKEN', message: 'blocked' } }
        : { ok: true, items: [{ title: 'gh result', url: 'https://github.com/x/y', text: 'desc' }] };
    const hits = await reachWebSearch('跨境电商工具', fallbackRunner);
    expect(hits).toHaveLength(1);
    expect(hits[0].url).toContain('github.com');

    const failing: ReachRunner = async () => ({ ok: false, error: { code: 'DOWN', message: 'all channels down' } });
    await expect(reachWebSearch('q', failing)).rejects.toThrow('检索不可用');

    // 完整查询无结果时，用宽泛的 fallbackQuery 再试一次 github。
    const narrow: ReachRunner = async (args) => {
      const query = args.join(' ');
      if (args[0] === 'web') return { ok: false, error: { code: 'UPSTREAM_BROKEN', message: 'blocked' } };
      return query.includes('付费信号') ? { ok: true, items: [] } : { ok: true, items: [{ title: 'topic repo', url: 'https://github.com/t/repo', text: 'd' }] };
    };
    const recovered = await reachWebSearch('工具 付费信号', narrow, '工具');
    expect(recovered[0].title).toBe('topic repo');
  });
});

describe('live model chain (OpenAI-compatible endpoint)', () => {
  let server: ReturnType<typeof createServer>;
  let baseUrl: string;
  let mockRequests = 0;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        mockRequests++;
        const parsed = JSON.parse(body || '{}') as { messages?: Array<{ content?: string }> };
        const prompt = (parsed.messages || []).map((m) => m.content || '').join('\n');
        let obj: unknown;
        if (prompt.includes('生成 1–4 个研究角度')) {
          obj = { angles: [{ title: '付费信号', question: '谁在付钱？' }, { title: '竞争格局', question: '已有哪些方案？' }] };
        } else if (prompt.includes('只负责角度')) {
          obj = { summary: '真实模型链路的研究笔记（mock 端点输出）。', key_points: ['要点一', '要点二'] };
        } else {
          const ids = [...new Set([...prompt.matchAll(/\[(e\d+)\]/g)].map((m) => m[1]))];
          obj = {
            headline: '连通性验证：真实模型链路输出',
            summary: '由本地 OpenAI 兼容端点返回的综合报告，用于验证 planner → workers → synthesizer 全链路与引用校验。',
            claims: ids.length ? [{ statement: '检索到的首条证据存在。', source_ids: [ids[0]] }] : [],
            plan: { mvp: '单场景 MVP', milestones: ['第 1 周验证'], monetization: ['订阅'], risks: ['样本不足'] },
            gaps: ['证据较少，需扩大检索'],
          };
        }
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({
          id: 'chatcmpl-mock', object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: 'mock-model',
          choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(obj) }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
        }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  });
  afterAll(() => server.close());

  beforeEach(() => {
    vi.stubEnv('AGENT_API_KEY', 'test-key');
    vi.stubEnv('AGENT_BASE_URL', baseUrl);
    vi.stubEnv('AGENT_MODEL', 'mock-model');
    mockRequests = 0;
  });

  it('completes plan → workers → synthesize through the SDK with budgets and citation checks', async () => {
    const deps = fakeDeps({
      liveModel: new SDKResearchModel(),
      searchWeb: async (query) => [{ title: `检索：${query}`, url: 'https://example.com/live-search', excerpt: '真实检索摘要'.repeat(30) }],
    });
    const s = new DemandService(p.db, deps);
    const created = await s.create(seller, { topic: '工具', mode: 'demo' });
    let research = s.researchInit(seller, created.run.id, { item_id: created.items[0].id, mode: 'live' });
    research = await advanceAll(s, created.run.id, research.report.id);

    expect(research.report.status).toBe('completed');
    expect(research.report.model_calls).toBe(4); // plan 1 + 2 workers + synthesize 1
    expect(research.report.search_calls).toBe(2);
    expect(mockRequests).toBe(4);
    expect(research.evidence.every((e) => e.kind === 'reach')).toBe(true);

    const report = research.phases.synthesize?.output as DemandReport;
    expect(report.headline).toContain('连通性验证');
    expect(report.claims[0]?.source_ids[0]).toMatch(/^e\d+$/);
    expect(research.evidence.some((e) => e.id === report.claims[0]?.source_ids[0])).toBe(true);
    expect(report.plan.mvp.length).toBeGreaterThan(0);
    // 研究员笔记已保存在 research 阶段输出中。
    const notes = (research.phases.research?.output as { notes: unknown[] }).notes;
    expect(notes).toHaveLength(2);
  });
});

describe('platform route contract', () => {
  beforeEach(() => {
    vi.stubEnv('VERIFYKIT_DB_PATH', ':memory:');
  });

  async function routeRequest(path: string[], init?: RequestInit) {
    const { GET, POST } = await import('@/app/api/platform/[...path]/route');
    const { NextRequest } = await import('next/server');
    const url = `http://localhost/api/platform/${path.join('/')}`;
    const nextRequest = new NextRequest(url, init as never);
    const context = { params: Promise.resolve({ path }) };
    return init?.method === 'POST' ? POST(nextRequest, context) : GET(nextRequest, context);
  }

  it('requires a session for demand endpoints', async () => {
    const res = await routeRequest(['demands']);
    expect(res.status).toBe(401);
  });

  it('creates a demo collection run through the API with origin checks', async () => {
    const headers = { 'Content-Type': 'application/json', origin: 'http://localhost', host: 'localhost' };
    const registered = await routeRequest(['auth', 'register'], {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: 'api-seller@test.com', password: 'password123', name: 'Api Seller', role: 'seller' }),
    });
    expect(registered.status).toBe(200);
    const cookie = registered.cookies.get('vk_platform_session')?.value;
    expect(cookie).toBeTruthy();

    const created = await routeRequest(['demands'], {
      method: 'POST',
      headers: { ...headers, cookie: `vk_platform_session=${cookie}` },
      body: JSON.stringify({ topic: '接口测试主题', mode: 'demo' }),
    });
    expect(created.status).toBe(201);
    const body = await created.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.run.status).toBe('ready');

    // 缺少 Origin 的写请求被拒绝。
    const noOrigin = await routeRequest(['demands'], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: `vk_platform_session=${cookie}` },
      body: JSON.stringify({ topic: 'x', mode: 'demo' }),
    });
    expect(noOrigin.status).toBe(403);
  });
});
