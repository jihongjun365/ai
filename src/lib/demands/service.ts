import type Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { PlatformError } from '@/lib/platform/service';
import { migrateDemands } from './database';
import {
  DEMAND_CHANNELS,
  CHANNEL_LABELS,
  RESEARCH_PHASES,
  demandInput,
  researchAdvanceInput,
  researchInitInput,
  type DemandDetail,
  type DemandInput,
  type DemandItemRow,
  type DemandList,
  type DemandReport,
  type DemandReportDetail,
  type DemandReportRow,
  type DemandRun,
  type PhaseState,
  type ReportPhases,
  type ResearchAngles,
  type ResearchPhase,
  type WorkerNotes,
} from './types';
import { collectDemands, probeReach, reachWebSearch, type CollectResult, type ReachRunner, spawnReachRunner } from './collector';
import { demoItems } from './fixtures';
import { scoreDemand } from '@/lib/scoring/demand';
import { DemoResearchModel, SDKResearchModel, type ResearchDemandContext, type ResearchEvidence, type ResearchModel } from '@/lib/research/researcher';
import { liveConfigured } from '@/lib/agents/provider';

export const MAX_RESEARCH_MODEL_CALLS = 6; // plan 1 + workers ≤4 + synthesize 1
export const MAX_RESEARCH_SEARCH_CALLS = 4;
export const DAILY_RUN_LIMIT = 10;
export const MAX_PHASE_ATTEMPTS = 3;

const fail = (code: number, message: string): never => {
  throw new PlatformError(code, message);
};

export interface DemandDeps {
  probe: () => ReturnType<typeof probeReach>;
  collect: (input: DemandInput) => Promise<CollectResult>;
  searchWeb: (query: string, fallbackQuery?: string) => Promise<Array<{ title: string; url: string; excerpt: string }>>;
  liveModel: ResearchModel;
  liveReady: () => boolean;
}

export function defaultDeps(runner: ReachRunner = spawnReachRunner()): DemandDeps {
  return {
    probe: () => probeReach(runner),
    collect: (input) => collectDemands(input, runner),
    searchWeb: (query, fallbackQuery) => reachWebSearch(query, runner, fallbackQuery),
    liveModel: new SDKResearchModel(),
    liveReady: () => liveConfigured(),
  };
}

interface AdvanceSelection {
  run: DemandRun;
  report: DemandReportRow;
  phase: ResearchPhase;
}

export class DemandService {
  private probeCache: { at: number; value: Awaited<ReturnType<DemandDeps['probe']>> } | undefined;

  constructor(
    readonly db: Database.Database,
    readonly deps: DemandDeps = defaultDeps(),
  ) {
    migrateDemands(db);
  }

  private seller(owner: string) {
    const row = this.db.prepare('SELECT role FROM accounts WHERE id=?').get(owner) as { role: string } | undefined;
    if (!row) fail(401, '请先登录合作工作台');
    if (row!.role !== 'seller') fail(403, '需求采集暂时仅向卖家开放');
  }

  private owned(owner: string, id: string): DemandRun {
    this.seller(owner);
    const row = this.db.prepare('SELECT * FROM demand_runs WHERE id=? AND owner_id=?').get(id, owner) as DemandRun | undefined;
    return row || fail(404, '采集任务不存在或无权访问');
  }

  private async reachStatus() {
    if (this.probeCache && Date.now() - this.probeCache.at < 60000) return this.probeCache.value;
    const value = await this.deps.probe();
    this.probeCache = { at: Date.now(), value };
    return value;
  }

  async list(owner: string): Promise<DemandList> {
    this.seller(owner);
    const reach = await this.reachStatus();
    return {
      runs: this.db
        .prepare('SELECT id,topic,mode,status,created_at FROM demand_runs WHERE owner_id=? ORDER BY created_at DESC LIMIT 30')
        .all(owner) as DemandList['runs'],
      channels: DEMAND_CHANNELS.map((id) => ({ id, label: CHANNEL_LABELS[id] })),
      reach_ready: reach.ready,
      live_ready: this.deps.liveReady(),
      max_model_calls: MAX_RESEARCH_MODEL_CALLS,
      max_search_calls: MAX_RESEARCH_SEARCH_CALLS,
      daily_limit: DAILY_RUN_LIMIT,
    };
  }

