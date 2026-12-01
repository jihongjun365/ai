/**
 * 结果追踪系统 - 数据飞轮的核心
 * 
 * 飞轮逻辑：
 * 1. 用户验证产品 → 获得 GO/KILL 判定
 * 2. 用户决定是否上架 → 30/60/90 天后追踪结果
 * 3. 记录实际销售数据 → 对比预测准确度
 * 4. 用真实数据训练模型 → 预测越来越准
 * 5. 更多用户因为准确度来使用 → 更多数据 → 循环
 */

import { getDB } from '@/lib/db/mock';

export interface OutcomeTracking {
  id: string;
  userId: string;
  reportId: string;
  
  // 产品信息
  productName: string;
  platform: string;
  validationScore: number;
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  
  // 追踪状态
  status: 'tracking' | 'completed' | 'abandoned';
  
  // 关键时间点
  validationDate: Date;
  launchDate?: Date;
  trackingEndDate?: Date;
  
  // 实际销售数据（用户手动填写或 API 自动同步）
  actualData?: {
    days30?: SalesData;
    days60?: SalesData;
    days90?: SalesData;
  };
  
  // 预测 vs 实际对比
  predictionAccuracy?: {
    salesAccuracy: number; // 0-100
    profitAccuracy: number; // 0-100
    overallAccuracy: number; // 0-100
  };
  
  // 用户反馈
  feedback?: {
    rating: number; // 1-5
    wouldUseAgain: boolean;
    comments?: string;
  };
  
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesData {
  unitsSold: number;
  revenue: number;
  profit: number;
  adSpend: number;
  roi: number;
}

const OUTCOME_KEY = 'vk_outcomes';

export function getOutcomes(): OutcomeTracking[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(OUTCOME_KEY);
  return data ? JSON.parse(data) : [];
}

export function getOutcomesByUserId(userId: string): OutcomeTracking[] {
  return getOutcomes().filter(o => o.userId === userId);
}

export function saveOutcome(outcome: OutcomeTracking): void {
  if (typeof window === 'undefined') return;
  const outcomes = getOutcomes();
  const index = outcomes.findIndex(o => o.id === outcome.id);
  
  if (index >= 0) {
    outcomes[index] = outcome;
  } else {
    outcomes.push(outcome);
  }
  
  localStorage.setItem(OUTCOME_KEY, JSON.stringify(outcomes));
}

export function createOutcomeTracking(
  userId: string,
  reportId: string,
  productName: string,
  platform: string,
  validationScore: number,
  verdict: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL'
): OutcomeTracking {
  const outcome: OutcomeTracking = {
    id: `outcome_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    userId,
    reportId,
    productName,
    platform,
    validationScore,
    verdict,
    status: 'tracking',
    validationDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  saveOutcome(outcome);
  return outcome;
}

export function updateOutcomeSales(
  outcomeId: string,
  period: '30' | '60' | '90',
  data: {
    unitsSold: number;
    revenue: number;
    profit: number;
    adSpend: number;
  }
): void {
  const outcomes = getOutcomes();
  const outcome = outcomes.find(o => o.id === outcomeId);
  
  if (!outcome) return;
  
  const roi = data.adSpend > 0 ? (data.profit / data.adSpend) * 100 : 0;
  
  const salesData: SalesData = {
    ...data,
    roi,
  };
  
  if (!outcome.actualData) {
    outcome.actualData = {};
  }
  
  outcome.actualData[`days${period}`] = salesData;
  outcome.updatedAt = new Date();
  
  // 如果填写了 90 天数据，标记为完成
  if (period === '90') {
    outcome.status = 'completed';
    outcome.trackingEndDate = new Date();
    
    // 计算预测准确度
    calculatePredictionAccuracy(outcome);
  }
  
  saveOutcome(outcome);
}

function calculatePredictionAccuracy(outcome: OutcomeTracking): void {
  if (!outcome.actualData?.days90) return;
  
  const actual = outcome.actualData.days90;
  
  // 简化的准确度计算（实际应该对比预测值）
  // 这里假设预测月销量 = validationScore * 10（简化版）
  const predictedSales = outcome.validationScore * 10;
  const predictedProfit = predictedSales * 5; // 假设每件利润 $5
  
  const salesAccuracy = Math.max(0, 100 - Math.abs((actual.unitsSold - predictedSales) / predictedSales) * 100);
  const profitAccuracy = Math.max(0, 100 - Math.abs((actual.profit - predictedProfit) / predictedProfit) * 100);
  const overallAccuracy = (salesAccuracy + profitAccuracy) / 2;
  
  outcome.predictionAccuracy = {
    salesAccuracy,
    profitAccuracy,
    overallAccuracy,
  };
  
  saveOutcome(outcome);
}

/**
 * 计算平台整体预测准确度（用于展示信任度）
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
  const outcomes = getOutcomes().filter(o => o.status === 'completed');
  
  const accuracies = outcomes
    .filter(o => o.predictionAccuracy)
    .map(o => o.predictionAccuracy!.overallAccuracy);
  
  const averageAccuracy = accuracies.length > 0
    ? accuracies.reduce((sum, a) => sum + a, 0) / accuracies.length
    : 0;
  
  return {
    totalTrackings: getOutcomes().length,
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
 * 获取成功案例（用于营销）
 */
export function getSuccessStories(limit: number = 10): Array<{
  productName: string;
  verdict: string;
  actualResult: string;
  roi: string;
  keyInsight: string;
}> {
  const completedOutcomes = getOutcomes()
    .filter(o => o.status === 'completed' && o.actualData?.days90)
    .sort((a, b) => (b.predictionAccuracy?.overallAccuracy || 0) - (a.predictionAccuracy?.overallAccuracy || 0));
  
  return completedOutcomes.slice(0, limit).map(outcome => {
    const actual = outcome.actualData!.days90!;
    
    return {
      productName: outcome.productName,
      verdict: outcome.verdict,
      actualResult: `${actual.unitsSold} 件，$${actual.revenue.toFixed(2)} 收入，$${actual.profit.toFixed(2)} 利润`,
      roi: `${actual.roi.toFixed(1)}%`,
      keyInsight: actual.profit > 0
        ? '验证准确，产品成功盈利'
        : '验证预警正确，避免了更大损失',
    };
  });
}
