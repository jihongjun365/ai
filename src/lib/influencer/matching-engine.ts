// Influencer Matching Engine
// Matches products with the best KOC influencers based on multiple dimensions

import { MOCK_INFLUENCERS, Influencer, CampaignMatch, ProductForMatch } from './types';

export interface MatchCriteria {
  category: string;
  budget: number;
  targetFollowersMin: number;
  targetFollowersMax: number;
  platform?: string;
  targetAudience?: string;
}

// Category mapping for matching
const CATEGORY_MAP: Record<string, string[]> = {
  'beauty': ['beauty', 'skincare', 'cosmetics', 'makeup', 'personal-care'],
  'electronics': ['electronics', 'gadgets', 'tech', 'accessories'],
  'home': ['home', 'kitchen', 'organization', 'furniture', 'decoration'],
  'fitness': ['fitness', 'health', 'sportswear', 'yoga', 'supplements'],
  'pets': ['pets', 'animals', 'pet-products', 'pet-care'],
  'fashion': ['fashion', 'accessories', 'clothing', 'jewelry', 'shoes'],
  'food': ['food', 'snacks', 'beverages', 'cooking', 'kitchen'],
  'toys': ['toys', 'games', 'kids', 'baby', 'children'],
  'outdoor': ['outdoor', 'camping', 'sports', 'garden'],
  'auto': ['auto', 'car', 'vehicle', 'motorcycle'],
};

function getCategoryOverlap(productCategory: string, influencerCategories: string[]): number {
  const productCat = productCategory.trim().toLowerCase();
  if (!productCat) return 0;
  influencerCategories = influencerCategories.map(c => c.trim().toLowerCase());
  
  // Direct match
  if (influencerCategories.includes(productCat)) return 1.0;
  
  // Check category group
  for (const [, group] of Object.entries(CATEGORY_MAP)) {
    if (group.includes(productCat)) {
      const overlap = influencerCategories.filter(c => group.includes(c));
      if (overlap.length > 0) return 0.7;
    }
  }
  
  // Partial keyword match
  const keywords = productCat.split(/[-\s]/);
  const matchCount = keywords.filter(kw => 
    influencerCategories.some(c => c.includes(kw))
  ).length;
  
  return matchCount / Math.max(keywords.length, 1) * 0.5;
}

function calculateEngagementScore(influencer: Influencer): number {
  const rate = influencer.engagementRate;
  if (rate >= 10) return 100;
  if (rate >= 8) return 90;
  if (rate >= 6) return 75;
  if (rate >= 4) return 60;
  if (rate >= 2) return 40;
  return 20;
}

function calculatePriceFitScore(influencer: Influencer, budgetPerInfluencer: number): number {
  const ratio = influencer.avgPrice / budgetPerInfluencer;
  if (ratio <= 0.5) return 90;
  if (ratio <= 0.8) return 100;
  if (ratio <= 1.0) return 85;
  if (ratio <= 1.2) return 70;
  if (ratio <= 1.5) return 50;
  return 30;
}

function calculateFollowerFitScore(influencer: Influencer, min: number, max: number): number {
  if (influencer.followers >= min && influencer.followers <= max) return 100;
  if (influencer.followers < min * 0.5 || influencer.followers > max * 2) return 20;
  return 60;
}

function calculateReliabilityScore(influencer: Influencer): number {
  const deliveryScore = influencer.avgDelivery <= 3 ? 100 : influencer.avgDelivery <= 5 ? 80 : 60;
  const responseScore = influencer.responseRate >= 95 ? 100 : influencer.responseRate >= 90 ? 85 : 70;
  const campaignScore = influencer.totalCampaigns >= 20 ? 100 : influencer.totalCampaigns >= 10 ? 80 : 60;
  const verifiedScore = influencer.verified ? 100 : 70;
  
  return (deliveryScore * 0.3 + responseScore * 0.3 + campaignScore * 0.2 + verifiedScore * 0.2);
}