  async create(owner: string, body: unknown): Promise<DemandDetail> {
    this.seller(owner);
    const input = demandInput.parse(body);
    const recent = this.db
      .prepare('SELECT count(*) n FROM demand_runs WHERE owner_id=? AND created_at>?')
      .get(owner, new Date(Date.now() - 86400000).toISOString()) as { n: number };
    if (recent.n >= DAILY_RUN_LIMIT) fail(429, `每个卖家每天最多创建 ${DAILY_RUN_LIMIT} 个需求采集任务`);

    // 采集（网络/子进程）在事务之外执行，避免长时间持有写锁。
    const collected: CollectResult =
      input.mode === 'demo'
        ? { items: demoItems(input.topic), errors: [] }
        : await this.deps.collect(input);

    const id = randomUUID();
    const status = collected.items.length ? 'ready' : 'failed';
    const error = collected.items.length
      ? ''
      : collected.errors.length
        ? `所有渠道采集失败：${collected.errors.map((e) => `${e.channel}(${e.code})`).join('、')}`
        : '没有采集到任何需求条目';
    this.db.transaction(() => {
      this.db
        .prepare('INSERT INTO demand_runs(id,owner_id,topic,channels_json,mode,status,error,errors_json) VALUES(?,?,?,?,?,?,?,?)')
        .run(id, owner, input.topic, JSON.stringify(input.channels), input.mode, status, error, JSON.stringify(collected.errors));
      const insert = this.db.prepare(
        'INSERT INTO demand_items(id,run_id,channel,title,url,excerpt,published_at,author,kind) VALUES(?,?,?,?,?,?,?,?,?)',
      );
      collected.items.forEach((item) => insert.run(randomUUID(), id, item.channel, item.title, item.url, item.excerpt, item.published_at, item.author, item.kind));
    }).immediate();
    return this.detail(owner, id);
  }

  detail(owner: string, id: string): DemandDetail {
    const run = this.owned(owner, id);
    const items = this.db
      .prepare(
        'SELECT * FROM demand_items WHERE run_id=? ORDER BY (score_total IS NULL), score_total DESC, created_at ASC',
      )
      .all(id) as DemandItemRow[];
    const reports = this.db
      .prepare('SELECT id,item_id,mode,status,created_at FROM demand_reports WHERE run_id=? ORDER BY created_at DESC')
      .all(id) as DemandDetail['reports'];
    return { run, items, reports };
  }

  score(owner: string, id: string): DemandDetail {
    this.owned(owner, id);
    const items = this.db.prepare('SELECT * FROM demand_items WHERE run_id=?').all(id) as DemandItemRow[];
    const update = this.db.prepare('UPDATE demand_items SET score_total=?, verdict=?, score_json=? WHERE id=?');
    this.db.transaction(() => {
      for (const item of items) {
        const result = scoreDemand(item);
        update.run(result.total, result.verdict, JSON.stringify(result), item.id);
      }
    }).immediate();
    return this.detail(owner, id);
  }

  cancel(owner: string, id: string): DemandDetail {
    const run = this.owned(owner, id);
    if (run.status === 'cancelled') return this.detail(owner, id);
    this.db.transaction(() => {
      this.db.prepare("UPDATE demand_runs SET status='cancelled' WHERE id=? AND status<>'cancelled'").run(id);
      // 正在执行的研究阶段一并释放租约并标记取消。
      this.db
        .prepare("UPDATE demand_reports SET status='failed', error='采集任务已取消', lease_token=NULL, lease_until=0 WHERE run_id=? AND status='running'")
        .run(id);
    }).immediate();
    return this.detail(owner, id);
  }

  cancelResearch(owner: string, id: string, body: unknown): DemandReportDetail {
    this.owned(owner, id);
    const { report_id } = researchAdvanceInput.parse(body);
    const report = this.db
      .prepare('SELECT * FROM demand_reports WHERE id=? AND run_id=? AND owner_id=?')
      .get(report_id, id, owner) as DemandReportRow | undefined;
    if (!report) fail(404, '研究任务不存在或无权访问');
    if (report!.status === 'completed') fail(409, '研究任务已完成，无法取消');
    this.db.transaction(() => {
      const phases = JSON.parse(report!.phases_json) as ReportPhases;
      for (const phase of RESEARCH_PHASES) {
        if (phases[phase]?.status === 'running' || phases[phase]?.status === 'pending') {
          phases[phase] = { ...(phases[phase] as PhaseState), status: phases[phase]!.status === 'running' ? 'failed' : phases[phase]!.status, error: '已取消（人工）' };
        }
      }
      this.db
        .prepare("UPDATE demand_reports SET status='failed', error='已取消（人工）', phases_json=?, lease_token=NULL, lease_until=0 WHERE id=?")
        .run(JSON.stringify(phases), report_id);
    }).immediate();
    return this.researchDetail(owner, id, report_id);
  }

