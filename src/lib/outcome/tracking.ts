/**
 * 结果追踪系统（Outcome Tracking）
 * 
 * 核心价值：
 * - 追踪验证后实际发生了什么
 * - 哪个产品验证为 GREENLIGHT，后来赚了多少？
 * - 哪个产品验证为 KILL，如果卖了会亏多少？
 * - 这是竞品没有的数据，是我们的护城河
 * 
 * 数据飞轮：
 * 更多验证 → 更多结果数据 → 预测更准 → 更多卖家加入 → 循环
 */

export interface OutcomeTracking {
  id: string;
  reportId: string; // 关联的验证报告
  userId: string;
  
  // 产品信息
  productName: string;
  validationScore: number;
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  
  // 追踪状态
  status: 'tracking' | 'completed' | 'abandoned';
  
  // 关键时间点
  validationDate: Date;
  launchDate?: Date; // 实际上架日期
  trackingEndDate?: Date; // 追踪结束日期
  
  // 销售数据（用户手动填写或 API 自动同步）
  salesData?: {
    // 30天数据
    days30?: {
      unitsSold: number;
      revenue: number;
      adSpend: number;
      profit: number;
      roi: number; // 0-100
    };
    
    // 60天数据
    days60?: {
      unitsSold: number;
      revenue: number;
      adSpend: number;
      profit: number;
      roi: number;
    };
    
    // 90天数据
    days90?: {
      unitsSold: number;
      revenue: number;
      adSpend: number;
      profit: number;
      roi: number;
    };
  };
  
  // 预测 vs 实际
  prediction?: {
    predictedMargin: number;
    actualMargin?: number;
    predictedCTR: number;
    actualCTR?: number;
    predictedConversion: number;
    actualConversion?: number;
    predictedROAS: number;
    actualROAS?: number;
  };
  
  // 用户反馈
  feedback?: {
    accuracyRating: number; // 1-5，预测准确度评分
    wouldUseAgain: boolean;
    comments?: string;
  };
  
  createdAt: Date;
  updatedAt: Date;
}

const OUTCOME_KEY = 'vk_outcome_tracking';

export function getOutcomeTrackings(): OutcomeTracking[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(OUTCOME_KEY);
  return data ? JSON.parse(data) : [];
}

export function getOutcomeByReportId(reportId: string): OutcomeTracking | null {
  return getOutcomeTrackings().find(o => o.reportId === reportId) || null;
}

export function getOutcomesByUserId(userId: string): OutcomeTracking[] {
  return getOutcomeTrackings().filter(o => o.userId === userId);
}

export function saveOutcomeTracking(outcome: OutcomeTracking): void {
  if (typeof window === 'undefined') return;
  const outcomes = getOutcomeTrackings();
  const index = outcomes.findIndex(o => o.id === outcome.id);
  if (index >= 0) {
    outcomes[index] = outcome;
  } else {
    outcomes.push(outcome);
  }
  localStorage.setItem(OUTCOME_KEY, JSON.stringify(outcomes));
}

