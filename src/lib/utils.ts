import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function generateId(prefix = "vk"): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function calculateMargin(price: number, cost: number): number {
  if (price <= 0) return 0;
  return ((price - cost) / price) * 100;
}

export function estimatePlatformFees(
  platform: string,
  price: number,
  cost: number
): { fee: number; netProfit: number; margin: number } {
  // 粗略平台费用估算
  const feeRates: Record<string, number> = {
    amazon: 0.15, // 15% referral + FBA
    tiktok: 0.08, // 8%
    shopify: 0.03, // 3% payment
    ebay: 0.13,
    walmart: 0.12,
    etsy: 0.12,
    temu: 0.05,
    shopee: 0.06,
    "1688": 0.01,
  };

  const rate = feeRates[platform] ?? 0.1;
  const fee = price * rate;
  const netProfit = price - cost - fee;
  const margin = (netProfit / price) * 100;

  return { fee, netProfit, margin };
}
