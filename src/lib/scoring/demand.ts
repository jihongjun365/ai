// ============================================================
// 需求评分引擎 — 确定性规则，对采集到的需求条目打分。
// 评分是基于文本信号与渠道先验的启发式结果，不是市场真相；
// 每个维度的依据都写在 notes 里，可人工复核与调权。
// ============================================================

import type { DemandChannel, DemandScoreDimension, DemandScoreResult, DemandItemData } from '../demands/types';

export const DEMAND_DIMENSIONS = [
  { key: 'intensity', labelZh: '需求强度', weight: 0.22 },
  { key: 'pay_signal', labelZh: '付费信号', weight: 0.18 },
  { key: 'monetization', labelZh: '变现清晰度', weight: 0.14 },
  { key: 'competition_fit', labelZh: '竞争友好度', weight: 0.12 },
  { key: 'freshness', labelZh: '时效性', weight: 0.12 },
  { key: 'channel_fit', labelZh: '渠道契合', weight: 0.12 },
  { key: 'evidence', labelZh: '证据丰富度', weight: 0.10 },
] as const;

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

function countHits(text: string, patterns: RegExp[]): number {
  return patterns.reduce((n, p) => n + (p.test(text) ? 1 : 0), 0);
}

const INTENSITY_PATTERNS = [
  /求购|求推荐|求助|急求|谁有|哪里买|外包|接单|需求|想要|需要/i,
  /looking for|need|request|anyone know|seeking|help wanted|feature request/i,
  /有没有|求一个|如何(实现|搞定)/,
];
const PAY_PATTERNS = [
  /付费|愿意付|预算|多少钱|报价|价格|订阅|会员|收费/i,
  /pay|budget|pricing|price|willing to pay|per month|\/mo|\$|¥|€/,
  /年费|月费|买断|按次/,
];
const MONETIZATION_PATTERNS = [
  /订阅|买断|会员|按次|按量|套餐|API 计费/i,
  /saas|subscription|one[- ]?time|license|premium|usage[- ]based/i,
  /定价|收费模式|怎么(收费|变现)/i,
];
// 出现“已有大量方案”类表述 → 竞争友好度下降。
const CROWDED_PATTERNS = [
  /开源|竞品|已有|替代品|饱和|红海|太多(人|项目)/i,
  /alternative|open[- ]?source|crowded|too many|already (exist|have)/i,
  /清单|清单|awesome|收录/,
];

const CHANNEL_PRIOR: Record<DemandChannel, number> = {
  v2ex: 80,
  web: 75,
  github: 75,
  bilibili: 65,
  youtube: 65,
};

function freshnessScore(publishedAt: string): { score: number; notes: string } {
  const t = Date.parse(publishedAt);
  if (!publishedAt || Number.isNaN(t)) return { score: 40, notes: '无发布时间，按中低时效计分' };
  const days = (Date.now() - t) / 86400000;
  if (days < 0) return { score: 70, notes: '发布时间在未来，需人工核对' };
  if (days <= 7) return { score: 90, notes: `发布于 ${Math.round(days)} 天内，信号新鲜` };
  if (days <= 30) return { score: 75, notes: `发布于 ${Math.round(days)} 天内` };
  if (days <= 90) return { score: 60, notes: `发布于 ${Math.round(days)} 天前，可能过时` };
  if (days <= 180) return { score: 45, notes: `发布于约 ${Math.round(days)} 天前` };
  return { score: 30, notes: `发布超过 180 天（${Math.round(days)} 天），时效差` };
}

export function verdictOf(total: number): DemandScoreResult['verdict'] {
  if (total >= 80) return 'GREENLIGHT';
  if (total >= 65) return 'GO';
  if (total >= 50) return 'FIX';
  return 'KILL';
}

const VERDICT_ZH: Record<DemandScoreResult['verdict'], string> = {
  GREENLIGHT: '强推',
  GO: '可行',
  FIX: '需改造',
  KILL: '放弃',
};

/** 对单个需求条目做加权评分（0–100）并给出 verdict。 */
export function scoreDemand(item: Pick<DemandItemData, 'channel' | 'title' | 'url' | 'excerpt' | 'published_at'>): DemandScoreResult {
  const text = `${item.title}\n${item.excerpt}`;

  const intensityHits = countHits(text, INTENSITY_PATTERNS);
  const intensity = clamp(45 + intensityHits * 18, 30, 96);

  const payHits = countHits(text, PAY_PATTERNS);
  const pay = clamp(35 + payHits * 22, 25, 95);

  const moneyHits = countHits(text, MONETIZATION_PATTERNS);
  const money = clamp(40 + moneyHits * 20, 30, 92);

  const crowdedHits = countHits(text, CROWDED_PATTERNS);
  const competitionFit = clamp(85 - crowdedHits * 18, 25, 90);

  const fresh = freshnessScore(item.published_at);
  const channelFit = CHANNEL_PRIOR[item.channel] ?? 60;

  const len = item.excerpt.length;
  const evidence = clamp(len >= 400 ? 88 : len >= 150 ? 72 : len >= 60 ? 58 : 42) + (item.url ? 4 : 0);
  const evidenceScore = clamp(evidence, 0, 95);

  const parts: Record<string, { score: number; notes: string }> = {
    intensity: { score: intensity, notes: intensityHits ? `命中 ${intensityHits} 类需求表述` : '未见明确需求表述' },
    pay_signal: { score: pay, notes: payHits ? `命中 ${payHits} 类付费信号` : '未见付费信号' },
    monetization: { score: money, notes: moneyHits ? `命中 ${moneyHits} 类变现表述` : '变现路径未明说' },
    competition_fit: {
      score: competitionFit,
      notes: crowdedHits ? `出现 ${crowdedHits} 处供给拥挤信号，竞争友好度下调` : '未见明显拥挤信号',
    },
    freshness: fresh,
    channel_fit: { score: channelFit, notes: `渠道先验：${item.channel}（启发式，可调权）` },
    evidence: { score: evidenceScore, notes: `摘要 ${len} 字${item.url ? '，含链接' : ''}` },
  };

  const dimensions: DemandScoreDimension[] = DEMAND_DIMENSIONS.map((d) => ({
    key: d.key,
    labelZh: d.labelZh,
    score: parts[d.key].score,
    weight: d.weight,
    notes: parts[d.key].notes,
  }));

  const total = clamp(dimensions.reduce((sum, d) => sum + d.score * d.weight, 0));
  const verdict = verdictOf(total);
  return {
    total,
    verdict,
    verdictZh: VERDICT_ZH[verdict],
    dimensions,
    rationale: `加权总分 ${total}/100（${dimensions.filter((d) => d.score >= 70).map((d) => d.labelZh).join('、') || '无高分维度'} 较强；满分口径见维度权重）。启发式评分，需人工复核。`,
  };
}