  researchInit(owner: string, id: string, body: unknown): DemandReportDetail {
    const run = this.owned(owner, id);
    if (run.status === 'cancelled') fail(409, '采集任务已取消，无法开始研究');
    const input = researchInitInput.parse(body);
    if (input.mode === 'live' && !this.deps.liveReady()) fail(503, '真实模型未配置，请配置服务端 Agent 环境变量，或选择演示模式');
    const item = this.db.prepare('SELECT * FROM demand_items WHERE id=? AND run_id=?').get(input.item_id, id) as DemandItemRow | undefined;
    if (!item) fail(404, '需求条目不存在');
    const mode = input.mode || (this.db.prepare('SELECT mode FROM demand_runs WHERE id=?').get(id) as { mode: 'demo' | 'live' }).mode;
    const existing = this.db.prepare('SELECT * FROM demand_reports WHERE run_id=? AND item_id=?').get(id, input.item_id) as DemandReportRow | undefined;
    const phases: ReportPhases = { plan: { status: 'pending', attempts: 0 }, research: { status: 'pending', attempts: 0 }, synthesize: { status: 'pending', attempts: 0 } } as ReportPhases;
    if (existing && existing.status !== 'failed') fail(409, '该需求已有研究任务，请继续执行或查看结果');
    if (existing) {
      this.db
        .prepare("UPDATE demand_reports SET status='ready', phases_json=?, model_calls=0, search_calls=0, error='', lease_token=NULL, lease_until=0 WHERE id=?")
        .run(JSON.stringify(phases), existing.id);
      return this.researchDetail(owner, id, existing.id);
    }
    const reportId = randomUUID();
    this.db
      .prepare('INSERT INTO demand_reports(id,run_id,item_id,owner_id,mode,phases_json) VALUES(?,?,?,?,?,?)')
      .run(reportId, id, input.item_id, owner, mode, JSON.stringify(phases));
    return this.researchDetail(owner, id, reportId);
  }

  researchDetail(owner: string, id: string, reportId: string): DemandReportDetail {
    this.owned(owner, id);
    const report = this.db
      .prepare('SELECT * FROM demand_reports WHERE id=? AND run_id=? AND owner_id=?')
      .get(reportId, id, owner) as DemandReportRow | undefined;
    if (!report) fail(404, '研究任务不存在或无权访问');
    return {
      report: report!,
      phases: JSON.parse(report!.phases_json) as ReportPhases,
      evidence: this.db.prepare('SELECT * FROM demand_evidence WHERE report_id=? ORDER BY created_at, id').all(reportId) as DemandReportDetail['evidence'],
    };
  }

  private reserve(reportId: string, lease: string, column: 'model_calls' | 'search_calls', limit: number) {
    const result = this.db
      .prepare(`UPDATE demand_reports SET ${column}=${column}+1 WHERE id=? AND lease_token=? AND ${column}<?`)
      .run(reportId, lease, limit);
    if (!result.changes) fail(429, '研究任务调用预算已耗尽；失败尝试也计入预算');
  }

  private assertLease(reportId: string, lease: string) {
    const row = this.db
      .prepare("SELECT id FROM demand_reports WHERE id=? AND lease_token=? AND status='running' AND lease_until>?")
      .get(reportId, lease, Date.now());
    if (!row) fail(409, '研究任务已取消或执行租约已过期，请刷新');
  }

