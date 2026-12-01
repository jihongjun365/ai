'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function VerifyPageContent() {
  const searchParams = useSearchParams();
  const [productName, setProductName] = useState(searchParams.get('productName') || '');
  const [targetPrice, setTargetPrice] = useState(searchParams.get('targetPrice') || '');
  const [costPrice, setCostPrice] = useState(searchParams.get('costPrice') || '');
  const [platform, setPlatform] = useState('amazon');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleVerify = async () => {
    if (!productName || !targetPrice || !costPrice) {
      alert('请填写完整信息');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName,
          targetPrice: parseFloat(targetPrice),
          costPrice: parseFloat(costPrice),
          platform,
          businessModel: platform === 'amazon' ? 'amazon_fba' : 'dropshipping',
          capitalLevel: 'moderate',
          riskTolerance: 'medium',
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch (error) {
      console.error(error);
      alert('验证失败，请重试');
    }
    setLoading(false);
  };

  // 计算利润
  const profit = parseFloat(targetPrice) - parseFloat(costPrice);
  const margin = parseFloat(targetPrice) > 0 ? (profit / parseFloat(targetPrice) * 100).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">💰</span>
            </div>
            <span className="font-bold text-xl text-gray-900">VerifyKit</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">登录</Link>
            <Link href="/register" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700">
              免费注册
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-12">
        {/* Input Section */}
        <div className="bg-white rounded-2xl border border-gray-200 p-8 mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">💰 这个产品能赚钱吗？</h1>
          <p className="text-gray-600 mb-6">30 秒告诉你答案</p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">产品名称</label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="例如：便携式搅拌杯"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">售价 ($)</label>
                <input
                  type="number"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="29.99"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">成本 ($)</label>
                <input
                  type="number"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="8.50"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            {/* 实时利润预览 */}
            {targetPrice && costPrice && parseFloat(targetPrice) > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-emerald-700">预估利润：</span>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-emerald-600">${profit.toFixed(2)}</span>
                    <span className="text-sm text-emerald-600 ml-2">({margin}%)</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">在哪卖？</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'amazon', label: 'Amazon', icon: '🛒' },
                  { value: 'tiktok', label: 'TikTok Shop', icon: '🎵' },
                  { value: 'shopify', label: 'Shopify', icon: '🛍️' },
                ].map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setPlatform(p.value)}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                      platform === p.value
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-xl block mb-1">{p.icon}</span>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleVerify}
              disabled={loading}
              className="w-full py-4 bg-emerald-600 text-white rounded-lg text-lg font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  正在抓取真实市场数据...
                </span>
              ) : '🚀 立即验证（免费）'}
            </button>
          </div>
        </div>

        {/* Result Section */}
        {result && (
          <div className="bg-white rounded-2xl border-2 border-emerald-200 p-8">
            {/* Data Source Badge */}
            {result.market_data?.data_source && (
              <div className="mb-4 flex items-center justify-center gap-2">
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                  {result.market_data.data_source === 'amazon' ? '🛒 数据来源: Amazon 实时数据' :
                   result.market_data.data_source === 'tiktok' ? '🎵 数据来源: TikTok Shop 实时数据' :
                   '📊 数据来源: 市场估算'}
                </span>
                {result.market_data.scraped_at && (
                  <span className="text-xs text-gray-500">
                    更新于 {new Date(result.market_data.scraped_at).toLocaleString('zh-CN')}
                  </span>
                )}
              </div>
            )}

            {/* Verdict */}
            <div className="text-center mb-8">
              <div className={`inline-block px-6 py-3 rounded-full text-2xl font-bold mb-4 ${
                result.scoring.verdict.type === 'GREENLIGHT' ? 'bg-emerald-100 text-emerald-800' :
                result.scoring.verdict.type === 'GO' ? 'bg-blue-100 text-blue-800' :
                result.scoring.verdict.type === 'FIX' ? 'bg-amber-100 text-amber-800' :
                'bg-red-100 text-red-800'
              }`}>
                {result.scoring.verdict.type === 'GREENLIGHT' ? '🚀 强烈推荐卖' :
                 result.scoring.verdict.type === 'GO' ? '✅ 可以卖' :
                 result.scoring.verdict.type === 'FIX' ? '⚠️ 改改再卖' :
                 '❌ 别卖'}
              </div>
              <p className="text-lg text-gray-700">{result.scoring.verdict.summary}</p>
            </div>

            {/* Key Numbers */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="text-center p-4 bg-gray-50 rounded-xl">
                <div className="text-3xl font-bold text-gray-900">{result.scoring.composite}</div>
                <div className="text-sm text-gray-500">综合评分</div>
              </div>
              <div className="text-center p-4 bg-emerald-50 rounded-xl">
                <div className="text-3xl font-bold text-emerald-600">{margin}%</div>
                <div className="text-sm text-gray-500">利润率</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-xl">
                <div className="text-3xl font-bold text-blue-600">${result.roi?.breakEvenCPA?.toFixed(0) || 'N/A'}</div>
                <div className="text-sm text-gray-500">盈亏平衡 CPA</div>
              </div>
            </div>

            {/* Real Market Data */}
            {result.market_data && (
              <div className="mb-8 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span>📊</span>
                  真实市场数据
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {result.market_data.monthly_sales && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-2xl font-bold text-indigo-600">
                        {result.market_data.monthly_sales.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">预估月销量</div>
                    </div>
                  )}
                  {result.market_data.bsr_rank && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-2xl font-bold text-indigo-600">
                        #{result.market_data.bsr_rank.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">BSR 排名</div>
                    </div>
                  )}
                  {result.market_data.review_count && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-2xl font-bold text-indigo-600">
                        {result.market_data.review_count.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">评论数</div>
                    </div>
                  )}
                  {result.market_data.avg_rating && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-2xl font-bold text-indigo-600">
                        {result.market_data.avg_rating.toFixed(1)}⭐
                      </div>
                      <div className="text-sm text-gray-600">平均评分</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Why */}
            <div className="mb-8">
              <h3 className="font-bold text-gray-900 mb-3">💡 为什么{result.scoring.verdict.type === 'KILL' ? '不能' : '能'}卖？</h3>
              <ul className="space-y-2">
                {result.scoring.verdict.summary && (
                  <li className="flex items-start gap-2 text-gray-700">
                    <span className="text-emerald-500 mt-1">✓</span>
                    <span>{result.scoring.verdict.summary}</span>
                  </li>
                )}
              </ul>
            </div>

            {/* Target Audience */}
            {result.target_audience && (
              <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span>👥</span>
                  目标用户画像
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {result.target_audience.age_range && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-sm text-gray-600 mb-1">年龄段</div>
                      <div className="text-lg font-bold text-purple-600">{result.target_audience.age_range}</div>
                    </div>
                  )}
                  {result.target_audience.gender && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-sm text-gray-600 mb-1">性别</div>
                      <div className="text-lg font-bold text-purple-600">
                        {result.target_audience.gender === 'male' ? '男性' :
                         result.target_audience.gender === 'female' ? '女性' : '不限'}
                      </div>
                    </div>
                  )}
                  {result.target_audience.income_level && (
                    <div className="bg-white rounded-lg p-3">
                      <div className="text-sm text-gray-600 mb-1">收入水平</div>
                      <div className="text-lg font-bold text-purple-600">
                        {result.target_audience.income_level === 'high' ? '高收入' :
                         result.target_audience.income_level === 'medium' ? '中等收入' : '大众消费'}
                      </div>
                    </div>
                  )}
                </div>
                {result.target_audience.interests && result.target_audience.interests.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm text-gray-600 mb-2">兴趣爱好</div>
                    <div className="flex flex-wrap gap-2">
                      {result.target_audience.interests.map((interest: string, idx: number) => (
                        <span key={idx} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Marketing Channels */}
            {result.marketing && result.marketing.primary_channels && (
              <div className="mb-6 p-6 bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl border border-orange-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span>📢</span>
                  推荐推广渠道
                </h3>
                <div className="space-y-3">
                  {result.marketing.primary_channels.map((channel: any, idx: number) => (
                    <div key={idx} className="bg-white rounded-lg p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">
                          {idx + 1}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">{channel.platform}</div>
                          <div className="text-sm text-gray-600">{channel.reason}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-orange-600">{channel.estimated_roi}</div>
                        <div className="text-xs text-gray-500">预估 ROI</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Next Steps */}
            <div className="bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 rounded-xl p-6">
              <h3 className="font-bold text-gray-900 mb-3">🎯 下一步怎么做？</h3>
              <ol className="space-y-2 text-gray-700">
                <li>1. 在 {platform === 'amazon' ? 'Amazon' : platform === 'tiktok' ? 'TikTok Shop' : 'Shopify'} 上架</li>
                <li>2. 针对目标用户制作广告内容</li>
                <li>3. 按推荐渠道投放广告</li>
                <li>4. 追踪 7 天数据，优化投放策略</li>
              </ol>
            </div>

            {/* CTA */}
            <div className="text-center mt-8">
              <Link
                href="/register"
                className="inline-block px-8 py-3 bg-emerald-600 text-white rounded-lg text-lg font-bold hover:bg-emerald-700 transition-colors"
              >
                注册解锁完整报告 →
              </Link>
              <p className="text-sm text-gray-500 mt-2">免费注册，获得 10 次验证额度</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">加载中...</div>}>
      <VerifyPageContent />
    </Suspense>
  );
}
