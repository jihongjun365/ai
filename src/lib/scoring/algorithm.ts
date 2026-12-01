/**
 * 产品评分算法
 * 基于 5 维度加权评分模型
 */

export interface ProductMetrics {
  // 基础数据
  selling_price: number;
  cost_price: number;
  shipping_cost?: number;
  platform_fee_rate?: number;
  
  // 市场数据
  monthly_sales?: number;
  review_count?: number;
  avg_rating?: number;
  bsr_rank?: number;
  competitor_count?: number;
  
  // 产品属性
  weight_kg?: number;
  fragile?: boolean;
  category?: string;
  visual_appeal?: boolean;
}

export interface DimensionScore {
  name: string;
  score: number;
  weight: number;
  details: string;
}

export interface ScoringResult {
  overall_score: number;
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  dimensions: DimensionScore[];
  metrics: {
    estimated_monthly_sales: number;
    net_margin: number;
    competition_level: 'low' | 'medium' | 'high';
    risk_level: 'low' | 'medium' | 'high';
  };
  recommendations: string[];
  risks: string[];
}

/**
 * 计算利润率评分（权重 30%）
 */
function calculateMarginScore(metrics: ProductMetrics): DimensionScore {
  const { selling_price, cost_price, shipping_cost = 5, platform_fee_rate = 0.15 } = metrics;
  
  // 净利润 = 售价 - 成本 - 运费 - 平台费
  const platform_fee = selling_price * platform_fee_rate;
  const net_profit = selling_price - cost_price - shipping_cost - platform_fee;
  const margin_rate = (net_profit / selling_price) * 100;
  
  let score = 0;
  let details = '';
  
  if (margin_rate >= 40) {
    score = 100;
    details = `利润率 ${margin_rate.toFixed(1)}%，非常优秀`;
  } else if (margin_rate >= 30) {
    score = 80;
    details = `利润率 ${margin_rate.toFixed(1)}%，良好`;
  } else if (margin_rate >= 20) {
    score = 60;
    details = `利润率 ${margin_rate.toFixed(1)}%，一般`;
  } else if (margin_rate >= 10) {
    score = 40;
    details = `利润率 ${margin_rate.toFixed(1)}%，较低`;
  } else {
    score = 20;
    details = `利润率 ${margin_rate.toFixed(1)}%，危险`;
  }
  
  return {
    name: 'profit_margin',
    score,
    weight: 0.30,
    details
  };
}

/**
 * 计算需求量评分（权重 25%）
 */
function calculateDemandScore(metrics: ProductMetrics): DimensionScore {
  const { monthly_sales = 0, review_count = 0, bsr_rank } = metrics;
  
  let score = 0;
  let details = '';
  
  // 基于月销量评分
  let sales_score = 0;
  if (monthly_sales >= 1000) {
    sales_score = 100;
  } else if (monthly_sales >= 500) {
    sales_score = 80;
  } else if (monthly_sales >= 200) {
    sales_score = 60;
  } else if (monthly_sales >= 50) {
    sales_score = 40;
  } else {
    sales_score = 20;
  }
  
  // 基于评论数评分（评论数 ≈ 销量的 5-10%）
  let review_score = 0;
  if (review_count >= 500) {
    review_score = 100;
  } else if (review_count >= 200) {
    review_score = 80;
  } else if (review_count >= 50) {
    review_score = 60;
  } else {
    review_score = 40;
  }
  
  score = (sales_score + review_score) / 2;
  
  // 如果有 BSR 排名，优先使用
  if (bsr_rank && bsr_rank < 100) {
    score = Math.max(score, 90);
    details = `BSR 排名 #${bsr_rank}，销量预估 ${Math.max(monthly_sales, 500)}+ 件/月`;
  } else if (bsr_rank && bsr_rank < 1000) {
    score = Math.max(score, 70);
    details = `BSR 排名 #${bsr_rank}，销量预估 ${Math.max(monthly_sales, 200)}+ 件/月`;
  } else {
    details = `月销量约 ${monthly_sales} 件，评论数 ${review_count} 条`;
  }
  
  return {
    name: 'demand',
    score,
    weight: 0.25,
    details
  };
}

/**
 * 计算竞争度评分（权重 20%）
 */