  async researchAdvance(owner: string, id: string, body: unknown): Promise<DemandReportDetail> {
    this.owned(owner, id);
    const { report_id } = researchAdvanceInput.parse(body);
    const lease = randomUUID();
    const selected = this.db.transaction((): AdvanceSelection => {
      const runRow = this.db.prepare('SELECT * FROM demand_runs WHERE id=?').get(id) as DemandRun;
      if (runRow.status === 'cancelled') fail(409, '采集任务已取消');
      const report = this.db
        .prepare('SELECT * FROM demand_reports WHERE id=? AND run_id=? AND owner_id=?')
        .get(report_id, id, owner) as DemandReportRow | undefined;
      if (!report) fail(404, '研究任务不存在或无权访问');
      if (report!.status === 'completed') fail(409, '研究任务已结束');
      if (report!.error.startsWith('已取消')) fail(409, '研究任务已取消；如需继续请重新开始研究');
      if (report!.status === 'running' && report!.lease_until > Date.now()) fail(409, '已有阶段执行中，请勿重复启动');
      const phases = JSON.parse(report!.phases_json) as ReportPhases;
      const phase = RESEARCH_PHASES.find((p) => phases[p]?.status !== 'completed');
      if (!phase) fail(409, '没有可执行阶段');
      const state = phases[phase!] as PhaseState & { attempts?: number };
      if ((state.attempts || 0) >= MAX_PHASE_ATTEMPTS) fail(429, `阶段 ${phase} 已达 ${MAX_PHASE_ATTEMPTS} 次尝试上限`);
      phases[phase!] = { ...state, status: 'running', attempts: (state.attempts || 0) + 1, error: '' };
      this.db
        .prepare("UPDATE demand_reports SET status='running', phases_json=?, lease_token=?, lease_until=?, error='' WHERE id=?")
        .run(JSON.stringify(phases), lease, Date.now() + 90000, report_id);
      return { run: this.owned(owner, id), report: report!, phase: phase! };
    }).immediate();

    const { report, phase } = selected;
    const run = this.db.prepare('SELECT * FROM demand_runs WHERE id=?').get(id) as DemandRun;
    const item = this.db.prepare('SELECT * FROM demand_items WHERE id=?').get(report.item_id) as DemandItemRow;
    const demand: ResearchDemandContext = {
      topic: run.topic,
      title: item.title,
      excerpt: item.excerpt,
      channel: item.channel,
      score: item.score_json ? JSON.parse(item.score_json) : null,
    };
    const model = report.mode === 'live' ? this.deps.liveModel : new DemoResearchModel();
    const reserveModel = () => this.reserve(report.id, lease, 'model_calls', MAX_RESEARCH_MODEL_CALLS);
    const signal = AbortSignal.timeout(55000);
    const searchErrors: string[] = [];

    try {
      const phases = JSON.parse(report.phases_json) as ReportPhases;
      const finish = (output: unknown) => {
        phases[phase] = { ...(phases[phase] as PhaseState), status: 'completed', output, error: '' };
        const allDone = RESEARCH_PHASES.every((p) => phases[p]?.status === 'completed');
        this.db.transaction(() => {
          this.assertLease(report.id, lease);
          this.db
            .prepare("UPDATE demand_reports SET phases_json=?, status=?, lease_token=NULL, lease_until=0, error='' WHERE id=? AND lease_token=?")
            .run(JSON.stringify(phases), allDone ? 'completed' : 'ready', report.id, lease);
        }).immediate();
      };

      if (phase === 'plan') {
        const angles = await model.plan({ demand, signal, reserveCall: reserveModel });
        finish(angles);
      } else if (phase === 'research') {
        const angles = (phases.plan?.output || { angles: [] }) as ResearchAngles;
        const evidence: ResearchEvidence[] = [];
        const notes: Array<{ angle: string; notes: WorkerNotes }> = [];
        // 重试前清空上一次尝试写入的证据，避免主键冲突与重复引用。
        this.db.prepare('DELETE FROM demand_evidence WHERE report_id=?').run(report.id);
        const insertEvidence = this.db.prepare('INSERT INTO demand_evidence(id,report_id,angle,title,url,excerpt,kind) VALUES(?,?,?,?,?,?,?)');
        for (const [index, angle] of angles.angles.entries()) {
          let angleEvidence: ResearchEvidence[] = [];
          if (report.mode === 'live') {
            try {
              if (index >= MAX_RESEARCH_SEARCH_CALLS) throw new Error('搜索预算已耗尽');
              this.reserve(report.id, lease, 'search_calls', MAX_RESEARCH_SEARCH_CALLS);
              const hits = await this.deps.searchWeb(`${demand.topic} ${angle.title}`, demand.topic);
              angleEvidence = hits.slice(0, 4).map((h, i) => ({ id: `e${evidence.length + i + 1}`, ...h }));
            } catch (e) {
              searchErrors.push(`${angle.title}：${e instanceof Error ? e.message : '搜索失败'}`);
            }
          } else {
            angleEvidence = demoItemsEvidence(angle.title, index);
          }
          this.db.transaction(() => {
            this.assertLease(report.id, lease);
            angleEvidence.forEach((ev) =>
              insertEvidence.run(ev.id, report.id, angle.title, ev.title.slice(0, 400), ev.url.slice(0, 1000), ev.excerpt.slice(0, 4000), report.mode === 'live' ? 'reach' : 'demo'),
            );
          }).immediate();
          evidence.push(...angleEvidence);
          notes.push({ angle: angle.title, notes: await model.work({ demand, angle, evidence: angleEvidence, signal, reserveCall: reserveModel }) });
        }
        finish({ notes, search_errors: searchErrors });
      } else {
        const angles = (phases.plan?.output || { angles: [] }) as ResearchAngles;
        const researchOut = (phases.research?.output || { notes: [] }) as { notes: Array<{ angle: string; notes: WorkerNotes }>; search_errors?: string[] };
        const rows = this.db.prepare('SELECT * FROM demand_evidence WHERE report_id=? ORDER BY created_at, id').all(report.id) as Array<Omit<ResearchEvidence, 'id'> & { id: string }>;
        const evidence: ResearchEvidence[] = rows.map((r) => ({ id: r.id, title: r.title, url: r.url, excerpt: r.excerpt }));
        const reportOut = await model.synthesize({ demand, angles, notes: researchOut.notes, evidence, signal, reserveCall: reserveModel });
        const allowed = new Set(evidence.map((e) => e.id));
        const bad = reportOut.claims.flatMap((c) => c.source_ids.filter((s) => !allowed.has(s)));
        if (bad.length) throw new PlatformError(422, '研究 Agent 引用了本任务中不存在的证据 ID，已拒绝保存');
        // research 阶段记录的检索失败要合并进最终 gaps（跨 advance 调用，不能用局部变量）。
        const researchGaps = (researchOut.search_errors || []).map((s) => `搜索渠道不可用（${s}），相关结论缺少真实证据`);
        const gaps = [...new Set([...reportOut.gaps, ...researchGaps])].slice(0, 10);
        const final: DemandReport = { ...reportOut, gaps };
        finish(final);
      }
      return this.researchDetail(owner, id, report.id);
    } catch (e) {
      // 服务端保留真实错误用于排查；返回给客户端的消息保持脱敏。
      console.error(`[demand-research] phase=${phase} mode=${report.mode} failed:`, e instanceof Error ? `${e.message}\n${e.stack}` : e);
      const message = e instanceof PlatformError ? e.message : e instanceof Error && /预算已耗尽|租约/.test(e.message) ? e.message : '阶段执行失败：可能是模型、搜索、超时或输出格式错误；没有生成有效结论，可检查配置后重试';
      this.db.transaction(() => {
        // 重读数据库中的最新 phases：selection 事务已把 attempts+1 写入，
        // 直接用内存里的旧行会丢失尝试次数。
        const active = this.db.prepare('SELECT phases_json FROM demand_reports WHERE id=? AND lease_token=?').get(report.id, lease) as { phases_json: string } | undefined;
        if (!active) return;
        const phases = JSON.parse(active.phases_json) as ReportPhases;
        phases[phase] = { ...(phases[phase] as PhaseState), status: 'failed', error: message };
        this.db.prepare("UPDATE demand_reports SET status='failed', phases_json=?, error=?, lease_token=NULL, lease_until=0 WHERE id=? AND lease_token=?").run(JSON.stringify(phases), message, report.id, lease);
      }).immediate();
      return this.researchDetail(owner, id, report.id);
    }
  }
}

/** 演示模式的证据占位（example.com，明确非真实搜索结果）。 */
function demoItemsEvidence(angle: string, index: number): ResearchEvidence[] {
  return [
    { id: `e${index * 2 + 1}`, title: `演示证据 A · ${angle}`, url: 'https://example.com/demo/evidence-a', excerpt: `演示占位内容（不是真实搜索结果）：与「${angle}」相关的讨论摘要，包含价格、预算与替代方案的示例表述。` },
    { id: `e${index * 2 + 2}`, title: `演示证据 B · ${angle}`, url: 'https://example.com/demo/evidence-b', excerpt: `演示占位内容（不是真实搜索结果）：与「${angle}」相关的第二份摘要，包含时间要求与验收标准的示例表述。` },
  ];
}
