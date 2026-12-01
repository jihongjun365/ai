/**
 * Credit System - 积分管理
 */

import { generateId } from '@/lib/utils';
import { updateUser, getCreditLogs, saveCreditLog } from '@/lib/db/mock';
import type { User, CreditLog } from '@/types';

export interface CreditOperation {
  success: boolean;
  user?: User;
  error?: string;
}

// --- Get Balance ---
export function getBalance(userId: string): number {
  const logs = getCreditLogs(userId);
  return logs.reduce((sum, log) => sum + log.amount, 0);
}

// --- Add Credits (充值) ---
export function addCredits(
  userId: string,
  amount: number,
  type: 'purchase' | 'bonus' | 'refund' | 'affiliate',
  description: string
): CreditOperation {
  const log: CreditLog = {
    id: generateId('credit'),
    userId,
    amount,
    type,
    description,
    createdAt: new Date(),
  };

  saveCreditLog(log);

  // 更新用户余额（通过 credit logs 计算）
  // 注意：实际余额通过 logs 累加得到，不需要单独存储
  return { success: true };
}

// --- Deduct Credits (消费) ---
export function deductCredits(
  userId: string,
  amount: number,
  type: 'verification' | 'video' | 'listing',
  description: string
): CreditOperation {
  // 检查余额
  const balance = getBalance(userId);
  if (balance < amount) {
    return {
      success: false,
      error: `Insufficient credits. You have ${balance}, need ${amount}`,
    };
  }

  const log: CreditLog = {
    id: generateId('credit'),
    userId,
    amount: -amount,
    type,
    description,
    createdAt: new Date(),
  };

  saveCreditLog(log);
  return { success: true };
}

// --- Check if User Can Afford ---
export function canAfford(userId: string, amount: number): boolean {
  return getBalance(userId) >= amount;
}

// --- Get Transaction History ---
export function getHistory(userId: string, limit = 50): CreditLog[] {
  return getCreditLogs(userId).slice(0, limit);
}

// --- Purchase Plans ---
export const CREDIT_PACKAGES = [
  { id: 'starter', name: 'Starter', credits: 50, price: 29, popular: false },
  { id: 'pro', name: 'Pro', credits: 150, price: 99, popular: true },
  { id: 'team', name: 'Team', credits: 500, price: 249, popular: false },
];

export function getPackageById(id: string) {
  return CREDIT_PACKAGES.find(p => p.id === id);
}

// --- Purchase Credits (Mock Stripe) ---
export async function purchaseCredits(
  userId: string,
  packageId: string
): Promise<CreditOperation> {
  const pkg = getPackageById(packageId);
  if (!pkg) {
    return { success: false, error: 'Invalid package' };
  }

  // Mock: 直接加 credits
  // 真实环境：调用 Stripe Checkout → Webhook → 加 credits
  addCredits(userId, pkg.credits, 'purchase', `Purchased ${pkg.name} package`);

  // 更新用户 plan
  const planMap: Record<string, 'starter' | 'pro' | 'team'> = {
    starter: 'starter',
    pro: 'pro',
    team: 'team',
  };

  updateUser(userId, { plan: planMap[packageId] || 'free' });

  return { success: true };
}

// --- Get Credit Consumption by Type ---
export function getConsumptionByType(userId: string) {
  const logs = getCreditLogs(userId);
  const byType: Record<string, number> = {
    verification: 0,
    video: 0,
    listing: 0,
    purchase: 0,
    bonus: 0,
    refund: 0,
    affiliate: 0,
  };

  logs.forEach(log => {
    if (log.amount < 0) {
      // 消费
      byType[log.type] = (byType[log.type] || 0) + Math.abs(log.amount);
    }
  });

  return byType;
}
