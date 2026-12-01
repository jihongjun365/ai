// ============================================================
// VerifyKit Orchestrator - 完整验证流程
// 把 评分 / 视频 / Listing / ROI 串成一条流水线
// ============================================================

import { generateId } from "@/lib/utils";
import { runScoring, extractReportInsights } from "@/lib/scoring/engine";
import {
  generateVideo,
  generateVideoPrompt,
  generateMultipleVideos,
} from "@/lib/engines/generator";
import {
  selectBestEngine,
  estimateVideoCost,
} from "@/lib/engines/registry";
import { generateMultipleListings } from "@/lib/ai/listing-generator";
import { simulateROI } from "@/lib/ai/roi-simulator";
import type {
  ValidationReport,
  BusinessModel,
  Platform,
  CapitalLevel,
  RiskTolerance,
  VideoGenerationRequest,
  VideoStyle,
} from "@/types";

export interface ValidationRequest {
  productName: string;
  businessModel: BusinessModel;
  platform: Platform;
  capitalLevel: CapitalLevel;
  riskTolerance: RiskTolerance;
  targetPrice: number;
  costPrice: number;
  productUrl?: string;
  productImageUrl?: string;
  niche?: string;
  videoStyles?: VideoStyle[];
  listingLanguages?: string[];
  userId?: string;
}

export interface ValidationResult {
  report: ValidationReport;
  creditsUsed: number;
  totalCost: number;
}

// 计算验证所需的 credit
export function calculateCredits(request: ValidationRequest): number {
  let credits = 0;

  // 基础验证（评分 + 报告）: 10 credits
  credits += 10;

  // 视频生成: 每个视频按引擎成本计算
  const styles = request.videoStyles || ["ugc", "demo", "problem_solution"];
  for (const style of styles) {
    const engine = selectBestEngine({
      budget: request.capitalLevel === "starter" ? "budget" : "mid",
      style,
      duration: 10,
    });
    const cost = estimateVideoCost(engine.id, 10);
    // 1 credit ≈ $0.10 (简化换算)
    credits += Math.ceil(cost * 10);
  }

  // Listing 生成: 每个版本 2 credits
  const languages = request.listingLanguages || ["en"];
  credits += languages.length * 3 * 2; // 3 个版本 × 每个 2 credits

  // ROI 模拟: 5 credits
  credits += 5;

  return credits;
}

