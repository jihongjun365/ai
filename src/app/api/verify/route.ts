import { NextRequest, NextResponse } from 'next/server';
import { calculateProductScore } from '@/lib/scoring/algorithm';
import { analyzeTargetAudience, recommendMarketingChannels } from '@/lib/analysis/audience';
import { scrapeProductData } from '@/lib/scraper/api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      productName,
      sellingPrice,
      costPrice,
      platform = 'amazon',
      category = 'general',
      shippingCost = 5,
      platformFeeRate = 0.15,
    } = body;

    // 验证必填字段
    if (!productName || !sellingPrice || !costPrice) {
      return NextResponse.json(
        { error: 'Missing required fields: productName, sellingPrice, costPrice' },
        { status: 400 }
      );
    }

    // 1. 抓取产品数据（模拟）
    const scrapedData = await scrapeProductData(productName, platform);
    
    // 2. 整合数据
    const productMetrics = {
      selling_price: parseFloat(sellingPrice),
      cost_price: parseFloat(costPrice),
      shipping_cost: parseFloat(shippingCost),
      platform_fee_rate: parseFloat(platformFeeRate),
      category: category || scrapedData.category,
      monthly_sales: scrapedData.monthly_sales,
      review_count: scrapedData.review_count,
      avg_rating: scrapedData.avg_rating,
      bsr_rank: scrapedData.bsr_rank,
      competitor_count: scrapedData.competitor_count,
      weight_kg: scrapedData.weight_kg,
      fragile: scrapedData.fragile,
      visual_appeal: scrapedData.visual_appeal,
    };

    // 3. 计算产品评分
    const scoringResult = calculateProductScore(productMetrics);

    // 4. 分析目标用户
    const audienceProfile = analyzeTargetAudience({
      category: productMetrics.category,
      price: productMetrics.selling_price,
      product_name: productName,
      visual_appeal: productMetrics.visual_appeal,
    });

    // 5. 推荐推广渠道
    const marketingRecommendation = recommendMarketingChannels(
      {
        category: productMetrics.category,
        price: productMetrics.selling_price,
        visual_appeal: productMetrics.visual_appeal,
      },
      audienceProfile
    );

    // 6. 计算盈亏平衡 CPA
    const netProfit = productMetrics.selling_price - productMetrics.cost_price - 
                     productMetrics.shipping_cost - 
                     (productMetrics.selling_price * productMetrics.platform_fee_rate);
    const breakEvenCPA = netProfit;

    // 7. 生成完整报告
    const report = {
      // 基础信息
      product_name: productName,
      platform,
      category: productMetrics.category,
      
      // 评分结果
      score: scoringResult.overall_score,
      verdict: scoringResult.verdict,
      dimensions: scoringResult.dimensions,
      
      // 关键指标
      metrics: {
        estimated_monthly_sales: scoringResult.metrics.estimated_monthly_sales,
        net_margin: scoringResult.metrics.net_margin,
        net_profit: netProfit,
        break_even_cpa: breakEvenCPA,
        competition_level: scoringResult.metrics.competition_level,
        risk_level: scoringResult.metrics.risk_level,
      },
      
      // 市场数据
      market_data: {
        monthly_sales: scrapedData.monthly_sales,
        bsr_rank: scrapedData.bsr_rank,
        review_count: scrapedData.review_count,
        avg_rating: scrapedData.avg_rating,
        competitor_count: scrapedData.competitor_count,
        top_competitors: scrapedData.top_competitors.slice(0, 5),
        price_history: scrapedData.price_history,
        sales_trend: scrapedData.sales_trend,
      },
      
      // 目标用户
      target_audience: audienceProfile,
      
      // 营销建议
      marketing: {
        primary_channels: marketingRecommendation.primary_channels,
        content_strategy: marketingRecommendation.content_strategy,
        budget_allocation: marketingRecommendation.budget_allocation,
        kpi_targets: marketingRecommendation.kpi_targets,
      },
      
      // 建议和风险
      recommendations: scoringResult.recommendations,
      risks: scoringResult.risks,
      
      // 评论摘要
      review_highlights: scrapedData.review_highlights,
      
      // 时间戳
      generated_at: new Date().toISOString(),
    };

    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify product' },
      { status: 500 }
    );
  }
}
