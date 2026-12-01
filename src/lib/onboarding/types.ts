/**
 * Onboarding 商业调研数据模型
 */

export type BusinessType =
  | 'dropshipping'
  | 'amazon_fba'
  | 'private_label'
  | 'wholesale'
  | 'b2b_trade'
  | 'd2c_brand'
  | 'other';

export type SalesChannel =
  | 'amazon'
  | 'tiktok_shop'
  | 'shopify'
  | 'ebay'
  | 'walmart'
  | 'temu'
  | 'shopee'
  | 'ali_1688'
  | 'private_website'
  | 'other';

export type MarketingPlatform =
  | 'meta_ads'
  | 'tiktok_ads'
  | 'youtube'
  | 'pinterest'
  | 'google_ads'
  | 'influencer'
  | 'organic_social'
  | 'email'
  | 'seo'
  | 'affiliate'
  | 'other';

export type LivePlatform =
  | 'tiktok'
  | 'instagram'
  | 'youtube'
  | 'twitter'
  | 'linkedin'
  | 'facebook'
  | 'twitch'
  | 'other';

export type MemberTier =
  | 'free'
  | 'starter'
  | 'pro'
  | 'enterprise'
  | 'influencer'
  | 'creator';

export type RiskLevel = 'conservative' | 'moderate' | 'aggressive' | 'very_aggressive';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type ContentCreationLevel = 'none' | 'basic' | 'intermediate' | 'advanced' | 'professional';

export interface ProductInfo {
  productUrl?: string;
  productName: string;
  costPrice: number;
  sellingPrice: number;
  category: string;
}

export interface OnboardingData {
  // Step 1: Business Model
  businessType: BusinessType | '';
  businessDescription: string;

  // Step 2: Sales Channels
  salesChannels: SalesChannel[];
  primaryChannel: SalesChannel | '';

  // Step 3: Products
  products: ProductInfo[];
  averageMonthlyRevenue: string; // '<5k' | '5-20k' | '20-50k' | '50-100k' | '>100k'

  // Step 4: Marketing Platforms
  marketingPlatforms: MarketingPlatform[];
  primaryMarketingPlatform: MarketingPlatform | '';
  monthlyAdBudget: string; // '<1k' | '1-5k' | '5-20k' | '20-50k' | '>50k'

  // Step 5: Niche & Category
  niche: string;
  category: string;
  subCategories: string[];
  targetAudience: string; // "18-24", "25-34", "35-44", etc.

  // Step 6: Experience & Background
  experienceYears: string; // '<1' | '1-3' | '3-5' | '5-10' | '>10'
  teamSize: string; // 'solo' | '2-5' | '6-20' | '21-50' | '>50'
  previousPlatforms: string[];
  biggestChallenge: string;

  // Step 7: Risk Assessment
  riskLevel: RiskLevel | '';
  investmentBudget: string; // '<5k' | '5-20k' | '20-50k' | '50-100k' | '>100k'
  expectedROI: string; // '3months' | '6months' | '12months' | '24months'
  failureTolerance: string; // 'low' | 'medium' | 'high'

  // Step 8: Content Creation
  contentCreationLevel: ContentCreationLevel | '';
  videoCapability: boolean;
  photoCapability: boolean;
  copywritingCapability: boolean;
  toolsUsed: string[]; // 'canva' | 'capcut' | 'premiere' | 'photoshop' | 'chatgpt' | etc.
  outsourcingBudget: string;

  // Step 9: Membership Plan
  memberTier: MemberTier | '';
  priorityFeatures: string[]; // 'video_ads' | 'listing' | 'roi' | 'batch' | 'analytics'

  // Step 10: Live Commerce
  livePlatforms: LivePlatform[];
  followerCount: string; // '<1k' | '1-10k' | '10-50k' | '50-100k' | '>100k'
  contentTypes: string[]; // 'tutorial' | 'review' | 'unboxing' | 'demo' | 'lifestyle' | 'educational'
  postingFrequency: string; // 'daily' | '3x_week' | 'weekly' | 'occasional'
  contentTypeGoal: string; // 主要发布的内容目的

  // Meta
  completedAt?: Date;
}

const ONBOARDING_KEY = 'vk_onboarding';

export function getOnboardingData(): OnboardingData | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(ONBOARDING_KEY);
  return data ? JSON.parse(data) : null;
}

export function saveOnboardingData(data: Partial<OnboardingData>): void {
  if (typeof window === 'undefined') return;
  const existing = getOnboardingData() || ({} as OnboardingData);
  const merged = { ...existing, ...data };
  localStorage.setItem(ONBOARDING_KEY, JSON.stringify(merged));
}

export function clearOnboardingData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ONBOARDING_KEY);
}

export function isOnboardingCompleted(): boolean {
  const data = getOnboardingData();
  return !!data?.completedAt;
}
