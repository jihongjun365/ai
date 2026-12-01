// ============================================================
// 13 维度评分系统
// - 9 个核心维度（借鉴 Evaly）
// - 4 个跨境专属维度（我们的差异化）
// ============================================================

import type { DimensionScore } from "@/types";

export const CORE_DIMENSIONS = [
  {
    key: "margin",
    label: "Profit Margin",
    labelZh: "利润率",
    weight: 0.12,
    category: "core" as const,
  },
  {
    key: "shipping",
    label: "Shipping Risk",
    labelZh: "物流风险",
    weight: 0.08,
    category: "core" as const,
  },
  {
    key: "platform_fit",
    label: "Platform Fit",
    labelZh: "平台适配度",
    weight: 0.1,
    category: "core" as const,
  },
  {
    key: "competition",
    label: "Competition Level",
    labelZh: "竞争强度",
    weight: 0.1,
    category: "core" as const,
  },
  {
    key: "trend",
    label: "Trend Velocity",
    labelZh: "趋势速度",
    weight: 0.1,
    category: "core" as const,
  },
  {
    key: "content_difficulty",
    label: "Content Difficulty",
    labelZh: "内容难度",
    weight: 0.08,
    category: "core" as const,
  },
  {
    key: "capital_efficiency",
    label: "Capital Efficiency",
    labelZh: "资金效率",
    weight: 0.08,
    category: "core" as const,
  },
  {
    key: "scalability",
    label: "Scalability",
    labelZh: "可扩展性",
    weight: 0.07,
    category: "core" as const,
  },
  {
    key: "risk",
    label: "Risk Level",
    labelZh: "风险等级",
    weight: 0.07,
    category: "core" as const,
  },
];

// 跨境卖家专属维度 - 我们的差异化
export const CROSSBORDER_DIMENSIONS = [
  {
    key: "tariff_impact",
    label: "Tariff Impact",
    labelZh: "关税影响",
    weight: 0.08,
    category: "crossborder" as const,
  },
  {
    key: "logistics_cost",
    label: "Logistics Cost",
    labelZh: "物流成本",
    weight: 0.07,
    category: "crossborder" as const,
  },
  {
    key: "compliance",
    label: "Compliance Risk",
    labelZh: "合规风险",
    weight: 0.06,
    category: "crossborder" as const,
  },
  {
    key: "supply_chain",
    label: "Supply Chain",
    labelZh: "供应链可行性",
    weight: 0.07,
    category: "crossborder" as const,
  },
];

export const ALL_DIMENSIONS = [...CORE_DIMENSIONS, ...CROSSBORDER_DIMENSIONS];

// 权重总和应该为 1.0
export const TOTAL_WEIGHT = ALL_DIMENSIONS.reduce(
  (sum, d) => sum + d.weight,
  0
);

export function getDimensionMeta(key: string) {
  return ALL_DIMENSIONS.find((d) => d.key === key);
}

export function calculateCompositeScore(
  dimensions: DimensionScore[]
): number {
  let totalWeight = 0;
  let weightedScore = 0;

  for (const dim of dimensions) {
    weightedScore += dim.score * dim.weight;
    totalWeight += dim.weight;
  }

  if (totalWeight === 0) return 0;
  return Math.round(weightedScore / totalWeight);
}
