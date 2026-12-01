'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';

const MOCK_INFLUENCERS = [
  {
    id: 'inf-001', name: 'Lily Chen', platform: 'tiktok',
    followers: 45200, avgViews: 120000, engagementRate: 8.5,
    categories: ['美妆', '护肤', '生活方式'], location: 'Los Angeles',
    avgPrice: 800, rating: 4.8, verified: true, totalCampaigns: 23,
  },
  {
    id: 'inf-002', name: 'TechMike', platform: 'youtube',
    followers: 38500, avgViews: 85000, engagementRate: 6.2,
    categories: ['电子产品', '数码', '科技'], location: 'San Francisco',
    avgPrice: 1200, rating: 4.6, verified: true, totalCampaigns: 18,
  },
  {
    id: 'inf-003', name: '居家好物分享', platform: 'xiaohongshu',
    followers: 28000, avgViews: 45000, engagementRate: 12.3,
    categories: ['家居', '厨房', '收纳'], location: 'Shanghai',
    avgPrice: 500, rating: 4.9, verified: true, totalCampaigns: 35,
  },
  {
    id: 'inf-004', name: 'FitnessWithSarah', platform: 'instagram',
    followers: 52000, avgViews: 30000, engagementRate: 7.8,
    categories: ['健身', '健康', '运动装备'], location: 'Miami',
    avgPrice: 1000, rating: 4.7, verified: true, totalCampaigns: 28,
  },
  {
    id: 'inf-005', name: 'PetLifeDaily', platform: 'tiktok',
    followers: 67000, avgViews: 200000, engagementRate: 9.1,
    categories: ['宠物', '动物', '宠物用品'], location: 'Austin',
    avgPrice: 1500, rating: 4.9, verified: true, totalCampaigns: 15,
  },
  {
    id: 'inf-006', name: 'FashionByMia', platform: 'instagram',
    followers: 41000, avgViews: 25000, engagementRate: 6.8,
    categories: ['时尚', '配饰', '生活方式'], location: 'New York',
    avgPrice: 900, rating: 4.5, verified: false, totalCampaigns: 12,
  },
];

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: 'bg-black text-white',
  instagram: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white',
  youtube: 'bg-red-600 text-white',
  xiaohongshu: 'bg-red-500 text-white',
};

const PLATFORM_NAMES: Record<string, { zh: string; en: string }> = {
  tiktok: { zh: 'TikTok', en: 'TikTok' },
  instagram: { zh: 'Instagram', en: 'Instagram' },
  youtube: { zh: 'YouTube', en: 'YouTube' },
  xiaohongshu: { zh: '小红书', en: 'RED' },
};

export default function InfluencersPage() {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = MOCK_INFLUENCERS.filter(inf => {
    if (filter !== 'all' && inf.platform !== filter) return false;
    if (search && !inf.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {lang === 'zh' ? '🎯 网红匹配中心' : '🎯 Influencer Match Center'}
            </h1>
            <p className="text-gray-500 mt-1">
              {lang === 'zh' 
                ? '找到最适合推广你产品的 KOC 网红' 
                : 'Find the best KOC influencers for your products'}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/influencers/register"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >
              {lang === 'zh' ? '我是网红，加入' : "I'm an Influencer, Join"}
            </Link>
            <button className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg text-sm">
              {lang === 'zh' ? '发起网红合作' : 'Start Campaign'}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-blue-600">3,420+</div>
            <div className="text-sm text-gray-500">{lang === 'zh' ? '注册 KOC' : 'Registered KOCs'}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-green-600">$420K+</div>
            <div className="text-sm text-gray-500">{lang === 'zh' ? '网红总收入' : 'Total Revenue'}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-purple-600">1,856</div>
            <div className="text-sm text-gray-500">{lang === 'zh' ? '成功匹配' : 'Successful Matches'}</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-orange-600">7.8%</div>
            <div className="text-sm text-gray-500">{lang === 'zh' ? '平均互动率' : 'Avg Engagement'}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              placeholder={lang === 'zh' ? '🔍 搜索网红名称...' : '🔍 Search influencer name...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              {[
                { id: 'all', label: lang === 'zh' ? '全部' : 'All' },
                { id: 'tiktok', label: 'TikTok' },
                { id: 'instagram', label: 'Instagram' },
                { id: 'youtube', label: 'YouTube' },
                { id: 'xiaohongshu', label: lang === 'zh' ? '小红书' : 'RED' },
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => setFilter(p.id)}
                  className={`px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${
                    filter === p.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Influencer Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(inf => (
            <div key={inf.id} className="bg-white rounded-lg shadow p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                    {inf.name[0]}
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-gray-900">{inf.name}</span>
                      {inf.verified && <span className="text-blue-500 text-sm">✓</span>}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${PLATFORM_COLORS[inf.platform]}`}>
                      {PLATFORM_NAMES[inf.platform][lang]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                <div>
                  <div className="font-bold text-gray-900">{(inf.followers / 1000).toFixed(1)}K</div>
                  <div className="text-xs text-gray-500">{lang === 'zh' ? '粉丝' : 'Followers'}</div>
                </div>
                <div>
                  <div className="font-bold text-green-600">{inf.engagementRate}%</div>
                  <div className="text-xs text-gray-500">{lang === 'zh' ? '互动率' : 'Engagement'}</div>
                </div>
                <div>
                  <div className="font-bold text-gray-900">${inf.avgPrice}</div>
                  <div className="text-xs text-gray-500">{lang === 'zh' ? '报价' : 'Price'}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1 mb-3">
                {inf.categories.map(cat => (
                  <span key={cat} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {cat}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t">
                <div className="flex items-center gap-1">
                  <span className="text-yellow-500">★</span>
                  <span className="text-sm font-medium">{inf.rating}</span>
                  <span className="text-xs text-gray-400">({inf.totalCampaigns} {lang === 'zh' ? '次合作' : 'campaigns'})</span>
                </div>
                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  {lang === 'zh' ? '查看详情 →' : 'View Details →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
