// ============================================================
// ROI 模拟引擎 - 基于评分 + 历史数据
// ============================================================

import type { ROISimulation, ScoringResult, Platform } from "@/types";

// 平台基准数据（mock，真实场景用历史数据库）
const PLATFORM_BENCHMARKS: Record<
  Platform,
  { avgCTR: number; avgConversion: number; avgROAS: number }
> = {
  amazon: { avgCTR: 0.025, avgConversion: 0.12, avgROAS: 3.5 },
  tiktok: { avgCTR: 0.035, avgConversion: 0.08, avgROAS: 2.8 },
  shopify: { avgCTR: 0.02, avgConversion: 0.025, avgROAS: 2.2 },
  ebay: { avgCTR: 0.015, avgConversion: 0.1, avgROAS: 3.0 },
  walmart: { avgCTR: 0.02, avgConversion: 0.08, avgROAS: 2.5 },
  etsy: { avgCTR: 0.018, avgConversion: 0.04, avgROAS: 2.0 },
  temu: { avgCTR: 0.04, avgConversion: 0.15, avgROAS: 4.0 },
  shopee: { avgCTR: 0.028, avgConversion: 0.1, avgROAS: 3.0 },
  "1688": { avgCTR: 0.015, avgConversion: 0.08, avgROAS: 2.5 },
};

// 评分对 ROI 的影响系数
function scoreMultiplier(compositeScore: number): number {
  if (compositeScore >= 80) return 1.3;
  if (compositeScore >= 65) return 1.1;
  if (compositeScore >= 50) return 0.9;
  return 0.7;
}

export function simulateROI(
  scoring: ScoringResult,
  platform: Platform,
  targetPrice: number,
  costPrice: number
): ROISimulation {
  const benchmark = PLATFORM_BENCHMARKS[platform];
  const multiplier = scoreMultiplier(scoring.composite);

  const estimatedCTR = benchmark.avgCTR * multiplier;
  const estimatedConversion = benchmark.avgConversion * multiplier;
  const estimatedROAS = benchmark.avgROAS * multiplier;

  const margin = (targetPrice - costPrice) / targetPrice;
  const breakEvenCPA = targetPrice * margin;
  const suggestedAdBudget = breakEvenCPA * 20; // 建议预算为 CPA 的 20 倍

  // 置信度取决于数据完整度
  let confidence: "low" | "medium" | "high" = "medium";
  if (scoring.composite >= 75 && scoring.dimensions.length === 13) {
    confidence = "high";
  } else if (scoring.composite < 50) {
    confidence = "low";
  }

  const basis = `Based on ${platform} platform benchmarks, composite score ${scoring.composite}/100, and multiplier ${multiplier.toFixed(2)}`;

  return {
    estimatedCTR,
    estimatedConversion,
    estimatedROAS,
    breakEvenCPA,
    suggestedAdBudget,
    confidence,
    basis,
  };
}
