/**
 * 用户飞轮系统 - 网络效应的核心
 * 
 * 飞轮逻辑：
 * 1. 用户验证产品 → 获得价值
 * 2. 用户分享成功案例 → 吸引新用户
 * 3. 新用户注册使用 → 产生更多数据
 * 4. 数据越多，预测越准 → 更多用户来使用
 * 5. 形成社区效应 → 用户之间互相推荐
 */

import { getDB } from '@/lib/db/mock';

export interface UserAchievement {
  id: string;
  userId: string;
  type: 'first_validation' | 'first_success' | 'power_user' | 'community_leader';
  title: string;
  description: string;
  icon: string;
  earnedAt: Date;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  type: 'success_story' | 'product_review' | 'tip' | 'question';
  title: string;
  content: string;
  productName?: string;
  verdict?: 'GREENLIGHT' | 'GO' | 'FIX' | 'KILL';
  likes: number;
  comments: number;
  createdAt: Date;
}

export interface UserReferral {
  id: string;
  referrerId: string;
  referredId: string;
  creditsEarned: number;
  createdAt: Date;
}

const ACHIEVEMENTS_KEY = 'vk_achievements';
const COMMUNITY_KEY = 'vk_community';
const REFERRALS_KEY = 'vk_referrals';

export function getAchievements(): UserAchievement[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(ACHIEVEMENTS_KEY);
  return data ? JSON.parse(data) : [];
}

export function getAchievementsByUserId(userId: string): UserAchievement[] {
  return getAchievements().filter(a => a.userId === userId);
}

export function saveAchievement(achievement: UserAchievement): void {
  if (typeof window === 'undefined') return;
  const achievements = getAchievements();
  achievements.push(achievement);
  localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
}

export function checkAndAwardAchievements(userId: string): UserAchievement[] {
  const newAchievements: UserAchievement[] = [];
  const existing = getAchievementsByUserId(userId);
  
  // 第一次验证
  if (!existing.find(a => a.type === 'first_validation')) {
    const reports = getDB().reports.filter(r => r.userId === userId);
    if (reports.length > 0) {
      const achievement: UserAchievement = {
        id: `ach_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        userId,
        type: 'first_validation',
        title: '初体验',
        description: '完成第一次产品验证',
        icon: '🎯',
        earnedAt: new Date(),
      };
      saveAchievement(achievement);
      newAchievements.push(achievement);
    }
  }
  
  // 第一次成功
  if (!existing.find((a: any) => a.type === 'first_success')) {
    const outcomes = getDB().outcomes?.filter((o: any) => o.userId === userId && o.status === 'completed') || [];
    const successOutcome = outcomes.find((o: any) => o.actualData?.days90 && o.actualData.days90.profit > 0);
    if (successOutcome) {
      const achievement: UserAchievement = {
        id: `ach_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        userId,
        type: 'first_success',
        title: '首战告捷',
        description: '第一个验证产品成功盈利',
        icon: '🏆',
        earnedAt: new Date(),
      };
      saveAchievement(achievement);
      newAchievements.push(achievement);
    }
  }
  
  // 高级用户
  if (!existing.find(a => a.type === 'power_user')) {
    const reports = getDB().reports.filter(r => r.userId === userId);
    if (reports.length >= 20) {
      const achievement: UserAchievement = {
        id: `ach_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        userId,
        type: 'power_user',
        title: '验证专家',
        description: '完成 20 次产品验证',
        icon: '⭐',
        earnedAt: new Date(),
      };
      saveAchievement(achievement);
      newAchievements.push(achievement);
    }
  }
  
  // 社区领袖
  if (!existing.find((a: any) => a.type === 'community_leader')) {
    const referrals = getDB().referrals?.filter((r: any) => r.referrerId === userId) || [];
    if (referrals.length >= 10) {
      const achievement: UserAchievement = {
        id: `ach_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        userId,
        type: 'community_leader',
        title: '社区领袖',
        description: '邀请 10 位好友加入',
        icon: '👑',
        earnedAt: new Date(),
      };
      saveAchievement(achievement);
      newAchievements.push(achievement);
    }
  }
  
  return newAchievements;
}

export function getCommunityPosts(): CommunityPost[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(COMMUNITY_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveCommunityPost(post: CommunityPost): void {
  if (typeof window === 'undefined') return;
  const posts = getCommunityPosts();
  posts.unshift(post);
  localStorage.setItem(COMMUNITY_KEY, JSON.stringify(posts));
}

export function likePost(postId: string): void {
  if (typeof window === 'undefined') return;
  const posts = getCommunityPosts();
  const post = posts.find(p => p.id === postId);
  if (post) {
    post.likes++;
    localStorage.setItem(COMMUNITY_KEY, JSON.stringify(posts));
  }
}

export function getReferrals(): UserReferral[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(REFERRALS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveReferral(referral: UserReferral): void {
  if (typeof window === 'undefined') return;
  const referrals = getReferrals();
  referrals.push(referral);
  localStorage.setItem(REFERRALS_KEY, JSON.stringify(referrals));
}

export function getReferralCount(userId: string): number {
  return getReferrals().filter(r => r.referrerId === userId).length;
}

export function getTopPerformers(limit: number = 10): Array<{
  userId: string;
  userName: string;
  validationsCount: number;
  successRate: number;
  totalProfit: number;
}> {
  const db = getDB();
  const users = db.users;
  
  const performers = users.map((user: any) => {
    const reports = db.reports.filter((r: any) => r.userId === user.id);
    const outcomes = db.outcomes?.filter((o: any) => o.userId === user.id && o.status === 'completed') || [];
    const successfulOutcomes = outcomes.filter((o: any) => o.actualData?.days90 && o.actualData.days90.profit > 0);
    const totalProfit = outcomes.reduce((sum: number, o: any) => sum + (o.actualData?.days90?.profit || 0), 0);
    
    return {
      userId: user.id,
      userName: user.name,
      validationsCount: reports.length,
      successRate: outcomes.length > 0 ? (successfulOutcomes.length / outcomes.length) * 100 : 0,
      totalProfit,
    };
  });
  
  return performers
    .filter(p => p.validationsCount > 0)
    .sort((a, b) => b.totalProfit - a.totalProfit)
    .slice(0, limit);
}