function calculateCompetitionScore(metrics: ProductMetrics): DimensionScore {
  const { competitor_count = 0, avg_rating = 4.0 } = metrics;
  
  let score = 0;
  let details = '';
  
  // 竞品数量（越少越好）
  let count_score = 0;
  if (competitor_count < 10) {
    count_score = 100;
  } else if (competitor_count < 50) {
    count_score = 80;
  } else if (competitor_count < 200) {
    count_score = 60;
  } else if (competitor_count < 500) {
    count_score = 40;
  } else {
    count_score = 20;
  }
  
  // 平均评分（越低越好，说明有机会改进）
  let rating_score = 0;
  if (avg_rating < 3.5) {
    rating_score = 100; // 大量改进空间
    details = '市场评分低，有大量改进机会';
  } else if (avg_rating < 4.0) {
    rating_score = 80;
    details = '市场评分一般，有改进空间';
  } else if (avg_rating < 4.5) {
    rating_score = 60;
    details = '市场评分良好，竞争中等';
  } else {
    rating_score = 20; // 市场成熟，难以突破
    details = '市场评分高，竞争激烈';
  }
  
  score = (count_score + rating_score) / 2;
  details = `${competitor_count} 个竞品，平均评分 ${avg_rating.toFixed(1)} 星。${details}`;
  
  return {
    name: 'competition',
    score,
    weight: 0.20,
    details
  };
}

/**
 * 计算物流难度评分（权重 15%）
 */
function calculateShippingScore(metrics: ProductMetrics): DimensionScore {
  const { weight_kg = 0.5, fragile = false } = metrics;
  
  let score = 100;
  let details = '';
  
  // 重量惩罚
  if (weight_kg > 5) {
    score -= 40;
    details = '产品较重，运费成本高';
  } else if (weight_kg > 2) {
    score -= 20;
    details = '产品中等重量，运费适中';
  } else {
    details = '产品轻便，运费低';
  }
  
  // 易碎品惩罚
  if (fragile) {
    score -= 30;
    details += '，易碎品需要特殊包装';
  }
  
  return {
    name: 'shipping',
    score: Math.max(score, 20),
    weight: 0.15,
    details
  };
}

/**
 * 计算退货风险评分（权重 10%）
 */
function calculateReturnRiskScore(metrics: ProductMetrics): DimensionScore {
  const { category = '', fragile = false } = metrics;
  
  let score = 80;
  let details = '';
  
  // 高风险类目
  const high_risk_categories = ['electronics', 'clothing', 'shoes'];
  const medium_risk_categories = ['beauty', 'health'];
  
  if (high_risk_categories.includes(category.toLowerCase())) {
    score = 40;
    details = `${category} 类目退货率较高（15-25%）`;
  } else if (medium_risk_categories.includes(category.toLowerCase())) {
    score = 60;
    details = `${category} 类目退货率中等（10-15%）`;
  } else {
    score = 80;
    details = `${category || '该'}类目退货率较低（5-10%）`;
  }
  
  // 易碎品增加风险
  if (fragile) {
    score -= 20;
    details += '，易碎品增加退货风险';
  }
  
  return {
    name: 'return_risk',
    score: Math.max(score, 20),
    weight: 0.10,
    details
  };
}

/**
 * 主评分函数
 */
export function calculateProductScore(metrics: ProductMetrics): ScoringResult {
  // 计算 5 个维度
  const dimensions = [
    calculateMarginScore(metrics),
    calculateDemandScore(metrics),
    calculateCompetitionScore(metrics),
    calculateShippingScore(metrics),
    calculateReturnRiskScore(metrics)
  ];
  
  // 加权总分
  const overall_score = dimensions.reduce((sum, dim) => {
    return sum + (dim.score * dim.weight);
  }, 0);
  
  // 判定 GO/FIX/KILL
  let verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  if (overall_score >= 80) {
    verdict = 'GREENLIGHT';
  } else if (overall_score >= 65) {
    verdict = 'GO';
  } else if (overall_score >= 50) {
    verdict = 'FIX';
  } else {
    verdict = 'KILL';
  }
  
  // 计算关键指标
  const { selling_price, cost_price, shipping_cost = 5, platform_fee_rate = 0.15 } = metrics;
  const platform_fee = selling_price * platform_fee_rate;
  const net_profit = selling_price - cost_price - shipping_cost - platform_fee;
  const net_margin = (net_profit / selling_price) * 100;
  
  // 估算月销量
  let estimated_monthly_sales = metrics.monthly_sales || 0;
  if (estimated_monthly_sales === 0 && metrics.bsr_rank) {
    // 基于 BSR 估算
    if (metrics.bsr_rank < 100) {
      estimated_monthly_sales = 800;
    } else if (metrics.bsr_rank < 500) {
      estimated_monthly_sales = 400;
    } else if (metrics.bsr_rank < 1000) {
      estimated_monthly_sales = 200;
    } else if (metrics.bsr_rank < 5000) {
      estimated_monthly_sales = 50;
    } else {
      estimated_monthly_sales = 20;
    }
  }
  
  // 竞争度级别
  let competition_level: 'low' | 'medium' | 'high';
  const competitor_count = metrics.competitor_count || 0;
  if (competitor_count < 50) {
    competition_level = 'low';
  } else if (competitor_count < 200) {
    competition_level = 'medium';
  } else {
    competition_level = 'high';
  }
  
  // 风险级别
  let risk_level: 'low' | 'medium' | 'high';
  const avg_rating = metrics.avg_rating || 4.0;
  if (avg_rating > 4.5 && competitor_count < 100) {
    risk_level = 'low';
  } else if (avg_rating > 4.0 && competitor_count < 300) {
    risk_level = 'medium';
  } else {
    risk_level = 'high';
  }
  
  // 生成建议
  const recommendations = generateRecommendations(metrics, verdict);
  const risks = generateRisks(metrics, verdict);
  
  return {
    overall_score: Math.round(overall_score),
    verdict,
    dimensions,
    metrics: {
      estimated_monthly_sales,
      net_margin,
      competition_level,
      risk_level
    },
    recommendations,
    risks
  };
}

