/**
 * 分享计划/Affiliate 系统
 * 
 * 核心逻辑：
 * - 用户分享平台给新用户
 * - 获得 25% 持续佣金（类似 Evaly）
 * - 每邀请 5 人注册 = 解锁 3 次免费验证
 */

export interface AffiliateLink {
  id: string;
  userId: string;
  code: string;
  createdAt: Date;
  totalClicks: number;
  totalSignups: number;
  totalEarnings: number;
}

export interface AffiliateCommission {
  id: string;
  affiliateId: string;
  referredUserId: string;
  amount: number;
  type: 'signup_bonus' | 'subscription' | 'marketplace';
  createdAt: Date;
  status: 'pending' | 'paid';
}

export const AFFILIATE_COMMISSION_RATE = 0.25;
export const SIGNUP_BONUS_CREDITS = 3;
export const SIGNUP_THRESHOLD = 5;

const LINKS_KEY = 'vk_affiliate_links';
const COMMISSIONS_KEY = 'vk_affiliate_commissions';

function getLinks(): AffiliateLink[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(LINKS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveLinks(links: AffiliateLink[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LINKS_KEY, JSON.stringify(links));
}

function getCommissions(): AffiliateCommission[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(COMMISSIONS_KEY);
  return data ? JSON.parse(data) : [];
}

function saveCommissions(commissions: AffiliateCommission[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(COMMISSIONS_KEY, JSON.stringify(commissions));
}

/**
 * 生成用户专属邀请码
 */
export function generateAffiliateCode(userId: string): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `VK-${userId.substring(0, 6)}-${timestamp}-${random}`.toUpperCase();
}

/**
 * 创建邀请链接
 */
export function createAffiliateLink(userId: string): AffiliateLink {
  const links = getLinks();
  const existing = links.find(link => link.userId === userId);
  if (existing) return existing;

  const link: AffiliateLink = {
    id: `aff_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    userId,
    code: generateAffiliateCode(userId),
    createdAt: new Date(),
    totalClicks: 0,
    totalSignups: 0,
    totalEarnings: 0,
  };

  links.push(link);
  saveLinks(links);
  return link;
}

/**
 * 获取用户邀请链接
 */
export function getAffiliateLink(userId: string): AffiliateLink | null {
  return getLinks().find(link => link.userId === userId) || null;
}

/**
 * 记录邀请点击
 */
export function trackAffiliateClick(code: string): void {
  const links = getLinks();
  const link = links.find(l => l.code === code);
  if (link) {
    link.totalClicks++;
    saveLinks(links);
  }
}

/**
 * 处理新注册用户（通过邀请码）
 */
export function processAffiliateSignup(
  newUserId: string,
  affiliateCode: string
): { success: boolean; commission?: AffiliateCommission } {
  const links = getLinks();
  const link = links.find(l => l.code === affiliateCode);
  
  if (!link) {
    return { success: false };
  }

  if (link.userId === newUserId) {
    return { success: false };
  }

  const commissions = getCommissions();
  const existing = commissions.find(c => c.referredUserId === newUserId);
  if (existing) {
    return { success: false };
  }

  link.totalSignups++;

  const commissionAmount = 29 * AFFILIATE_COMMISSION_RATE;

  const commission: AffiliateCommission = {
    id: `comm_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    affiliateId: link.userId,
    referredUserId: newUserId,
    amount: commissionAmount,
    type: 'signup_bonus',
    createdAt: new Date(),
    status: 'pending',
  };

  commissions.push(commission);
  saveCommissions(commissions);

  link.totalEarnings += commissionAmount;
  saveLinks(links);

  return { success: true, commission };
}

/**
 * 获取用户邀请统计
 */
export function getAffiliateStats(userId: string) {
  const link = getAffiliateLink(userId);
  const commissions = getCommissions().filter(c => c.affiliateId === userId);
  
  const pendingCommissions = commissions.filter(c => c.status === 'pending');
  const paidCommissions = commissions.filter(c => c.status === 'paid');

  return {
    link,
    totalSignups: link?.totalSignups || 0,
    totalClicks: link?.totalClicks || 0,
    totalEarnings: link?.totalEarnings || 0,
    pendingAmount: pendingCommissions.reduce((sum, c) => sum + c.amount, 0),
    paidAmount: paidCommissions.reduce((sum, c) => sum + c.amount, 0),
    commissions,
  };
}

/**
 * 生成邀请链接 URL
 */
export function getAffiliateUrl(code: string): string {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://verifykit.com';
  return `${baseUrl}/register?ref=${code}`;
}

/**
 * 分享文案生成
 */
export function generateShareText(code: string, stats: { totalSignups: number; totalEarnings: number }): string {
  return `
🚀 我在用 VerifyKit 做跨境电商选品验证，AI 帮你判断产品能不能卖，还能连接网红带货！

✅ 13 维度评分系统
✅ 6 大视频引擎自动生成广告
✅ 网红 Marketplace 直接对接带货
✅ 已经有 ${stats.totalSignups} 人通过我加入

👉 用我的链接注册，我们一起赚钱：
${getAffiliateUrl(code)}

💰 我已经赚了 $${stats.totalEarnings.toFixed(2)} 佣金
  `.trim();
}