// 主验证函数
export async function runValidation(
  request: ValidationRequest
): Promise<ValidationResult> {
  const startTime = Date.now();
  const reportId = generateId("rpt");

  // Step 1: 评分（13 维度）
  console.log("[VerifyKit] Step 1: Running 13-dimension scoring...");
  const scoring = runScoring({
    productName: request.productName,
    businessModel: request.businessModel,
    platform: request.platform,
    targetPrice: request.targetPrice,
    costPrice: request.costPrice,
    niche: request.niche,
    productUrl: request.productUrl,
  });

  // 如果 verdict 是 KILL，提前返回
  if (scoring.verdict.type === "KILL") {
    console.log("[VerifyKit] Verdict: KILL - short-circuiting");
    const report: ValidationReport = {
      id: reportId,
      createdAt: new Date(),
      userId: request.userId || "anonymous",
      input: {
        productName: request.productName,
        businessModel: request.businessModel,
        platform: request.platform,
        capitalLevel: request.capitalLevel,
        riskTolerance: request.riskTolerance,
        targetPrice: request.targetPrice,
        costPrice: request.costPrice,
        productUrl: request.productUrl,
        productImageUrl: request.productImageUrl,
        niche: request.niche,
      },
      scoring,
      videos: [],
      listings: [],
      roi: simulateROI(
        scoring,
        request.platform,
        request.targetPrice,
        request.costPrice
      ),
      recommendation:
        "该产品不建议继续推进。建议寻找其他候选品，或调整价格策略。",
      nextSteps: [
        "寻找替代产品",
        "分析失败原因",
        "调整选品策略",
      ],
      creditsUsed: 10,
      processingTimeMs: Date.now() - startTime,
    };

    return { report, creditsUsed: 10, totalCost: 1.0 };
  }

  // Step 2: 生成视频广告
  console.log("[VerifyKit] Step 2: Generating video ads...");
  const insights = extractReportInsights({
    id: reportId,
    createdAt: new Date(),
    userId: request.userId || "anonymous",
    input: {
      productName: request.productName,
      businessModel: request.businessModel,
      platform: request.platform,
      capitalLevel: request.capitalLevel,
      riskTolerance: request.riskTolerance,
      targetPrice: request.targetPrice,
      costPrice: request.costPrice,
      productUrl: request.productUrl,
      productImageUrl: request.productImageUrl,
      niche: request.niche,
    },
    scoring,
    videos: [],
    listings: [],
    roi: simulateROI(
      scoring,
      request.platform,
      request.targetPrice,
      request.costPrice
    ),
    recommendation: "",
    nextSteps: [],
    creditsUsed: 0,
    processingTimeMs: 0,
  });

  const videoStyles: VideoStyle[] = request.videoStyles || [
    "ugc",
    "demo",
    "problem_solution",
  ];
  const budget =
    request.capitalLevel === "starter"
      ? "budget"
      : request.capitalLevel === "scaling" || request.capitalLevel === "enterprise"
      ? "premium"
      : "mid";

  const videoRequests: VideoGenerationRequest[] = videoStyles.map((style) => {
    const engine = selectBestEngine({ budget, style, duration: 10 });
    const prompt = generateVideoPrompt(
      request.productName,
      style,
      insights.recommendedAngles
    );

    return {
      engine: engine.id,
      style,
      duration: 10,
      productName: request.productName,
      productImageUrl: request.productImageUrl,
      prompt,
      aspectRatio: request.platform === "tiktok" ? "9:16" : "16:9",
    };
  });

  const videos = await generateMultipleVideos(videoRequests);

  // Step 3: 生成 Listing
  console.log("[VerifyKit] Step 3: Generating listings...");
  const listingLanguages = (request.listingLanguages || ["en"]) as any[];
  const listings = generateMultipleListings({
    productName: request.productName,
    platform: request.platform,
    languages: listingLanguages,
    angles: insights.recommendedAngles,
    niche: request.niche,
  });

  // Step 4: ROI 模拟
  console.log("[VerifyKit] Step 4: Simulating ROI...");
  const roi = simulateROI(
    scoring,
    request.platform,
    request.targetPrice,
    request.costPrice
  );

  // Step 5: 生成建议
  const recommendation = generateRecommendation(scoring, roi);
  const nextSteps = generateNextSteps(scoring, request);

  // 组装最终报告
  const report: ValidationReport = {
    id: reportId,
    createdAt: new Date(),
    userId: request.userId || "anonymous",
    input: {
      productName: request.productName,
      businessModel: request.businessModel,
      platform: request.platform,
      capitalLevel: request.capitalLevel,
      riskTolerance: request.riskTolerance,
      targetPrice: request.targetPrice,
      costPrice: request.costPrice,
      productUrl: request.productUrl,
      productImageUrl: request.productImageUrl,
      niche: request.niche,
    },
    scoring,
    videos,
    listings,
    roi,
    recommendation,
    nextSteps,
    creditsUsed: calculateCredits(request),
    processingTimeMs: Date.now() - startTime,
  };

  return {
    report,
    creditsUsed: calculateCredits(request),
    totalCost: videos.reduce((sum, v) => sum + v.cost, 0) + 0.5,
  };
}

function generateRecommendation(
  scoring: any,
  roi: any
): string {
  const verdict = scoring.verdict.type;
  const score = scoring.composite;

  if (verdict === "GREENLIGHT") {
    return `🚀 强烈建议推进！综合评分 ${score}/100。预估 ROAS ${roi.estimatedROAS.toFixed(1)}x，建议首月广告预算 $${roi.suggestedAdBudget.toFixed(0)}。立即启动小批量测试。`;
  }

  if (verdict === "GO") {
    return `✅ 可以推进。综合评分 ${score}/100。针对薄弱环节优化后上架。建议先用 3-5 条视频测试市场反应。`;
  }

  if (verdict === "FIX") {
    return `⚠️ 建议修改后再推进。综合评分 ${score}/100。重点关注薄弱维度，可能需要调整价格或寻找差异化切入点。`;
  }

  return `❌ 建议放弃。综合评分 ${score}/100。多个维度存在高风险，不值得投入测试成本。`;
}

function generateNextSteps(
  scoring: any,
  request: ValidationRequest
): string[] {
  const steps: string[] = [];
  const verdict = scoring.verdict.type;

  if (verdict === "GREENLIGHT" || verdict === "GO") {
    steps.push("1. 使用生成的视频在目标平台投放小预算广告测试");
    steps.push("2. 上架 Listing 并监控首周点击率和转化率");
    steps.push("3. 联系 1688 供应商询价，确认供应链");
    steps.push("4. 计算完整成本（含物流/关税/平台费），确认利润率");
    steps.push("5. 小批量采购（50-100 件）测试市场反应");
  } else if (verdict === "FIX") {
    steps.push("1. 分析最薄弱的维度，制定改进方案");
    steps.push("2. 调整定价策略或寻找差异化卖点");
    steps.push("3. 重新运行验证，观察评分变化");
    steps.push("4. 如果改进后评分提升至 65+，再考虑推进");
  } else {
    steps.push("1. 总结失败原因，避免同类错误");
    steps.push("2. 重新评估选品标准");
    steps.push("3. 使用本工具验证下一个候选品");
  }

  return steps;
}
