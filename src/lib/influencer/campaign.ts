import type { ProductListing, InfluencerPlatform } from './system';
export interface CampaignInput {
  productName: string; productUrl: string; category: string; description: string;
  budget: string; targetPlatform: string; targetFollowers: string;
  targetNiches: string[]; deadline: string; requirements: string; commissionRate: number;
}
export function validateCampaign(input: CampaignInput): string | null {
  if (!input.productName.trim() || !input.category) return '请填写产品名称和类目';
  if (!Number.isFinite(Number(input.budget)) || Number(input.budget) <= 0) return '请输入大于 0 的预算';
  if (!Number.isFinite(input.commissionRate) || input.commissionRate < 0 || input.commissionRate > 100) return '佣金比例必须在 0–100% 之间';
  if (!['tiktok', 'instagram', 'youtube', 'xiaohongshu'].includes(input.targetPlatform)) return '请选择支持的平台';
  if (input.productUrl) {
    try { if (!['http:', 'https:'].includes(new URL(input.productUrl).protocol)) return '产品链接必须使用 HTTP 或 HTTPS'; }
    catch { return '请输入有效的产品链接'; }
  }
  if (input.deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(input.deadline) || !Number.isFinite(Date.parse(input.deadline)) || Date.parse(input.deadline + 'T23:59:59') < Date.now())) return '请选择有效的未来截止日期';
  return null;
}
export function createCampaignListing(input: CampaignInput, sellerId: string): ProductListing & { deadline: string; requirements: string } {
  if (!sellerId) throw new Error('请先登录');
  const error = validateCampaign(input);
  if (error) throw new Error(error);
  return {
    id: crypto.randomUUID(), sellerId, productName: input.productName.trim(),
    description: input.description.trim(), productUrl: input.productUrl.trim(), images: [],
    category: input.category, price: 0, cost: 0, margin: 0,
    targetPlatforms: [input.targetPlatform as InfluencerPlatform], targetNiches: input.targetNiches,
    targetFollowers: input.targetFollowers, budget: Number(input.budget), commissionRate: input.commissionRate,
    freeProductProvided: false, status: 'published', applicationsCount: 0,
    deadline: input.deadline, requirements: input.requirements.trim(), createdAt: new Date(), updatedAt: new Date(),
  };
}
