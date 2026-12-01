import { readStored } from '@/lib/storage';
/**
 * 网红/内容创作者系统
 * 
 * 核心功能：
 * - 网红入驻（注册、资料、作品集）
 * - 产品市场（卖家发布待推产品）
 * - 匹配系统（根据品类、粉丝数、风格匹配）
 * - 佣金结算（15-20% 平台抽成）
 * - 签约管理（短期/长期合约）
 */

export type InfluencerPlatform = 'tiktok' | 'instagram' | 'youtube' | 'twitter' | 'linkedin' | 'facebook' | 'xiaohongshu' | 'other';

export type InfluencerTier = 'micro' | 'mid' | 'macro' | 'mega';

export type InfluencerStatus = 'pending' | 'active' | 'suspended';

export type ProjectStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';

export interface Influencer {
  id: string;
  userId: string;
  name: string;
  bio: string;
  avatar?: string;
  
  // 平台信息
  platforms: {
    platform: InfluencerPlatform;
    username: string;
    followers: number;
    avgViews?: number;
    engagementRate?: number; // 0-100
  }[];
  
  // 内容标签
  niches: string[]; // ['beauty', 'tech', 'home', 'fashion', etc.]
  contentTypes: string[]; // ['unboxing', 'review', 'tutorial', 'lifestyle', etc.]
  languages: string[]; // ['en', 'zh', 'es', etc.]
  
  // 报价
  pricing: {
    video30s?: number; // 30秒视频价格
    video60s?: number; // 60秒视频价格
    livestream?: number; // 直播价格
    post?: number; // 图文帖子价格
    commission?: number; // 佣金比例 (0-100)
  };
  
  // 统计数据
  stats: {
    totalProjects: number;
    completedProjects: number;
    avgRating: number; // 0-5
    totalSales: number; // 累计带货销售额
    conversionRate: number; // 0-100
  };
  
  // 状态
  status: InfluencerStatus;
  verified: boolean;
  featured: boolean;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductListing {
  id: string;
  sellerId: string;
  productName: string;
  description: string;
  images: string[];
  productUrl?: string;
  
  // 产品信息
  category: string;
  price: number;
  cost: number;
  margin: number; // 0-100
  
  // 验证信息
  validationReportId?: string;
  validationScore?: number;
  verdict?: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  
  // 推广需求
  targetPlatforms: InfluencerPlatform[];
  targetNiches: string[];
  targetFollowers: string; // 'micro' | 'mid' | 'macro' | 'mega'
  
  // 预算
  budget: number;
  commissionRate: number; // 0-100
  freeProductProvided: boolean;
  
  // 状态
  status: 'draft' | 'published' | 'closed';
  applicationsCount: number;
  
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: string;
  listingId: string;
  influencerId: string;
  sellerId: string;
  
  // 项目信息
  status: ProjectStatus;
  
  // 财务
  agreedPrice: number;
  commissionRate: number;
  platformFee: number; // 平台抽成 (15-20%)
  influencerEarnings: number;
  
  // 内容
  contentBrief: string;
  contentDrafts?: string[];
  finalContent?: string;
  publishedUrl?: string;
  
  // 效果追踪
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  sales?: number;
  revenue?: number;
  
  // 评价
  sellerRating?: number; // 0-5
  sellerReview?: string;
  influencerRating?: number;
  influencerReview?: string;
  
  createdAt: Date;
  completedAt?: Date;
}

export interface Contract {
  id: string;
  influencerId: string;
  sellerId: string;
  
  type: 'single_project' | 'monthly_retainer' | 'long_term';
  duration?: number; // 月数（长期合约）
  
  terms: {
    projectsPerMonth?: number;
    contentTypes: string[];
    exclusivity?: boolean;
    minimumViews?: number;
  };
  
  financials: {
    totalBudget: number;
    paymentSchedule: string; // 'upfront' | 'milestone' | 'completion'
    commissionRate: number;
  };
  
  status: 'draft' | 'active' | 'completed' | 'terminated';
  