function calculateContentFitScore(influencer: Influencer, product: ProductForMatch): number {
  const catOverlap = getCategoryOverlap(product.category, influencer.categories);
  const recentViews = influencer.recentVideos.reduce((sum, v) => sum + v.views, 0) / Math.max(influencer.recentVideos.length, 1);
  const viewScore = Math.min(recentViews / 100000 * 100, 100);
  
  return catOverlap * 70 + (viewScore / 100) * 30;
}

export function matchInfluencers(
  product: ProductForMatch,
  criteria: MatchCriteria,
  candidates: Influencer[] = MOCK_INFLUENCERS
): CampaignMatch[] {
  if (!Number.isFinite(criteria.budget) || criteria.budget <= 0 || !Number.isFinite(criteria.targetFollowersMin) || !Number.isFinite(criteria.targetFollowersMax) || criteria.targetFollowersMin < 0 || criteria.targetFollowersMax < criteria.targetFollowersMin) return [];
  const budgetPerInfluencer = criteria.budget / 5; // assume 5 influencers
  const platform = criteria.platform?.toLowerCase();
  
  const scored = candidates
    .filter(inf => inf.status === 'active')
    .filter(inf => !platform || inf.platform.toLowerCase() === platform)
    .filter(inf => inf.followers >= criteria.targetFollowersMin * 0.5)
    .filter(inf => inf.followers <= criteria.targetFollowersMax * 2)
    .map(influencer => {
      const contentFit = calculateContentFitScore(influencer, product);
      const engagement = calculateEngagementScore(influencer);
      const priceFit = calculatePriceFitScore(influencer, budgetPerInfluencer);
      const reliability = calculateReliabilityScore(influencer);
      const catScore = contentFit * 0.30;
      const engScore = engagement * 0.20;
      const priceScore = priceFit * 0.15;
      const followerScore = calculateFollowerFitScore(influencer, criteria.targetFollowersMin, criteria.targetFollowersMax) * 0.10;
      const relScore = reliability * 0.15;
      const reachScore = Math.min(influencer.avgViews / 200000 * 100, 100) * 0.10;
      
      const totalScore = Math.round(catScore + engScore + priceScore + followerScore + relScore + reachScore);
      
      const reasons: string[] = [];
      if (contentFit > 60) reasons.push(`内容匹配度高，擅长 ${product.category} 领域`);
      if (engagement > 70) reasons.push(`互动率 ${influencer.engagementRate}% 高于行业平均`);
      if (priceFit > 80) reasons.push(`报价 $${influencer.avgPrice} 在预算范围内`);
      if (reliability > 80) reasons.push(`可靠性高：${influencer.totalCampaigns} 次合作经验`);
      if (influencer.verified) reasons.push('已平台认证');
      
      const estimatedReach = influencer.avgViews;
      // Scenario only, NOT attributed sales: use the first stated price, not concatenated range digits.
      const unitPrice = Number(product.priceRange.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
      const estimatedROI = estimatedReach * 0.03 * unitPrice / Math.max(influencer.avgPrice, 1);
      
      const riskLevel: 'low' | 'medium' | 'high' = 
        reliability > 80 && influencer.verified ? 'low' :
        reliability > 60 ? 'medium' : 'high';
      
      return {
        id: `match-${influencer.id}`,
        influencerId: influencer.id,
        influencer,
        matchScore: Math.max(0, Math.min(totalScore, 100)),
        reasons,
        estimatedROI: Math.round(estimatedROI * 100) / 100,
        estimatedReach,
        riskLevel,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
  
  return scored;
}

export function getInfluencerById(id: string): Influencer | undefined {
  return MOCK_INFLUENCERS.find(i => i.id === id);
}

export function getPlatformStats() {
  const totalInfluencers = MOCK_INFLUENCERS.length;
  const totalFollowers = MOCK_INFLUENCERS.reduce((sum, i) => sum + i.followers, 0);
  const totalCampaigns = MOCK_INFLUENCERS.reduce((sum, i) => sum + i.totalCampaigns, 0);
  const avgEngagement = MOCK_INFLUENCERS.reduce((sum, i) => sum + i.engagementRate, 0) / totalInfluencers;
  
  return {
    totalInfluencers,
    totalFollowers,
    totalCampaigns,
    avgEngagement: Math.round(avgEngagement * 10) / 10,
  };
}
