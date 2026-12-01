'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getInfluencers, matchInfluencers, type Influencer, type ProductListing } from '@/lib/influencer/system';

export default function MarketplacePage() {
  const [tab, setTab] = useState<'products' | 'influencers'>('products');
  const [products, setProducts] = useState<ProductListing[]>([]);
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [filter, setFilter] = useState({ category: '', platform: '', tier: '' });

  useEffect(() => {
    // 加载示例数据
    const demoProducts: ProductListing[] = [
      {
        id: 'prod_1',
        sellerId: 'seller_1',
        productName: '便携式搅拌杯 Pro',
        description: 'USB充电，600ml容量，一键搅拌，适合蛋白粉、咖啡、奶昔',
        images: [],
        category: '厨房用品',
        price: 39.99,
        cost: 12.50,
        margin: 68.7,
        validationScore: 82,
        verdict: 'GREENLIGHT',
        targetPlatforms: ['tiktok', 'instagram'],
        targetNiches: ['kitchen', 'fitness', 'lifestyle'],
        targetFollowers: 'micro',
        budget: 500,
        commissionRate: 15,
        freeProductProvided: true,
        status: 'published',
        applicationsCount: 12,
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
      },
      {
        id: 'prod_2',
        sellerId: 'seller_2',
        productName: '智能LED化妆镜',
        description: '3色光源，10级亮度调节，USB充电，带收纳功能',
        images: [],
        category: '美妆护肤',
        price: 49.99,
        cost: 15.00,
        margin: 70.0,
        validationScore: 78,
        verdict: 'GO',
        targetPlatforms: ['instagram', 'youtube'],
        targetNiches: ['beauty', 'lifestyle'],
        targetFollowers: 'mid',
        budget: 1000,
        commissionRate: 20,
        freeProductProvided: true,
        status: 'published',
        applicationsCount: 8,
        createdAt: new Date('2024-01-20'),
        updatedAt: new Date('2024-01-20'),
      },
    ];

    const demoInfluencers: Influencer[] = [
      {
        id: 'inf_1',
        userId: 'user_1',
        name: 'Sarah Lifestyle',
        bio: '生活方式博主，专注家居厨房好物分享',
        platforms: [
          { platform: 'tiktok', username: '@sarahlife', followers: 45000, avgViews: 8000, engagementRate: 12 },
          { platform: 'instagram', username: '@sarah.life', followers: 28000, engagementRate: 8 },
        ],
        niches: ['kitchen', 'lifestyle', 'home'],
        contentTypes: ['review', 'unboxing', 'tutorial'],
        languages: ['en'],
        pricing: { video30s: 150, video60s: 250, livestream: 500, commission: 15 },
        stats: {
          totalProjects: 45,
          completedProjects: 42,
          avgRating: 4.8,
          totalSales: 125000,
          conversionRate: 4.2,
        },
        status: 'active',
        verified: true,
        featured: true,
        createdAt: new Date('2023-06-01'),
        updatedAt: new Date('2024-01-25'),
      },
      {
        id: 'inf_2',
        userId: 'user_2',
        name: 'Beauty Mike',
        bio: '美妆测评博主，真实测评，不恰烂钱',
        platforms: [
          { platform: 'youtube', username: '@beautymike', followers: 180000, avgViews: 35000, engagementRate: 9 },
          { platform: 'tiktok', username: '@mikebeauty', followers: 95000, engagementRate: 11 },
        ],
        niches: ['beauty', 'skincare', 'lifestyle'],
        contentTypes: ['review', 'comparison', 'tutorial'],
        languages: ['en', 'es'],
        pricing: { video60s: 800, livestream: 2000, commission: 20 },
        stats: {
          totalProjects: 120,
          completedProjects: 115,
          avgRating: 4.9,
          totalSales: 580000,
          conversionRate: 6.5,
        },
        status: 'active',
        verified: true,
        featured: true,
        createdAt: new Date('2023-03-15'),
        updatedAt: new Date('2024-01-28'),
      },
    ];

    setProducts(demoProducts);
    setInfluencers(demoInfluencers);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VK</span>
            </div>
            <span className="font-bold text-lg text-brand-900">VerifyKit</span>
            <span className="text-sm text-gray-500 ml-2">Marketplace</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
              Dashboard
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
            >
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-2xl p-8 text-white mb-8">
          <h1 className="text-4xl font-bold mb-3">🎯 网红带货 Marketplace</h1>
          <p className="text-xl opacity-90 mb-6">
            验证过的产品 × 精准的网红 = 确定性的销售
          </p>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <div className="text-3xl font-bold mb-1">2,500+</div>
              <div className="text-sm opacity-80">活跃网红</div>
            </div>
            <div>
              <div className="text-3xl font-bold mb-1">$1.2M</div>
              <div className="text-sm opacity-80">累计带货金额</div>
            </div>
            <div>
              <div className="text-3xl font-bold mb-1">4.8/5</div>
              <div className="text-sm opacity-80">平均评分</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab('products')}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              tab === 'products'
                ? 'bg-brand-900 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            📦 待推产品 ({products.length})
          </button>
          <button
            onClick={() => setTab('influencers')}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              tab === 'influencers'
                ? 'bg-brand-900 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            🌟 网红创作者 ({influencers.length})
          </button>
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          <div className="space-y-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-gray-200 p-6 hover:border-brand-300 hover:shadow-lg transition-all"
              >
                <div className="flex gap-6">
                  <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center text-4xl">
                    📦
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1">
                          {product.productName}
                        </h3>
                        <p className="text-sm text-gray-600">{product.description}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          product.verdict === 'GREENLIGHT' ? 'bg-emerald-100 text-emerald-800' :
                          product.verdict === 'GO' ? 'bg-blue-100 text-blue-800' :
                          product.verdict === 'FIX' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {product.verdict} · {product.validationScore}分
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-4 my-4">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">售价</div>
                        <div className="font-bold text-gray-900">${product.price}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">利润率</div>
                        <div className="font-bold text-emerald-600">{product.margin}%</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">预算</div>
                        <div className="font-bold text-gray-900">${product.budget}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">佣金</div>
                        <div className="font-bold text-brand-600">{product.commissionRate}%</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-xs text-gray-500">目标平台:</span>
                      {product.targetPlatforms.map((p) => (
                        <span key={p} className="px-2 py-1 bg-gray-100 rounded text-xs">
                          {p}
                        </span>
                      ))}
                      {product.freeProductProvided && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                          ✓ 免费提供样品
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">
                        {product.applicationsCount} 位网红已申请
                      </span>
                      <div className="flex gap-2">
                        <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                          查看详情
                        </button>
                        <button className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800">
                          立即申请
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Influencers Tab */}
        {tab === 'influencers' && (
          <div className="grid md:grid-cols-2 gap-4">
            {influencers.map((inf) => (
              <div
                key={inf.id}
                className="bg-white rounded-xl border border-gray-200 p-6 hover:border-brand-300 hover:shadow-lg transition-all"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-brand-400 to-brand-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {inf.name[0]}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-gray-900">{inf.name}</h3>
                      {inf.verified && <span className="text-blue-500">✓</span>}
                      {inf.featured && <span className="text-amber-500">⭐</span>}
                    </div>
                    <p className="text-sm text-gray-600">{inf.bio}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {inf.platforms.map((p, idx) => (
                    <div key={idx} className="bg-gray-50 rounded-lg p-3">
                      <div className="text-xs text-gray-500 mb-1 capitalize">{p.platform}</div>
                      <div className="font-bold text-gray-900">
                        {p.followers >= 1000000
                          ? `${(p.followers / 1000000).toFixed(1)}M`
                          : p.followers >= 1000
                          ? `${(p.followers / 1000).toFixed(1)}K`
                          : p.followers}
                      </div>
                      <div className="text-xs text-gray-500">
                        互动率 {p.engagementRate}%
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-gray-900">{inf.stats.avgRating}</div>
                    <div className="text-xs text-gray-500">评分</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-gray-900">{inf.stats.completedProjects}</div>
                    <div className="text-xs text-gray-500">完成项目</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-emerald-600">{inf.stats.conversionRate}%</div>
                    <div className="text-xs text-gray-500">转化率</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {inf.niches.slice(0, 4).map((niche) => (
                    <span key={niche} className="px-2 py-1 bg-brand-50 text-brand-700 rounded text-xs">
                      {niche}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div>
                    <div className="text-xs text-gray-500">报价</div>
                    <div className="font-bold text-gray-900">
                      ${inf.pricing.video60s || inf.pricing.video30s || '协商'}
                      {inf.pricing.commission && (
                        <span className="text-sm text-gray-500 ml-2">
                          + {inf.pricing.commission}% 佣金
                        </span>
                      )}
                    </div>
                  </div>
                  <button className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800">
                    查看详情
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