  createdAt: Date;
  startDate?: Date;
  endDate?: Date;
}

// ==================== 数据持久化 ====================

const INFLUENCER_KEY = 'vk_influencers';
const LISTING_KEY = 'vk_product_listings';
const PROJECT_KEY = 'vk_projects';
const CONTRACT_KEY = 'vk_contracts';

export function getInfluencers(): Influencer[] {
  if (typeof window === 'undefined') return [];
  return readStored(INFLUENCER_KEY, []);
}

export function saveInfluencer(influencer: Influencer): void {
  if (typeof window === 'undefined') return;
  const influencers = getInfluencers();
  const index = influencers.findIndex(i => i.id === influencer.id);
  if (index >= 0) {
    influencers[index] = influencer;
  } else {
    influencers.push(influencer);
  }
  localStorage.setItem(INFLUENCER_KEY, JSON.stringify(influencers));
}

export function getInfluencerByUserId(userId: string): Influencer | null {
  return getInfluencers().find(i => i.userId === userId) || null;
}

export function getProductListings(): ProductListing[] {
  if (typeof window === 'undefined') return [];
  return readStored(LISTING_KEY, []);
}

export function saveProductListing(listing: ProductListing): void {
  if (typeof window === 'undefined') return;
  const listings = getProductListings();
  const index = listings.findIndex(l => l.id === listing.id);
  if (index >= 0) {
    listings[index] = listing;
  } else {
    listings.push(listing);
  }
  localStorage.setItem(LISTING_KEY, JSON.stringify(listings));
}

export function getProjects(): Project[] {
  if (typeof window === 'undefined') return [];
  return readStored(PROJECT_KEY, []);
}

export function saveProject(project: Project): void {
  if (typeof window === 'undefined') return;
  const projects = getProjects();
  const index = projects.findIndex(p => p.id === project.id);
  if (index >= 0) {
    projects[index] = project;
  } else {
    projects.push(project);
  }
  localStorage.setItem(PROJECT_KEY, JSON.stringify(projects));
}

// ==================== 匹配算法 ====================

/**
 * 根据产品推荐合适的网红
 */
export function matchInfluencers(listing: ProductListing): Influencer[] {
  const influencers = getInfluencers().filter(i => i.status === 'active');
  
  // 评分系统
  const scored = influencers.map(inf => {
    let score = 0;
    
    // 品类匹配 (+30分)
    const nicheMatch = inf.niches.some(n => listing.targetNiches.includes(n));
    if (nicheMatch) score += 30;
    
    // 粉丝数匹配 (+20分)
    const avgFollowers = inf.platforms.reduce((sum, p) => sum + p.followers, 0) / Math.max(inf.platforms.length, 1);
    const tier = getTierFromFollowers(avgFollowers);
    if (tier === listing.targetFollowers) score += 20;
    else if (Math.abs(tierToNumber(tier) - tierToNumber(listing.targetFollowers)) <= 1) score += 10;
    
    // 平台匹配 (+20分)
    const platformMatch = inf.platforms.some(p => listing.targetPlatforms.includes(p.platform));
    if (platformMatch) score += 20;
    
    // 历史表现 (+20分)
    if (inf.stats.avgRating >= 4.5) score += 20;
    else if (inf.stats.avgRating >= 4) score += 15;
    else if (inf.stats.avgRating >= 3.5) score += 10;
    
    // 转化率 (+10分)
    if (inf.stats.conversionRate >= 5) score += 10;
    else if (inf.stats.conversionRate >= 3) score += 7;
    else if (inf.stats.conversionRate >= 1) score += 5;
    
    return { influencer: inf, score };
  });
  
  // 按分数排序
  scored.sort((a, b) => b.score - a.score);
  
  return scored.slice(0, 10).map(s => s.influencer);
}

function getTierFromFollowers(followers: number): InfluencerTier {
  if (followers < 10000) return 'micro';
  if (followers < 100000) return 'mid';
  if (followers < 1000000) return 'macro';
  return 'mega';
}

function tierToNumber(tier: string): number {
  const map: Record<string, number> = { micro: 1, mid: 2, macro: 3, mega: 4 };
  return map[tier] || 0;
}

/**
 * 计算项目财务
 */
export function calculateProjectFinancials(
  agreedPrice: number,
  commissionRate: number,
  estimatedSales: number,
  productPrice: number
): {
  platformFee: number;
  influencerEarnings: number;
  estimatedCommission: number;
  totalCost: number;
} {
  if (![agreedPrice, commissionRate, estimatedSales, productPrice].every(n => Number.isFinite(n) && n >= 0) || commissionRate > 100) {
    throw new RangeError('Invalid project financial inputs');
  }
  const platformFeeRate = 0.18; // 18% 平台费
  const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const platformFee = money(agreedPrice * platformFeeRate);
  const baseEarnings = money(agreedPrice - platformFee);
  const estimatedCommission = money(estimatedSales * productPrice * (commissionRate / 100));
  const influencerEarnings = money(baseEarnings + estimatedCommission);
  const totalCost = money(agreedPrice + estimatedCommission);
  
  return {
    platformFee,
    influencerEarnings,
    estimatedCommission,
    totalCost,
  };
}
