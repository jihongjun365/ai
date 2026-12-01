'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function InfluencerMarketplacePage() {
  const [filter, setFilter] = useState({
    platform: 'all',
    category: 'all',
    priceRange: 'all',
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Mock influencer data
  const influencers = [
    {
      id: 'inf-001',
      name: 'Lily Chen',
      avatar: '👩',
      platform: 'tiktok',
      followers: 45200,
      avgViews: 120000,
      engagementRate: 8.5,
      categories: ['beauty', 'skincare', 'lifestyle'],
      location: 'Los Angeles',
      languages: ['English', 'Chinese'],
      avgPrice: 800,
      rating: 4.8,
      verified: true,
      recentVideos: [
        { title: 'My Morning Skincare Routine', views: 250000, likes: 18000 },
        { title: 'Budget Beauty Finds Under $20', views: 180000, likes: 12000 },
        { title: 'K-Beauty vs J-Beauty Comparison', views: 150000, likes: 10000 },
      ],
      tags: ['skincare', 'beauty', 'budget-friendly', 'asian-beauty'],
    },
    {
      id: 'inf-002',
      name: 'TechMike',
      avatar: '👨',
      platform: 'youtube',
      followers: 38500,
      avgViews: 85000,
      engagementRate: 6.2,
      categories: ['electronics', 'gadgets', 'tech'],
      location: 'San Francisco',
      languages: ['English'],
      avgPrice: 1200,
      rating: 4.6,
      verified: true,
      recentVideos: [
        { title: 'Best Budget Earbuds 2024', views: 120000, likes: 8000 },
        { title: 'Smart Home Gadgets Under $50', views: 95000, likes: 6000 },
        { title: 'Amazon vs AliExpress Tech', views: 110000, likes: 7000 },
      ],
      tags: ['tech', 'gadgets', 'review', 'budget', 'amazon-finds'],
    },
    {
      id: 'inf-003',
      name: '居家好物分享',
      avatar: '🏠',
      platform: 'xiaohongshu',
      followers: 28000,
      avgViews: 45000,
      engagementRate: 12.3,
      categories: ['home', 'kitchen', 'organization'],
      location: 'Shanghai',
      languages: ['Chinese', 'English'],
      avgPrice: 500,
      rating: 4.9,
      verified: true,
      recentVideos: [
        { title: '小户型收纳神器推荐', views: 80000, likes: 12000 },
        { title: '厨房好物合集｜提升幸福感', views: 65000, likes: 9000 },
        { title: '租房改造｜500元大变身', views: 95000, likes: 15000 },
      ],
      tags: ['home', 'organization', 'kitchen', 'rental', 'aesthetic'],
    },
    {
      id: 'inf-004',
      name: 'FitnessWithSarah',
      avatar: '💪',
      platform: 'instagram',
      followers: 52000,
      avgViews: 30000,
      engagementRate: 7.8,
      categories: ['fitness', 'health', 'sportswear'],
      location: 'Miami',
      languages: ['English', 'Spanish'],
      avgPrice: 1000,
      rating: 4.7,
      verified: true,
      recentVideos: [
        { title: 'Home Workout No Equipment', views: 45000, likes: 5000 },
        { title: 'Best Yoga Mats 2024', views: 38000, likes: 4200 },
        { title: 'My Fitness Supplements', views: 52000, likes: 6000 },
      ],
      tags: ['fitness', 'yoga', 'health', 'workout', 'supplements'],
    },
    {
      id: 'inf-005',
      name: 'PetLifeDaily',
      avatar: '🐕',
      platform: 'tiktok',
      followers: 67000,
      avgViews: 200000,
      engagementRate: 9.1,
      categories: ['pets', 'animals', 'pet-products'],
      location: 'Austin',
      languages: ['English'],
      avgPrice: 1500,
      rating: 4.9,
      verified: true,
      recentVideos: [
        { title: 'My Dog\'s Favorite Toys', views: 350000, likes: 28000 },
        { title: 'Cat Products You Need', views: 280000, likes: 22000 },
        { title: 'Pet Grooming Hacks', views: 220000, likes: 18000 },
      ],
      tags: ['pets', 'dogs', 'cats', 'pet-care', 'viral'],
    },
    {
      id: 'inf-006',
      name: 'FashionByMia',
      avatar: '👗',
      platform: 'instagram',
      followers: 41000,
      avgViews: 25000,
      engagementRate: 6.8,
      categories: ['fashion', 'accessories', 'lifestyle'],
      location: 'New York',
      languages: ['English', 'French'],
      avgPrice: 900,
      rating: 4.5,
      verified: false,
      recentVideos: [
        { title: 'Summer Outfit Ideas', views: 35000, likes: 4000 },
        { title: 'Affordable Jewelry Finds', views: 28000, likes: 3200 },
        { title: 'Capsule Wardrobe Guide', views: 32000, likes: 3800 },
      ],
      tags: ['fashion', 'accessories', 'affordable', 'style', 'ootd'],
    },
  ];

  const platformColors: Record<string, string> = {
    tiktok: 'bg-black text-white',
    instagram: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white',
    youtube: 'bg-red-600 text-white',
    xiaohongshu: 'bg-red-500 text-white',
  };

  const platformNames: Record<string, string> = {
    tiktok: 'TikTok',
    instagram: 'Instagram',
    youtube: 'YouTube',
    xiaohongshu: '小红书',
  };

  const filtered = influencers.filter(inf => {
    if (filter.platform !== 'all' && inf.platform !== filter.platform) return false;
    if (searchQuery && !inf.name.toLowerCase().includes(searchQuery.toLowerCase()) && !inf.tags.some(t => t.includes(searchQuery.toLowerCase()))) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">🎯 网红匹配中心</h1>
              <p className="text-sm text-gray-600">找到最适合推广你产品的 KOC 网红</p>
            </div>
            <div className="flex gap-3">
              <Link
                href="/influencers/register"
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700"
              >
                我是网红，加入
              </Link>
              <Link
                href="/dashboard/campaign"
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg text-sm font-medium hover:opacity-90"
              >
                发布产品，匹配网红
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-blue-600">3,420+</div>
            <div className="text-sm text-gray-500">注册 KOC 网红</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-green-600">$420K+</div>
            <div className="text-sm text-gray-500">网红总收入</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-purple-600">1,856</div>
            <div className="text-sm text-gray-500">成功匹配</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-orange-600">7.8%</div>
            <div className="text-sm text-gray-500">平均互动率</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="🔍 搜索网红名称、标签..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              <select
                value={filter.platform}
                onChange={(e) => setFilter({...filter, platform: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">全部平台</option>
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="xiaohongshu">小红书</option>
              </select>
              <select
                value={filter.category}
                onChange={(e) => setFilter({...filter, category: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">全部类目</option>
                <option value="beauty">美妆护肤</option>
                <option value="electronics">电子产品</option>
                <option value="home">家居厨房</option>
                <option value="fashion">时尚配饰</option>
                <option value="fitness">健身运动</option>
                <option value="pets">宠物用品</option>
              </select>
              <select
                value={filter.priceRange}
                onChange={(e) => setFilter({...filter, priceRange: e.target.value})}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">全部价格</option>
                <option value="low">$0 - $500</option>
                <option value="mid">$500 - $1000</option>
                <option value="high">$1000+</option>
              </select>
            </div>
          </div>
        </div>

        {/* Influencer Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(inf => (
            <div key={inf.id} className="bg-white rounded-xl shadow hover:shadow-lg transition-shadow overflow-hidden">
              {/* Header */}
              <div className="p-5 border-b">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-2xl">
                      {inf.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-gray-900">{inf.name}</span>
                        {inf.verified && <span className="text-blue-500 text-sm">✓</span>}
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${platformColors[inf.platform]}`}>
                        {platformNames[inf.platform]}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="font-bold text-gray-900">{(inf.followers / 1000).toFixed(1)}K</div>
                    <div className="text-xs text-gray-500">粉丝</div>
                  </div>
                  <div>
                    <div className="font-bold text-green-600">{inf.engagementRate}%</div>
                    <div className="text-xs text-gray-500">互动率</div>
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">${inf.avgPrice}</div>
                    <div className="text-xs text-gray-500">报价</div>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-5">
                <div className="flex flex-wrap gap-1 mb-3">
                  {inf.tags.slice(0, 4).map(tag => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="text-xs text-gray-500 mb-3">
                  <div className="flex items-center gap-1 mb-1">
                    <span>📍 {inf.location}</span>
                    <span>•</span>
                    <span>🌐 {inf.languages.join(', ')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span>⭐ {inf.rating}/5</span>
                    <span>•</span>
                    <span>平均播放 {(inf.avgViews / 1000).toFixed(0)}K</span>
                  </div>
                </div>

                {/* Recent Videos Preview */}
                <div className="space-y-2 mb-4">
                  <div className="text-xs font-medium text-gray-700">近期作品：</div>
                  {inf.recentVideos.slice(0, 2).map((video, idx) => (
                    <div key={idx} className="text-xs text-gray-600 flex items-center justify-between">
                      <span className="truncate flex-1">{video.title}</span>
                      <span className="text-gray-400 ml-2">{(video.views / 1000).toFixed(0)}K</span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button className="flex-1 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">
                    查看详情
                  </button>
                  <button className="flex-1 py-2 border border-purple-600 text-purple-600 rounded-lg text-sm font-medium hover:bg-purple-50">
                    邀请合作
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">没有找到匹配的网红</h3>
            <p className="text-gray-600">尝试调整筛选条件或搜索关键词</p>
          </div>
        )}
      </div>
    </div>
  );
}