export function createOutcomeTracking(
  reportId: string,
  userId: string,
  productName: string,
  validationScore: number,
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL'
): OutcomeTracking {
  const outcome: OutcomeTracking = {
    id: `outcome_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    reportId,
    userId,
    productName,
    validationScore,
    verdict,
    status: 'tracking',
    validationDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  saveOutcomeTracking(outcome);
  return outcome;
}

export function updateOutcomeSales(
  outcomeId: string,
  period: '30' | '60' | '90',
  data: {
    unitsSold: number;
    revenue: number;
    adSpend: number;
  }
): void {
  const outcomes = getOutcomeTrackings();
  const outcome = outcomes.find(o => o.id === outcomeId);
  
  if (!outcome) return;
  
  const profit = data.revenue - data.adSpend;
  const roi = data.adSpend > 0 ? (profit / data.adSpend) * 100 : 0;
  
  if (!outcome.salesData) {
    outcome.salesData = {};
  }
  
  outcome.salesData[`days${period}`] = {
    ...data,
    profit,
    roi,
  };
  
  outcome.updatedAt = new Date();
  
  // 如果填写了 90 天数据，标记为完成
  if (period === '90') {
    outcome.status = 'completed';
    outcome.trackingEndDate = new Date();
  }
  
  saveOutcomeTracking(outcome);
}

/**
 * 计算预测准确度
 */
export function calculatePredictionAccuracy(outcome: OutcomeTracking): {
  overallAccuracy: number;
  marginAccuracy: number;
  roiAccuracy: number;
} {
  if (!outcome.prediction || !outcome.salesData) {
    return { overallAccuracy: 0, marginAccuracy: 0, roiAccuracy: 0 };
  }
  
  const { prediction, salesData } = outcome;
  const latestPeriod = salesData.days90 || salesData.days60 || salesData.days30;
  
  if (!latestPeriod) {
    return { overallAccuracy: 0, marginAccuracy: 0, roiAccuracy: 0 };
  }
  
  // 利润率准确度
  const marginAccuracy = prediction.actualMargin
    ? 100 - Math.abs(prediction.predictedMargin - prediction.actualMargin)
    : 0;
  
  // ROI 准确度
  const roiAccuracy = prediction.actualROAS
    ? 100 - Math.abs(prediction.predictedROAS - prediction.actualROAS) * 10
    : 0;
  
  const overallAccuracy = (marginAccuracy + roiAccuracy) / 2;
  
  return {
    overallAccuracy: Math.max(0, overallAccuracy),
    marginAccuracy: Math.max(0, marginAccuracy),
    roiAccuracy: Math.max(0, roiAccuracy),
  };
}

/**
 * 获取平台整体预测准确度（用于展示信任度）
 */
export function getPlatformPredictionAccuracy(): {
  totalTrackings: number;
  completedTrackings: number;
  averageAccuracy: number;
  accuracyDistribution: {
    excellent: number; // 90%+
    good: number; // 70-90%
    fair: number; // 50-70%
    poor: number; // <50%
  };
} {
  const outcomes = getOutcomeTrackings().filter(o => o.status === 'completed');
  
  const accuracies = outcomes.map(calculatePredictionAccuracy).map(a => a.overallAccuracy);
  
  const averageAccuracy = accuracies.length > 0
    ? accuracies.reduce((sum, a) => sum + a, 0) / accuracies.length
    : 0;
  
  return {
    totalTrackings: getOutcomeTrackings().length,
    completedTrackings: outcomes.length,
    averageAccuracy,
    accuracyDistribution: {
      excellent: accuracies.filter(a => a >= 90).length,
      good: accuracies.filter(a => a >= 70 && a < 90).length,
      fair: accuracies.filter(a => a >= 50 && a < 70).length,
      poor: accuracies.filter(a => a < 50).length,
    },
  };
}

/**
 * 生成结果报告（用于展示案例）
 */
export function generateOutcomeReport(outcome: OutcomeTracking): {
  title: string;
  summary: string;
  verdict: string;
  actualResult: string;
  roi: string;
  keyInsight: string;
} {
  const latestPeriod = outcome.salesData?.days90 || outcome.salesData?.days60 || outcome.salesData?.days30;
  
  if (!latestPeriod) {
    return {
      title: outcome.productName,
      summary: '数据收集中...',
      verdict: outcome.verdict,
      actualResult: '待更新',
      roi: '待更新',
      keyInsight: '请更新销售数据',
    };
  }
  
  const profitStatus = latestPeriod.profit > 0 ? '盈利' : '亏损';
  const roiStatus = latestPeriod.roi > 100 ? '高回报' : latestPeriod.roi > 0 ? '正回报' : '负回报';
  
  return {
    title: outcome.productName,
    summary: `验证评分 ${outcome.validationScore}，判定 ${outcome.verdict}`,
    verdict: `${outcome.verdict} (${profitStatus})`,
    actualResult: `${latestPeriod.unitsSold} 件，$${latestPeriod.revenue.toFixed(2)} 收入，$${latestPeriod.profit.toFixed(2)} ${profitStatus}`,
    roi: `${latestPeriod.roi.toFixed(1)}% (${roiStatus})`,
    keyInsight: latestPeriod.profit > 0
      ? '验证准确，产品成功'
      : '验证预警正确，避免了更大损失',
  };
}