/**
 * 生成建议
 */
function generateRecommendations(metrics: ProductMetrics, verdict: string): string[] {
  const recommendations: string[] = [];
  
  // 基于视觉吸引力推荐 TikTok
  if (metrics.visual_appeal) {
    recommendations.push('在 TikTok 上做视频推广，展示产品使用场景');
  }
  
  // 基于价格推荐渠道
  if (metrics.selling_price < 50) {
    recommendations.push('适合 TikTok 和 Instagram 网红带货');
  } else if (metrics.selling_price > 100) {
    recommendations.push('建议在 Google Ads 投放搜索广告');
  }
  
  // 基于类目推荐
  const category = metrics.category?.toLowerCase() || '';
  if (['fashion', 'beauty', 'lifestyle'].includes(category)) {
    recommendations.push('联系相关类目的网红合作推广');
  }
  
  // 基于利润率建议
  const { selling_price, cost_price, shipping_cost = 5, platform_fee_rate = 0.15 } = metrics;
  const platform_fee = selling_price * platform_fee_rate;
  const net_profit = selling_price - cost_price - shipping_cost - platform_fee;
  const margin = (net_profit / selling_price) * 100;
  
  if (margin < 20) {
    recommendations.push('利润率较低，建议优化供应链降低成本');
  }
  
  // 基于竞争度建议
  if (metrics.competitor_count && metrics.competitor_count > 200) {
    recommendations.push('竞品较多，建议差异化定位（改进功能、包装、服务）');
  }
  
  // 默认建议
  if (recommendations.length === 0) {
    recommendations.push('先在 Amazon 上架测试市场反应');
    recommendations.push('准备 3-5 条产品视频用于推广');
  }
  
  return recommendations.slice(0, 5);
}

/**
 * 生成风险提示
 */
function generateRisks(metrics: ProductMetrics, verdict: string): string[] {
  const risks: string[] = [];
  
  // 竞品数量
  if (metrics.competitor_count && metrics.competitor_count > 300) {
    risks.push(`竞品数量较多（${metrics.competitor_count}个），市场竞争激烈`);
  }
  
  // 利润率
  const { selling_price, cost_price, shipping_cost = 5, platform_fee_rate = 0.15 } = metrics;
  const platform_fee = selling_price * platform_fee_rate;
  const net_profit = selling_price - cost_price - shipping_cost - platform_fee;
  const margin = (net_profit / selling_price) * 100;
  
  if (margin < 15) {
    risks.push(`利润率仅 ${margin.toFixed(1)}%，抗风险能力较弱`);
  }
  
  // 退货风险
  const category = metrics.category?.toLowerCase() || '';
  if (['electronics', 'clothing', 'shoes'].includes(category)) {
    risks.push(`${category} 类目退货率较高（15-25%），需要预留售后成本`);
  }
  
  // 易碎品
  if (metrics.fragile) {
    risks.push('产品易碎，运输和包装成本较高');
  }
  
  // 销量低
  if (metrics.monthly_sales && metrics.monthly_sales < 50) {
    risks.push(`月销量较低（${metrics.monthly_sales}件），市场容量有限`);
  }
  
  return risks.slice(0, 5);
}
