import { NextRequest, NextResponse } from "next/server";
import { runValidation, calculateCredits } from "@/lib/orchestrator";
import type { BusinessModel, Platform, CapitalLevel, RiskTolerance, VideoStyle } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 参数验证
    if (!body.productName || !body.targetPrice || !body.costPrice) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: productName, targetPrice, costPrice" },
        { status: 400 }
      );
    }

    // 运行完整验证
    const result = await runValidation({
      productName: body.productName,
      businessModel: (body.businessModel as BusinessModel) || "amazon_fba",
      platform: (body.platform as Platform) || "amazon",
      capitalLevel: (body.capitalLevel as CapitalLevel) || "growth",
      riskTolerance: (body.riskTolerance as RiskTolerance) || "medium",
      targetPrice: Number(body.targetPrice),
      costPrice: Number(body.costPrice),
      productUrl: body.productUrl,
      productImageUrl: body.productImageUrl,
      niche: body.niche,
      videoStyles: body.videoStyles as VideoStyle[] | undefined,
      listingLanguages: body.listingLanguages as string[] | undefined,
      userId: body.userId,
    });

    return NextResponse.json({
      success: true,
      data: result.report,
      meta: {
        creditsUsed: result.creditsUsed,
        totalCost: result.totalCost,
      },
    });
  } catch (error: any) {
    console.error("[VerifyKit API] Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  // 简单的 credits 计算接口
  const { searchParams } = new URL(request.url);
  const styles = (searchParams.get("styles") || "ugc,demo,problem_solution").split(",");
  const languages = (searchParams.get("languages") || "en").split(",");

  const estimated = 10 + styles.length * 2 + languages.length * 6 + 5;

  return NextResponse.json({
    success: true,
    data: {
      estimatedCredits: estimated,
      breakdown: {
        baseVerification: 10,
        videos: styles.length * 2,
        listings: languages.length * 6,
        roiSimulation: 5,
      },
    },
  });
}
