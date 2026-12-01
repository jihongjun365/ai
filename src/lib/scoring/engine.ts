// ============================================================
// 评分引擎 - 综合 13 维度，输出 verdict
// ============================================================

import type {
  BusinessModel,
  DimensionScore,
  Platform,
  ScoringResult,
  ValidationReport,
  Verdict,
  VerdictType,
} from "@/types";
import {
  ALL_DIMENSIONS,
  calculateCompositeScore,
} from "./dimensions";
import { calculateMargin } from "@/lib/utils";

export interface ScoringInput {
  productName: string;
  businessModel: BusinessModel;
  platform: Platform;
  targetPrice: number;
  costPrice: number;
  niche?: string;
  productUrl?: string;
}

// 基于输入参数计算各维度分数（简化版 - 真实场景用 AI + 数据源）
function calculateDimensionScores(input: ScoringInput): DimensionScore[] {
  const margin = calculateMargin(input.targetPrice, input.costPrice);

  const scores: Record<string, { score: number; notes: string }> = {};

  // 1. Margin - 利润率
  scores.margin = {
    score: margin >= 50 ? 90 : margin >= 30 ? 75 : margin >= 15 ? 55 : 30,
    notes: `毛利 ${margin.toFixed(1)}%${
      margin >= 30 ? "，空间健康" : "，需要优化"
    }`,
  };

  // 2. Shipping Risk
  scores.shipping = {
    score: 70, // mock
    notes: "物流风险中等，建议走海运+空运组合",
  };

  // 3. Platform Fit
  const platformFit: Record<Platform, number> = {
    amazon: 85,
    tiktok: 78,
    shopify: 72,
    ebay: 65,
    walmart: 60,
    etsy: 68,
    temu: 55,
    shopee: 70,
    "1688": 50,
  };
  scores.platform_fit = {
    score: platformFit[input.platform],
    notes: `${input.platform} 平台对该品类适配度${
      platformFit[input.platform] >= 75 ? "高" : "中等"
    }`,
  };

  // 4. Competition
  scores.competition = {
    score: 65, // mock
    notes: "竞争中等，需要差异化切入",
  };

  // 5. Trend
  scores.trend = {
    score: 72, // mock
    notes: "品类处于增长期，90 天搜索量 +30%",
  };

  // 6. Content Difficulty
  scores.content_difficulty = {
    score: 68,
    notes: "内容制作难度中等，适合短视频展示",
  };

  // 7. Capital Efficiency
  const capitalScore =
    input.costPrice < 10 ? 85 : input.costPrice < 30 ? 70 : 55;
  scores.capital_efficiency = {
    score: capitalScore,
    notes: `单件成本 $${input.costPrice}，资金效率${
      capitalScore >= 70 ? "良好" : "一般"
    }`,
  };

  // 8. Scalability
  scores.scalability = {
    score: 70,
    notes: "可规模化，供应链稳定",
  };

  // 9. Risk
  scores.risk = {
    score: 65,
    notes: "综合风险中等，需注意季节性波动",
  };

  // --- 跨境专属维度 ---

  // 10. Tariff Impact (中国→目标市场)
  scores.tariff_impact = {
    score: 60,
    notes: "关税影响中等，目标市场税率约 10-15%",
  };

  // 11. Logistics Cost
  const logisticsScore =
    input.costPrice < 5 ? 80 : input.costPrice < 20 ? 70 : 55;
  scores.logistics_cost = {
    score: logisticsScore,
    notes: "跨境物流成本占比约 15-25%，需关注头程费用",
  };

  // 12. Compliance
  scores.compliance = {
    score: 75,
    notes: "合规风险低，无需特殊认证（FDA/CE/FCC）",
  };

  // 13. Supply Chain
  scores.supply_chain = {
    score: 80,
    notes: "1688 上同款货源充足，供应商 > 50 家",
  };

  // 组装成维度数组
  return ALL_DIMENSIONS.map((meta) => ({
    key: meta.key,
    label: meta.label,
    labelZh: meta.labelZh,
    score: scores[meta.key]?.score ?? 50,
    weight: meta.weight,
    notes: scores[meta.key]?.notes ?? "暂无数据",
    category: meta.category,
  }));
}

// Verdict 逻辑
function determineVerdict(
  composite: number,
  dimensions: DimensionScore[]
): Verdict {
  // 找出最低分的维度
  const weakest = [...dimensions].sort((a, b) => a.score - b.score)[0];

  let type: VerdictType;
  let summary: string;

  if (composite >= 80) {
    type = "GREENLIGHT";
    summary =
      "强烈建议推进！该产品各项指标优秀，建议立即启动小批量测试。";
  } else if (composite >= 65) {
    type = "GO";
    summary = "可以推进。整体指标良好，建议针对薄弱点优化后上架。";
  } else if (composite >= 50) {
    type = "FIX";
    summary = `建议修改后再推进。核心问题：${weakest.labelZh}（${weakest.score}/100）。`;
  } else {
    type = "KILL";
    summary = "建议放弃。多个维度风险过高，不值得投入测试成本。";
  }

  const reasons = dimensions
    .filter((d) => d.score >= 70)
    .slice(0, 3)
    .map((d) => `${d.labelZh}表现良好（${d.score}/100）`);

  const risks = dimensions
    .filter((d) => d.score < 60)
    .slice(0, 3)
    .map((d) => `${d.labelZh}存在风险（${d.score}/100）`);

  return {
    type,
    score: composite,
    summary,
    reasons,
    risks,
  };
}

// 主评分函数
export function runScoring(input: ScoringInput): ScoringResult {
  const dimensions = calculateDimensionScores(input);
  const composite = calculateCompositeScore(dimensions);
  const verdict = determineVerdict(composite, dimensions);

  return {
    dimensions,
    composite,
    verdict,
  };
}

// 从完整报告中提取关键信息（用于生成后续内容）
export function extractReportInsights(report: ValidationReport) {
  return {
    strengths: report.scoring.dimensions
      .filter((d) => d.score >= 70)
      .map((d) => d.labelZh),
    weaknesses: report.scoring.dimensions
      .filter((d) => d.score < 60)
      .map((d) => d.labelZh),
    recommendedAngles: generateAngles(report),
  };
}

function generateAngles(report: ValidationReport): string[] {
  const angles: string[] = [];

  // 基于评分生成推荐角度
  if (report.scoring.verdict.type === "KILL") {
    return ["该产品不建议推进"];
  }

  const margin = calculateMargin(
    report.input.targetPrice,
    report.input.costPrice
  );

  if (margin >= 40) {
    angles.push("高利润率卖点");
  }
  if ((report.scoring.dimensions.find((d) => d.key === "trend")?.score ?? 0) >= 75) {
    angles.push("趋势上升品类");
  }
  if (
    (report.scoring.dimensions.find((d) => d.key === "competition")?.score ?? 0) >= 70
  ) {
    angles.push("低竞争蓝海");
  }

  angles.push("解决用户痛点");
  angles.push("性价比优势");

  return angles.slice(0, 5);
}
