/**
 * 目标用户画像分析算法
 */

export interface AudienceProfile {
  age_range: string;
  gender: 'male' | 'female' | 'unisex';
  income_level: 'low' | 'medium' | 'high';
  interests: string[];
  lifestyle: string;
  buying_motivation: string[];
}

export interface MarketingChannel {
  platform: string;
  score: number;
  reason: string;
  estimated_roi: string;
  target_audience_fit: number;
}

export interface MarketingRecommendation {
  primary_channels: MarketingChannel[];
  content_strategy: string[];
  budget_allocation: {
    platform: string;
    percentage: number;
  }[];
  kpi_targets: {
    metric: string;
    target: string;
  }[];
}

/**
 * 分析目标用户画像
 */
export function analyzeTargetAudience(
  productData: {
    category?: string;
    price: number;
    product_name: string;
    visual_appeal?: boolean;
    use_case?: string;
  }
): AudienceProfile {
  const { category = '', price, product_name = '', use_case = '' } = productData;
  
  const profile: AudienceProfile = {
    age_range: '',
    gender: 'unisex',
    income_level: 'medium',
    interests: [],
    lifestyle: '',
    buying_motivation: []
  };
  
  // 基于价格判断收入水平
  if (price > 100) {
    profile.income_level = 'high';
  } else if (price > 50) {
    profile.income_level = 'medium';
  } else {
    profile.income_level = 'low';
  }
  
  // 基于类目判断年龄和性别
  const categoryLower = category.toLowerCase();
  
  // 美妆护肤
  if (categoryLower.includes('beauty') || categoryLower.includes('skincare') || categoryLower.includes('cosmetic')) {
    profile.age_range = '25-40';
    profile.gender = 'female';
    profile.interests = ['beauty', 'skincare', 'self-care', 'fashion'];
    profile.lifestyle = '注重外表，追求品质生活';
    profile.buying_motivation = ['提升自信', '抗衰老', '社交媒体分享'];
  }
  // 健身运动
  else if (categoryLower.includes('fitness') || categoryLower.includes('sport') || categoryLower.includes('gym')) {
    profile.age_range = '20-35';
    profile.gender = 'unisex';
    profile.interests = ['fitness', 'health', 'workout', 'nutrition'];
    profile.lifestyle = '注重健康，积极运动';
    profile.buying_motivation = ['保持健康', '塑形', '提升运动表现'];
  }
  // 厨房用品
  else if (categoryLower.includes('kitchen') || categoryLower.includes('cooking') || categoryLower.includes('food')) {
    profile.age_range = '25-45';
    profile.gender = 'female';
    profile.interests = ['cooking', 'baking', 'home', 'family'];
    profile.lifestyle = '热爱烹饪，注重家庭';
    profile.buying_motivation = ['提升烹饪效率', '给家人更好的', '探索新食谱'];
  }
  // 电子产品
  else if (categoryLower.includes('tech') || categoryLower.includes('electronic') || categoryLower.includes('gadget')) {
    profile.age_range = '20-40';
    profile.gender = 'male';
    profile.interests = ['technology', 'gadgets', 'innovation', 'gaming'];
    profile.lifestyle = '科技爱好者，追求新事物';
    profile.buying_motivation = ['提升效率', '娱乐体验', '尝鲜心理'];
  }
  // 家居用品
  else if (categoryLower.includes('home') || categoryLower.includes('furniture') || categoryLower.includes('decor')) {
    profile.age_range = '28-50';
    profile.gender = 'female';
    profile.interests = ['home decor', 'interior design', 'organization', 'diy'];
    profile.lifestyle = '注重生活品质，追求舒适家居';
    profile.buying_motivation = ['美化家居', '提升生活质量', '整理收纳'];
  }
  // 服装配饰
  else if (categoryLower.includes('fashion') || categoryLower.includes('clothing') || categoryLower.includes('accessories')) {
    profile.age_range = '18-35';
    profile.gender = 'female';
    profile.interests = ['fashion', 'style', 'shopping', 'social media'];
    profile.lifestyle = '时尚敏感，追求潮流';
    profile.buying_motivation = ['表达个性', '跟上潮流', '社交媒体展示'];
  }
  // 母婴用品
  else if (categoryLower.includes('baby') || categoryLower.includes('kids') || categoryLower.includes('maternity')) {
    profile.age_range = '25-40';
    profile.gender = 'female';
    profile.interests = ['parenting', 'baby care', 'family', 'education'];
    profile.lifestyle = '以家庭为中心，关注孩子成长';
    profile.buying_motivation = ['给孩子最好的', '安全放心', '方便实用'];
  }
  // 户外旅行
  else if (categoryLower.includes('outdoor') || categoryLower.includes('travel') || categoryLower.includes('camping')) {
    profile.age_range = '25-45';
    profile.gender = 'unisex';
    profile.interests = ['outdoor', 'travel', 'adventure', 'nature'];
    profile.lifestyle = '热爱户外，追求自由';
    profile.buying_motivation = ['探索世界', '亲近自然', '冒险体验'];
  }
  // 默认
  else {
    profile.age_range = '25-40';
    profile.gender = 'unisex';
    profile.interests = ['shopping', 'online', 'value'];
    profile.lifestyle = '注重性价比';
    profile.buying_motivation = ['实用价值', '价格优惠', '便利性'];
  }
  
  // 基于产品名称和使用场景微调
  const productNameLower = product_name.toLowerCase();
  if (productNameLower.includes('portable') || productNameLower.includes('travel')) {
    profile.lifestyle += '，经常外出';
    profile.buying_motivation.push('便携性');
  }
  if (productNameLower.includes('smart') || productNameLower.includes('auto')) {
    profile.buying_motivation.push('智能化');
    profile.buying_motivation.push('自动化');
  }
  
  return profile;
}

