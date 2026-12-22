import { z } from 'zod';

// ============================================================
// 需求采集（Demand Lab）— 基于 Agent-Reach 渠道的信息采集，
// 评分与 Agent Researcher（planner → 并行 workers → synthesizer）
// 项目研究的类型定义。
// ============================================================

/** Agent-Reach 默认渠道（装好即用，无需登录）。 */
export const DEMAND_CHANNELS = ['web', 'github', 'v2ex', 'bilibili', 'youtube'] as const;
export type DemandChannel = (typeof DEMAND_CHANNELS)[number];

export const CHANNEL_LABELS: Record<DemandChannel, string> = {
  web: '网页搜索',
  github: 'GitHub',
  v2ex: 'V2EX 热门',
  bilibili: 'B站',
  youtube: 'YouTube',
};

export const demandInput = z.object({
  topic: z.string().trim().min(2).max(120),
  channels: z.array(z.enum(DEMAND_CHANNELS)).min(1).max(DEMAND_CHANNELS.length).default([...DEMAND_CHANNELS]),
  per_channel: z.number().int().min(1).max(10).default(5),
  mode: z.enum(['demo', 'live']),
});
export type DemandInput = z.infer<typeof demandInput>;

/** Agent-Reach CLI 的 JSON envelope（子集）。 */
export interface ReachEnvelope {
  ok?: boolean;
  channel?: string;
  action?: string;
  items?: Array<{
    title?: string;
    url?: string;
    text?: string;
    author?: string;
    published_at?: string;
  }>;
  error?: { code?: string; message?: string };
}

export const demandItem = z.object({
  channel: z.enum(DEMAND_CHANNELS),
  title: z.string().min(1).max(400),
  url: z.string().max(1000),
  excerpt: z.string().max(4000),
  published_at: z.string().max(40),
  author: z.string().max(200).default(''),
  kind: z.enum(['demo', 'live']),
});
export type DemandItemData = z.infer<typeof demandItem>;

export interface DemandRun {
  id: string;
  owner_id: string;
  topic: string;
  channels_json: string;
  mode: 'demo' | 'live';
  status: 'collecting' | 'ready' | 'failed' | 'cancelled';
  error: string;
  errors_json: string;
  created_at: string;
}

export interface DemandItemRow extends DemandItemData {
  id: string;
  run_id: string;
  score_total: number | null;
  verdict: string | null;
  score_json: string | null;
  created_at: string;
}

// ---------- 评分 ----------
export interface DemandScoreDimension {
  key: string;
  labelZh: string;
  score: number;
  weight: number;
  notes: string;
}
export interface DemandScoreResult {
  total: number;
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  verdictZh: string;
  dimensions: DemandScoreDimension[];
  rationale: string;
}

// ---------- Agent Researcher ----------
export const researchAngles = z.object({
  angles: z
    .array(z.object({ title: z.string().min(1).max(120), question: z.string().min(1).max(400) }))
    .min(1)
    .max(4),
});
export type ResearchAngles = z.infer<typeof researchAngles>;

export const workerNotes = z.object({
  summary: z.string().min(1).max(3000),
  key_points: z.array(z.string().min(1).max(400)).max(8),
});
export type WorkerNotes = z.infer<typeof workerNotes>;

export const demandReport = z.object({
  headline: z.string().min(1).max(300),
  summary: z.string().min(1).max(6000),
  claims: z
    .array(z.object({ statement: z.string().min(1).max(800), source_ids: z.array(z.string().max(40)).max(8) }))
    .max(12),
  plan: z.object({
    mvp: z.string().min(1).max(2000),
    milestones: z.array(z.string().max(300)).max(8),
    monetization: z.array(z.string().max(300)).max(8),
    risks: z.array(z.string().max(300)).max(8),
  }),
  gaps: z.array(z.string().max(400)).max(10),
});
export type DemandReport = z.infer<typeof demandReport>;

export type ResearchPhase = 'plan' | 'research' | 'synthesize';
export const RESEARCH_PHASES: ResearchPhase[] = ['plan', 'research', 'synthesize'];

export interface PhaseState {
  status: 'pending' | 'running' | 'completed' | 'failed';
  attempts?: number;
  output?: unknown;
  error?: string;
}
export interface ReportPhases {
  plan?: PhaseState;
  research?: PhaseState;
  synthesize?: PhaseState;
}

export interface DemandReportRow {
  id: string;
  run_id: string;
  item_id: string;
  owner_id: string;
  mode: 'demo' | 'live';
  status: 'ready' | 'running' | 'failed' | 'completed';
  phases_json: string;
  model_calls: number;
  search_calls: number;
  error: string;
  lease_token: string | null;
  lease_until: number;
  created_at: string;
}

export interface DemandEvidence {
  id: string;
  report_id: string;
  angle: string;
  title: string;
  url: string;
  excerpt: string;
  kind: 'demo' | 'reach';
  created_at: string;
}

export interface DemandReportDetail {
  report: DemandReportRow;
  phases: ReportPhases;
  evidence: DemandEvidence[];
}

export interface DemandDetail {
  run: DemandRun;
  items: DemandItemRow[];
  reports: Array<Pick<DemandReportRow, 'id' | 'item_id' | 'mode' | 'status' | 'created_at'>>;
}

export interface DemandList {
  runs: Array<Pick<DemandRun, 'id' | 'topic' | 'mode' | 'status' | 'created_at'>>;
  channels: Array<{ id: DemandChannel; label: string }>;
  reach_ready: boolean;
  live_ready: boolean;
  max_model_calls: number;
  max_search_calls: number;
  daily_limit: number;
}

export const researchInitInput = z.object({
  item_id: z.string().min(1).max(64),
  mode: z.enum(['demo', 'live']).optional(),
});
export type ResearchInitInput = z.infer<typeof researchInitInput>;

export const researchAdvanceInput = z.object({ report_id: z.string().min(1).max(64) });
export type ResearchAdvanceInput = z.infer<typeof researchAdvanceInput>;
