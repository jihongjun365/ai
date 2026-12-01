'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProductListing } from '@/lib/influencer/system';
import { createCampaignListing } from '@/lib/influencer/campaign';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';

export default function InfluencerCampaignPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [step, setStep] = useState(1);
  const [campaign, setCampaign] = useState({
    productName: '',
    productUrl: '',
    category: '',
    description: '',
    budget: '',
    targetPlatform: 'tiktok',
    targetFollowers: 'micro',
    targetNiches: [] as string[],
    deadline: '',
    requirements: '',
    commissionRate: 10,
  });

  const categories = [
    { id: 'beauty', label: '美妆护肤', icon: '💄' },
    { id: 'electronics', label: '电子产品', icon: '📱' },
    { id: 'home', label: '家居厨房', icon: '🏠' },
    { id: 'fashion', label: '时尚配饰', icon: '👗' },
    { id: 'fitness', label: '健身运动', icon: '💪' },
    { id: 'pets', label: '宠物用品', icon: '🐕' },
    { id: 'food', label: '食品饮料', icon: '🍕' },
    { id: 'toys', label: '玩具母婴', icon: '🧸' },
    { id: 'outdoor', label: '户外运动', icon: '⛺' },
    { id: 'auto', label: '汽车配件', icon: '🚗' },
  ];

  const nicheOptions = [
    '开箱测评', '使用教程', '生活分享', '对比评测',
    '好物推荐', '日常vlog', '穿搭分享', '美食制作',
  ];

  const handleNicheToggle = (niche: string) => {
    setCampaign(prev => ({
      ...prev,
      targetNiches: prev.targetNiches.includes(niche)
        ? prev.targetNiches.filter(n => n !== niche)
        : [...prev.targetNiches, niche],
    }));
  };

  const handleSubmit = () => {
    if (saved) return;
    try {
      const listing = createCampaignListing(campaign, user?.id || '');
      saveProductListing(listing);
      setSaved(true);
      router.push('/dashboard/campaigns');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    }
  };

  return (
    <DashboardLayout><div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        🎯 发布产品，匹配网红
      </h1>
      <p className="text-gray-600 mb-8">
        填写产品信息和预算，AI 会为你匹配最合适的 KOC 网红
      </p>

      <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">本地演示：产品仅保存在当前浏览器，不会通知创作者或触发真实合作。</p>
      {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
              s <= step ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              {s <= step ? '✓' : s}
            </div>
            {s < 4 && <div className={`w-12 sm:w-20 h-1 mx-2 ${s < step ? 'bg-purple-600' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
        {/* Step 1: Product Info */}
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900">产品信息</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                产品名称 *
              </label>
              <input
                type="text"
                value={campaign.productName}
                onChange={(e) => setCampaign({...campaign, productName: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="例如：便携式颈椎按摩仪"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                产品链接
              </label>
              <input
                type="url"
                value={campaign.productUrl}
                onChange={(e) => setCampaign({...campaign, productUrl: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                产品类目 *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setCampaign({...campaign, category: cat.id})}
                    className={`p-3 rounded-lg border-2 text-center transition-all ${
                      campaign.category === cat.id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">{cat.icon}</div>
                    <div className="text-xs font-medium">{cat.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                产品描述
              </label>
              <textarea
                value={campaign.description}
                onChange={(e) => setCampaign({...campaign, description: e.target.value})}
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="描述产品的卖点、目标用户、使用场景..."
              />
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700"
            >
              下一步 →
            </button>
          </div>
        )}

        {/* Step 2: Budget & Platform */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900">预算与平台</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                推广预算 (USD) *
              </label>
              <input
                type="number"
                value={campaign.budget}
                onChange={(e) => setCampaign({...campaign, budget: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="例如：5000"
              />
              <p className="text-sm text-gray-500 mt-1">
                💡 建议：单个 KOC 报价约 $500-1500，预算越高匹配选择越多
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                目标平台 *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'tiktok', label: 'TikTok', icon: '🎵' },
                  { id: 'instagram', label: 'Instagram', icon: '📸' },
                  { id: 'youtube', label: 'YouTube', icon: '▶️' },
                  { id: 'xiaohongshu', label: '小红书', icon: '📕' },
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setCampaign({...campaign, targetPlatform: p.id})}
                    className={`p-4 rounded-lg border-2 text-center transition-all ${
                      campaign.targetPlatform === p.id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">{p.icon}</div>
                    <div className="text-sm font-medium">{p.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                目标网红量级 *
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'micro', label: 'KOC', range: '1K-10K', desc: '性价比高，互动率高' },
                  { id: 'mid', label: '中小网红', range: '10K-100K', desc: '有一定影响力' },
                  { id: 'macro', label: '大网红', range: '100K+', desc: '曝光量大' },
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setCampaign({...campaign, targetFollowers: t.id})}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      campaign.targetFollowers === t.id
                        ? 'border-purple-600 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-bold text-sm">{t.label}</div>
                    <div className="text-xs text-gray-500 mb-1">{t.range}</div>
                    <div className="text-xs text-gray-600">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                佣金比例: {campaign.commissionRate}%
              </label>
              <input
                type="range"
                min="5"
                max="30"
                value={campaign.commissionRate}
                onChange={(e) => setCampaign({...campaign, commissionRate: parseInt(e.target.value)})}
                className="w-full"
              />
              <p className="text-sm text-gray-500 mt-1">
                💡 佣金越高，网红越积极。建议 10-20%
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
              >
                ← 上一步
              </button>
              <button
                onClick={() => setStep(3)}
                className="flex-1 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700"
              >
                下一步 →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Content Requirements */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900">内容要求</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                希望的内容类型（可多选）
              </label>
              <div className="flex flex-wrap gap-2">
                {nicheOptions.map(niche => (
                  <button
                    key={niche}
                    onClick={() => handleNicheToggle(niche)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      campaign.targetNiches.includes(niche)
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {niche}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                具体要求
              </label>
              <textarea
                value={campaign.requirements}
                onChange={(e) => setCampaign({...campaign, requirements: e.target.value})}
                rows={5}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="例如：&#10;- 视频时长 30-60 秒&#10;- 需要展示产品使用场景&#10;- 需要提到产品特点&#10;- 截止日期：2024-12-31"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                截止日期
              </label>
              <input
                type="date"
                value={campaign.deadline}
                onChange={(e) => setCampaign({...campaign, deadline: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
              >
                ← 上一步
              </button>
              <button
                onClick={() => setStep(4)}
                className="flex-1 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700"
              >
                下一步 →
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review & Submit */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-900">确认信息</h2>

            <div className="bg-gray-50 rounded-xl p-6 space-y-4">
              <div>
                <div className="text-sm text-gray-500">产品名称</div>
                <div className="font-medium">{campaign.productName || '未填写'}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">产品类目</div>
                <div className="font-medium">
                  {categories.find(c => c.id === campaign.category)?.label || '未选择'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">推广预算</div>
                <div className="font-medium text-lg text-purple-600">
                  ${campaign.budget || '0'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">目标平台</div>
                <div className="font-medium capitalize">{campaign.targetPlatform}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">网红量级</div>
                <div className="font-medium">
                  {campaign.targetFollowers === 'micro' ? 'KOC (1K-10K)' :
                   campaign.targetFollowers === 'mid' ? '中小网红 (10K-100K)' :
                   '大网红 (100K+)'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">佣金比例</div>
                <div className="font-medium">{campaign.commissionRate}%</div>
              </div>
              {campaign.targetNiches.length > 0 && (
                <div>
                  <div className="text-sm text-gray-500">内容类型</div>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {campaign.targetNiches.map(n => (
                      <span key={n} className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs">
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="font-medium text-blue-900 mb-2">💡 规划中的完整合作流程（当前尚未接通）</div>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>1. AI 根据你的要求匹配最合适的 KOC 网红</li>
                <li>2. 网红看到你的产品并申请合作</li>
                <li>3. 你审核并选择网红开始合作</li>
                <li>4. 网红创作内容，你审核确认后发布</li>
                <li>5. 按效果结算，平台抽成 18%</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(3)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
              >
                ← 修改
              </button>
              <button
                onClick={handleSubmit}
                disabled={saved}
                className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-bold hover:opacity-90"
              >
                保存产品至本地
              </button>
            </div>
          </div>
        )}
      </div>
    </div></DashboardLayout>
  );
}