/**
 * 推荐推广渠道
 */
export function recommendMarketingChannels(
  productData: {
    category?: string;
    price: number;
    visual_appeal?: boolean;
  },
  audience: AudienceProfile
): MarketingRecommendation {
  const { category = '', price, visual_appeal = false } = productData;
  
  const channels: MarketingChannel[] = [];
  const categoryLower = category.toLowerCase();
  
  // TikTok（适合视觉化、低价、年轻用户）
  if (price < 50 && (visual_appeal || audience.age_range === '20-35')) {
    channels.push({
      platform: 'TikTok',
      score: 90,
      reason: `产品视觉吸引力强，适合短视频展示。目标用户 ${audience.age_range} 岁高度活跃`,
      estimated_roi: '3-5x',
      target_audience_fit: 85
    });
  } else if (audience.age_range === '18-30') {
    channels.push({
      platform: 'TikTok',
      score: 70,
      reason: `目标用户年龄段活跃在 TikTok`,
      estimated_roi: '2-3x',
      target_audience_fit: 65
    });
  }
  
  // Instagram（适合时尚、美妆、生活方式）
  if (['beauty', 'fashion', 'lifestyle', 'home'].some(k => categoryLower.includes(k))) {
    channels.push({
      platform: 'Instagram',
      score: 85,
      reason: `${category} 类目在 Instagram 上有大量用户分享和讨论`,
      estimated_roi: '2.5-4x',
      target_audience_fit: 80
    });
  }
  
  // Facebook（适合 30-50 岁、中等价格）
  if (audience.age_range === '30-50' || (price > 50 && price < 150)) {
    channels.push({
      platform: 'Facebook',
      score: 75,
      reason: `目标用户 ${audience.age_range} 岁在 Facebook 活跃度高`,
      estimated_roi: '2-3x',
      target_audience_fit: 70
    });
  }
  
  // Google Ads（适合高客单价、搜索型产品）
  if (price > 100 || ['tech', 'electronic', 'tool'].some(k => categoryLower.includes(k))) {
    channels.push({
      platform: 'Google Ads',
      score: 80,
      reason: `高客单价产品适合搜索广告，用户主动搜索意图强`,
      estimated_roi: '3-6x',
      target_audience_fit: 75
    });
  }
  
  // YouTube（适合教程、评测、高客单价）
  if (price > 80 || ['tech', 'electronic', 'tool'].some(k => categoryLower.includes(k))) {
    channels.push({
      platform: 'YouTube',
      score: 70,
      reason: `用户通过视频评测做购买决策，转化率高`,
      estimated_roi: '2.5-4x',
      target_audience_fit: 65
    });
  }
  
  // 网红带货（适合时尚、美妆、生活方式）
  if (['fashion', 'beauty', 'lifestyle', 'home'].some(k => categoryLower.includes(k))) {
    channels.push({
      platform: 'Influencer Marketing',
      score: 85,
      reason: `${category} 类目网红带货效果好，用户信任度高`,
      estimated_roi: '3-8x',
      target_audience_fit: 85
    });
  }
  
  // Pinterest（适合家居、DIY、女性用户）
  if (['home', 'decor', 'diy', 'craft'].some(k => categoryLower.includes(k)) && audience.gender === 'female') {
    channels.push({
      platform: 'Pinterest',
      score: 75,
      reason: `Pinterest 用户多为女性，喜欢家居装饰和 DIY 内容`,
      estimated_roi: '2-4x',
      target_audience_fit: 75
    });
  }
  
  // Amazon PPC（如果已经在 Amazon 销售）
  channels.push({
    platform: 'Amazon PPC',
    score: 70,
    reason: `Amazon 站内广告，精准触达购物意图用户`,
    estimated_roi: '2-5x',
    target_audience_fit: 80
  });
  
  // 排序并取前 3 个
  channels.sort((a, b) => b.score - a.score);
  const primary_channels = channels.slice(0, 3);
  
  // 内容策略
  const content_strategy: string[] = [];
  
  if (visual_appeal) {
    content_strategy.push('制作高质量产品视频，展示使用场景和效果');
  }
  
  if (price < 50) {
    content_strategy.push('强调性价比和实用性');
  } else if (price > 100) {
    content_strategy.push('突出产品品质和专业性');
  }
  
  if (['beauty', 'fashion'].some(k => categoryLower.includes(k))) {
    content_strategy.push('与网红合作，展示真实使用效果');
  }
  
  if (['tech', 'electronic'].some(k => categoryLower.includes(k))) {
    content_strategy.push('制作产品评测视频，详细展示功能');
  }
  
  content_strategy.push('收集用户好评和案例，建立社会证明');
  content_strategy.push('A/B 测试不同广告创意，持续优化');
  
  // 预算分配
  const budget_allocation = primary_channels.map((channel, index) => {
    const percentages = [50, 30, 20];
    return {
      platform: channel.platform,
      percentage: percentages[index]
    };
  });
  
  // KPI 目标
  const kpi_targets = [
    { metric: 'CTR (点击率)', target: '2-4%' },
    { metric: '转化率', target: '3-5%' },
    { metric: 'ROAS (广告回报率)', target: '3x+' },
    { metric: 'CPA (获客成本)', target: '< $15' }
  ];
  
  return {
    primary_channels,
    content_strategy,
    budget_allocation,
    kpi_targets
  };
}
