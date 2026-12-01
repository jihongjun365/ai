/**
 * 产品数据抓取 API
 * 模拟从 Amazon/TikTok 等平台抓取真实数据
 * 
 * 实际部署时替换为真实 Scraper API：
 * - Amazon: omkarcloud/amazon-scraper
 * - TikTok: PRO100CHOK/tiktok-shop-product-scraper-python
 */

export interface ScrapedProductData {
  // 基础信息
  product_name: string;
  category: string;
  image_url: string;
  
  // 价格信息
  current_price: number;
  original_price?: number;
  discount_percentage?: number;
  
  // 销量数据
  monthly_sales: number;
  bsr_rank?: number;
  review_count: number;
  avg_rating: number;
  
  // 竞争数据
  competitor_count: number;
  top_competitors: {
    name: string;
    price: number;
    rating: number;
    review_count: number;
  }[];
  
  // 产品属性
  weight_kg: number;
  fragile: boolean;
  visual_appeal: boolean;
  
  // 趋势数据
  price_history: { date: string; price: number }[];
  sales_trend: { month: string; sales: number }[];
  
  // 用户评论摘要
  review_highlights: {
    positive: string[];
    negative: string[];
  };
}

/**
 * 模拟数据抓取
 * 实际部署时调用真实 Scraper API
 */
export async function scrapeProductData(
  productName: string,
  platform: 'amazon' | 'tiktok' = 'amazon'
): Promise<ScrapedProductData> {
  // 模拟 API 调用延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // 根据产品名称生成模拟数据
  // 实际部署时替换为真实数据抓取
  
  // 类目映射
  const categoryMap: Record<string, string> = {
    'blender': 'kitchen',
    'watch': 'electronics',
    'shirt': 'fashion',
    'shoe': 'fashion',
    'cream': 'beauty',
    'mask': 'beauty',
    'yoga': 'fitness',
    'gym': 'fitness',
    'lamp': 'home',
    'chair': 'home',
    'bag': 'accessories',
    'phone': 'electronics',
    'laptop': 'electronics',
  };
  
  const productNameLower = productName.toLowerCase();
  let category = 'general';
  for (const [keyword, cat] of Object.entries(categoryMap)) {
    if (productNameLower.includes(keyword)) {
      category = cat;
      break;
    }
  }
  
  // 生成合理的模拟数据
  const baseSales = Math.floor(Math.random() * 1000) + 100;
  const reviewCount = Math.floor(baseSales * 0.1); // 评论数约为销量的 10%
  const avgRating = 3.5 + Math.random() * 1.5; // 3.5-5.0 之间
  const competitorCount = Math.floor(Math.random() * 500) + 10;
  
  return {
    product_name: productName,
    category,
    image_url: `https://via.placeholder.com/400x400?text=${encodeURIComponent(productName)}`,
    
    current_price: 0, // 由用户输入
    original_price: 0,
    discount_percentage: Math.floor(Math.random() * 30),
    
    monthly_sales: baseSales,
    bsr_rank: Math.floor(Math.random() * 10000) + 1,
    review_count: reviewCount,
    avg_rating: parseFloat(avgRating.toFixed(1)),
    
    competitor_count: competitorCount,
    top_competitors: Array.from({ length: 5 }, (_, i) => ({
      name: `竞品 ${i + 1}`,
      price: Math.floor(Math.random() * 50) + 20,
      rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
      review_count: Math.floor(Math.random() * 500)
    })),
    
    weight_kg: Math.random() * 3 + 0.5, // 0.5-3.5 kg
    fragile: Math.random() > 0.7, // 30% 概率是易碎品
    visual_appeal: Math.random() > 0.5, // 50% 概率有视觉吸引力
    
    price_history: Array.from({ length: 6 }, (_, i) => ({
      date: new Date(Date.now() - (5 - i) * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      price: Math.floor(Math.random() * 50) + 20
    })),
    
    sales_trend: Array.from({ length: 6 }, (_, i) => ({
      month: new Date(Date.now() - (5 - i) * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('zh-CN', { month: 'short' }),
      sales: Math.floor(baseSales * (0.8 + Math.random() * 0.4))
    })),
    
    review_highlights: {
      positive: [
        '质量好',
        '性价比高',
        '物流快',
        '包装好',
        '使用方便'
      ],
      negative: [
        '尺寸不太合适',
        '颜色有差异',
        '说明书不够详细'
      ]
    }
  };
}

/**
 * 批量抓取竞品数据
 */
export async function scrapeCompetitorData(
  productName: string,
  limit: number = 10
): Promise<ScrapedProductData[]> {
  // 模拟 API 调用
  await new Promise(resolve => setTimeout(resolve, 800));
  
  return Array.from({ length: limit }, () => ({
    product_name: `${productName} - 竞品`,
    category: 'general',
    image_url: 'https://via.placeholder.com/400x400?text=Competitor',
    current_price: Math.floor(Math.random() * 50) + 20,
    monthly_sales: Math.floor(Math.random() * 500) + 50,
    review_count: Math.floor(Math.random() * 200),
    avg_rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
    competitor_count: 0,
    top_competitors: [],
    weight_kg: Math.random() * 3 + 0.5,
    fragile: Math.random() > 0.7,
    visual_appeal: Math.random() > 0.5,
    price_history: [],
    sales_trend: [],
    review_highlights: { positive: [], negative: [] }
  }));
}

/**
 * 获取市场趋势数据
 */
export async function getMarketTrends(
  category: string
): Promise<{
  trending_products: {
    name: string;
    trend_score: number;
    sales_growth: string;
    market_size: string;
  }[];
}> {
  // 模拟 API 调用
  await new Promise(resolve => setTimeout(resolve, 300));
  
  return {
    trending_products: Array.from({ length: 10 }, (_, i) => ({
      name: `${category} 热门产品 ${i + 1}`,
      trend_score: Math.floor(Math.random() * 100),
      sales_growth: `+${Math.floor(Math.random() * 200)}%`,
      market_size: `$${Math.floor(Math.random() * 10) + 1}M/月`
    }))
  };
}
