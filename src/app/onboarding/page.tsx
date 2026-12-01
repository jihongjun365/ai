'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getOnboardingData, saveOnboardingData } from '@/lib/onboarding/types';
import type {
  OnboardingData,
  BusinessType,
  SalesChannel,
  MarketingPlatform,
  LivePlatform,
  MemberTier,
  RiskLevel,
  ExperienceLevel,
  ContentCreationLevel,
  ProductInfo,
} from '@/lib/onboarding/types';

const STEPS = [
  { id: 1, title: '商业模式', subtitle: 'Business Model', icon: '💼' },
  { id: 2, title: '销售渠道', subtitle: 'Sales Channels', icon: '🛍️' },
  { id: 3, title: '产品信息', subtitle: 'Product Info', icon: '📦' },
  { id: 4, title: '推广平台', subtitle: 'Marketing', icon: '📣' },
  { id: 5, title: '领域类别', subtitle: 'Niche & Category', icon: '🎯' },
  { id: 6, title: '经验背景', subtitle: 'Experience', icon: '👤' },
  { id: 7, title: '风险评估', subtitle: 'Risk Assessment', icon: '⚖️' },
  { id: 8, title: '内容创作', subtitle: 'Content Creation', icon: '🎨' },
  { id: 9, title: '会员计划', subtitle: 'Membership', icon: '👑' },
  { id: 10, title: '直播电商', subtitle: 'Live Commerce', icon: '🎥' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<Partial<OnboardingData>>({});

  useEffect(() => {
    // 加载已有数据
    const existing = getOnboardingData();
    if (existing) {
      setData(existing);
    }
  }, []);

  const updateData = (updates: Partial<OnboardingData>) => {
    const newData = { ...data, ...updates };
    setData(newData);
    saveOnboardingData(newData);
  };

  const nextStep = () => {
    if (currentStep < 10) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    } else {
      completeOnboarding();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };

  const completeOnboarding = () => {
    saveOnboardingData({ ...data, completedAt: new Date() });
    router.push('/dashboard');
  };

  const progress = (currentStep / 10) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-brand-900 text-white px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <span>🚀</span>
            <span>商业调研问卷</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            欢迎加入 VerifyKit!
          </h1>
          <p className="text-gray-600">
            完成以下问卷，让我们更好地了解您的业务，为您提供个性化的服务
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">
              步骤 {currentStep} / 10
            </span>
            <span className="text-sm font-medium text-brand-600">
              {Math.round(progress)}% 完成
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-brand-600 to-brand-900 h-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between mt-4">
            {STEPS.map((step) => (
              <div
                key={step.id}
                className={`flex flex-col items-center ${
                  step.id <= currentStep ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg mb-1 transition-all ${
                    step.id === currentStep
                      ? 'bg-brand-900 text-white scale-110 shadow-lg'
                      : step.id < currentStep
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {step.icon}
                </div>
                <span className="text-xs text-gray-600 hidden md:block">
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          {currentStep === 1 && <Step1BusinessModel data={data} updateData={updateData} />}
          {currentStep === 2 && <Step2SalesChannels data={data} updateData={updateData} />}
          {currentStep === 3 && <Step3ProductInfo data={data} updateData={updateData} />}
          {currentStep === 4 && <Step4MarketingPlatforms data={data} updateData={updateData} />}
          {currentStep === 5 && <Step5NicheCategory data={data} updateData={updateData} />}
          {currentStep === 6 && <Step6Experience data={data} updateData={updateData} />}
          {currentStep === 7 && <Step7RiskAssessment data={data} updateData={updateData} />}
          {currentStep === 8 && <Step8ContentCreation data={data} updateData={updateData} />}
          {currentStep === 9 && <Step9Membership data={data} updateData={updateData} />}
          {currentStep === 10 && <Step10LiveCommerce data={data} updateData={updateData} />}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between gap-4">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`px-8 py-3 rounded-lg font-semibold transition-all ${
              currentStep === 1
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-white border-2 border-gray-300 text-gray-700 hover:border-gray-400'
            }`}
          >
            ← 上一步
          </button>

          <button
            onClick={nextStep}
            className="px-8 py-3 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800 transition-all shadow-lg hover:shadow-xl"
          >
            {currentStep === 10 ? '完成问卷 🎉' : '下一步 →'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== Step 1: Business Model ====================
function Step1BusinessModel({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const businessTypes: { value: BusinessType; label: string; icon: string; desc: string }[] = [
    { value: 'dropshipping', label: 'Dropshipping 代发货', icon: '📦', desc: '无需囤货，直接发货' },
    { value: 'amazon_fba', label: 'Amazon FBA', icon: '📮', desc: '亚马逊物流服务' },
    { value: 'private_label', label: 'Private Label 自有品牌', icon: '🏷️', desc: '贴牌产品，打造品牌' },
    { value: 'wholesale', label: 'Wholesale 批发', icon: '🏬', desc: '批量采购销售' },
    { value: 'b2b_trade', label: 'B2B 企业贸易', icon: '🤝', desc: '企业对企业贸易' },
    { value: 'd2c_brand', label: 'D2C 直销品牌', icon: '🎯', desc: '直接面向消费者' },
    { value: 'other', label: '其他', icon: '✨', desc: '其他商业模式' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">💼 您的商业模式是什么？</h2>
      <p className="text-gray-600 mb-6">选择最符合您业务的模式</p>

      <div className="grid md:grid-cols-2 gap-4 mb-8">
        {businessTypes.map((type) => (
          <label
            key={type.value}
            className={`flex items-start gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
              data.businessType === type.value
                ? 'border-brand-600 bg-brand-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="businessType"
              value={type.value}
              checked={data.businessType === type.value}
              onChange={(e) => updateData({ businessType: e.target.value as BusinessType })}
              className="mt-1"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{type.icon}</span>
                <span className="font-semibold text-gray-900">{type.label}</span>
              </div>
              <p className="text-sm text-gray-600 mt-1">{type.desc}</p>
            </div>
          </label>
        ))}
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          补充描述（可选）
        </label>
        <textarea
          value={data.businessDescription || ''}
          onChange={(e) => updateData({ businessDescription: e.target.value })}
          placeholder="详细描述您的商业模式、目标市场、竞争优势等..."
          rows={4}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
        />
      </div>
    </div>
  );
}

// ==================== Step 2: Sales Channels ====================
function Step2SalesChannels({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const channels: { value: SalesChannel; label: string; icon: string }[] = [
    { value: 'amazon', label: 'Amazon', icon: '🛒' },
    { value: 'tiktok_shop', label: 'TikTok Shop', icon: '🎵' },
    { value: 'shopify', label: 'Shopify', icon: '🛍️' },
    { value: 'ebay', label: 'eBay', icon: '🏷️' },
    { value: 'walmart', label: 'Walmart', icon: '🏬' },
    { value: 'temu', label: 'Temu', icon: '🎁' },
    { value: 'shopee', label: 'Shopee', icon: '🦐' },
    { value: 'ali_1688', label: '1688/阿里巴巴', icon: '🏭' },
    { value: 'private_website', label: '独立站', icon: '🌐' },
    { value: 'other', label: '其他', icon: '✨' },
  ];

  const toggleChannel = (channel: SalesChannel) => {
    const current = data.salesChannels || [];
    const updated = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];
    updateData({ salesChannels: updated });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">🛍️ 您使用哪些销售渠道？</h2>
      <p className="text-gray-600 mb-6">可多选，选择所有您在使用的平台</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {channels.map((channel) => (
          <label
            key={channel.value}
            className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
              data.salesChannels?.includes(channel.value)
                ? 'border-brand-600 bg-brand-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="checkbox"
              checked={data.salesChannels?.includes(channel.value) || false}
              onChange={() => toggleChannel(channel.value)}
              className="w-5 h-5"
            />
            <span className="text-2xl">{channel.icon}</span>
            <span className="font-medium text-gray-900">{channel.label}</span>
          </label>
        ))}
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          主要销售渠道（单选）
        </label>
        <select
          value={data.primaryChannel || ''}
          onChange={(e) => updateData({ primaryChannel: e.target.value as SalesChannel })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
        >
          <option value="">选择主要渠道...</option>
          {channels.map((channel) => (
            <option key={channel.value} value={channel.value}>
              {channel.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ==================== Step 3: Product Info ====================
function Step3ProductInfo({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const products = data.products || [{ productName: '', costPrice: 0, sellingPrice: 0, category: '' }];

  const addProduct = () => {
    updateData({
      products: [...products, { productName: '', costPrice: 0, sellingPrice: 0, category: '' }],
    });
  };

  const updateProduct = (index: number, updates: Partial<ProductInfo>) => {
    const updated = [...products];
    updated[index] = { ...updated[index], ...updates };
    updateData({ products: updated });
  };

  const removeProduct = (index: number) => {
    if (products.length > 1) {
      updateData({ products: products.filter((_, i) => i !== index) });
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">📦 您的产品信息</h2>
      <p className="text-gray-600 mb-6">添加您的主要产品信息（至少一个）</p>

      <div className="space-y-6 mb-6">
        {products.map((product, index) => (
          <div key={index} className="border border-gray-200 rounded-xl p-5 bg-gray-50">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-900">产品 {index + 1}</h3>
              {products.length > 1 && (
                <button
                  onClick={() => removeProduct(index)}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  删除
                </button>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">产品名称</label>
                <input
                  type="text"
                  value={product.productName}
                  onChange={(e) => updateProduct(index, { productName: e.target.value })}
                  placeholder="例如：便携式搅拌杯"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">成本价 ($)</label>
                  <input
                    type="number"
                    value={product.costPrice || ''}
                    onChange={(e) => updateProduct(index, { costPrice: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">销售价 ($)</label>
                  <input
                    type="number"
                    value={product.sellingPrice || ''}
                    onChange={(e) => updateProduct(index, { sellingPrice: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">产品类别</label>
                <input
                  type="text"
                  value={product.category}
                  onChange={(e) => updateProduct(index, { category: e.target.value })}
                  placeholder="例如：厨房用品、电子产品、服装"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">产品链接（可选）</label>
                <input
                  type="url"
                  value={product.productUrl || ''}
                  onChange={(e) => updateProduct(index, { productUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addProduct}
        className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 font-medium hover:border-brand-500 hover:text-brand-600 transition-all"
      >
        + 添加更多产品
      </button>

      <div className="mt-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">月平均收入</label>
        <select
          value={data.averageMonthlyRevenue || ''}
          onChange={(e) => updateData({ averageMonthlyRevenue: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
        >
          <option value="">选择收入范围...</option>
          <option value="<5k">&lt; $5,000</option>
          <option value="5-20k">$5,000 - $20,000</option>
          <option value="20-50k">$20,000 - $50,000</option>
          <option value="50-100k">$50,000 - $100,000</option>
          <option value=">100k">&gt; $100,000</option>
        </select>
      </div>
    </div>
  );
}

// ==================== Step 4: Marketing Platforms ====================
function Step4MarketingPlatforms({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const platforms: { value: MarketingPlatform; label: string; icon: string }[] = [
    { value: 'meta_ads', label: 'Meta Ads (Facebook/Instagram)', icon: '📘' },
    { value: 'tiktok_ads', label: 'TikTok Ads', icon: '🎵' },
    { value: 'youtube', label: 'YouTube', icon: '📺' },
    { value: 'pinterest', label: 'Pinterest', icon: '📌' },
    { value: 'google_ads', label: 'Google Ads', icon: '🔍' },
    { value: 'influencer', label: '网红合作', icon: '🌟' },
    { value: 'organic_social', label: '自然社交媒体', icon: '📱' },
    { value: 'email', label: '邮件营销', icon: '📧' },
    { value: 'seo', label: 'SEO 优化', icon: '🎯' },
    { value: 'affiliate', label: '联盟营销', icon: '🤝' },
    { value: 'other', label: '其他', icon: '✨' },
  ];

  const togglePlatform = (platform: MarketingPlatform) => {
    const current = data.marketingPlatforms || [];
    const updated = current.includes(platform)
      ? current.filter((p) => p !== platform)
      : [...current, platform];
    updateData({ marketingPlatforms: updated });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">📣 您使用哪些推广平台？</h2>
      <p className="text-gray-600 mb-6">选择您用于产品推广的所有平台</p>

      <div className="grid md:grid-cols-2 gap-3 mb-8">
        {platforms.map((platform) => (
          <label
            key={platform.value}
            className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
              data.marketingPlatforms?.includes(platform.value)
                ? 'border-brand-600 bg-brand-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="checkbox"
              checked={data.marketingPlatforms?.includes(platform.value) || false}
              onChange={() => togglePlatform(platform.value)}
              className="w-5 h-5"
            />
            <span className="text-2xl">{platform.icon}</span>
            <span className="font-medium text-gray-900">{platform.label}</span>
          </label>
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">主要推广平台</label>
          <select
            value={data.primaryMarketingPlatform || ''}
            onChange={(e) => updateData({ primaryMarketingPlatform: e.target.value as MarketingPlatform })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择主要平台...</option>
            {platforms.map((platform) => (
              <option key={platform.value} value={platform.value}>
                {platform.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">月度广告预算</label>
          <select
            value={data.monthlyAdBudget || ''}
            onChange={(e) => updateData({ monthlyAdBudget: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择预算范围...</option>
            <option value="<1k">&lt; $1,000</option>
            <option value="1-5k">$1,000 - $5,000</option>
            <option value="5-20k">$5,000 - $20,000</option>
            <option value="20-50k">$20,000 - $50,000</option>
            <option value=">50k">&gt; $50,000</option>
          </select>
        </div>
      </div>
    </div>
  );
}

// ==================== Step 5: Niche & Category ====================
function Step5NicheCategory({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const niches = [
    '电子产品',
    '家居厨房',
    '服装配饰',
    '美妆护肤',
    '运动户外',
    '母婴用品',
    '宠物用品',
    '汽车配件',
    '工具设备',
    '玩具游戏',
    '健康保健',
    '办公用品',
    '其他',
  ];

  const audiences = [
    { value: '18-24', label: '18-24 岁 (Z世代)' },
    { value: '25-34', label: '25-34 岁 (千禧一代)' },
    { value: '35-44', label: '35-44 岁' },
    { value: '45-54', label: '45-54 岁' },
    { value: '55+', label: '55+ 岁' },
    { value: 'all', label: '全年龄段' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">🎯 您的领域和类别</h2>
      <p className="text-gray-600 mb-6">告诉我们您专注的产品领域</p>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">产品领域</label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {niches.map((niche) => (
              <label
                key={niche}
                className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-all hover:shadow-sm ${
                  data.niche === niche
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="niche"
                  value={niche}
                  checked={data.niche === niche}
                  onChange={(e) => updateData({ niche: e.target.value })}
                />
                <span className="text-sm font-medium text-gray-900">{niche}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">具体类别</label>
          <input
            type="text"
            value={data.category || ''}
            onChange={(e) => updateData({ category: e.target.value })}
            placeholder="例如：便携式厨房电器、智能家居设备"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">目标受众年龄段</label>
          <div className="grid md:grid-cols-2 gap-3">
            {audiences.map((aud) => (
              <label
                key={aud.value}
                className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-all hover:shadow-sm ${
                  data.targetAudience === aud.value
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="audience"
                  value={aud.value}
                  checked={data.targetAudience === aud.value}
                  onChange={(e) => updateData({ targetAudience: e.target.value })}
                />
                <span className="text-sm font-medium text-gray-900">{aud.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== Step 6: Experience & Background ====================
function Step6Experience({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const experienceLevels = [
    { value: '<1', label: '不到 1 年', icon: '🌱' },
    { value: '1-3', label: '1-3 年', icon: '🌿' },
    { value: '3-5', label: '3-5 年', icon: '🌳' },
    { value: '5-10', label: '5-10 年', icon: '🏆' },
    { value: '>10', label: '10 年以上', icon: '👑' },
  ];

  const teamSizes = [
    { value: 'solo', label: '独立运营', icon: '👤' },
    { value: '2-5', label: '2-5 人', icon: '👥' },
    { value: '6-20', label: '6-20 人', icon: '👨‍👩‍👧‍👦' },
    { value: '21-50', label: '21-50 人', icon: '🏢' },
    { value: '>50', label: '50+ 人', icon: '🏭' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">👤 您的经验和背景</h2>
      <p className="text-gray-600 mb-6">帮助我们了解您的专业程度</p>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">从业经验</label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {experienceLevels.map((level) => (
              <label
                key={level.value}
                className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
                  data.experienceYears === level.value
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="experience"
                  value={level.value}
                  checked={data.experienceYears === level.value}
                  onChange={(e) => updateData({ experienceYears: e.target.value })}
                />
                <span className="text-2xl">{level.icon}</span>
                <span className="font-medium text-gray-900">{level.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">团队规模</label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {teamSizes.map((size) => (
              <label
                key={size.value}
                className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
                  data.teamSize === size.value
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="teamSize"
                  value={size.value}
                  checked={data.teamSize === size.value}
                  onChange={(e) => updateData({ teamSize: e.target.value })}
                />
                <span className="text-2xl">{size.icon}</span>
                <span className="font-medium text-gray-900">{size.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            您面临的最大挑战是什么？
          </label>
          <textarea
            value={data.biggestChallenge || ''}
            onChange={(e) => updateData({ biggestChallenge: e.target.value })}
            placeholder="例如：选品困难、广告投放效果差、供应链管理、内容创作等..."
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
          />
        </div>
      </div>
    </div>
  );
}

// ==================== Step 7: Risk Assessment ====================
function Step7RiskAssessment({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const riskLevels = [
    { value: 'conservative', label: '保守型', icon: '🛡️', desc: '低风险，稳定收益，偏好成熟产品', color: 'blue' },
    { value: 'moderate', label: '稳健型', icon: '⚖️', desc: '平衡风险与收益，适度尝试新品', color: 'green' },
    { value: 'aggressive', label: '进取型', icon: '🚀', desc: '愿意承担较高风险，追求高回报', color: 'amber' },
    { value: 'very_aggressive', label: '激进型', icon: '💎', desc: '高风险高回报，喜欢创新产品', color: 'red' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">⚖️ 风险评估</h2>
      <p className="text-gray-600 mb-6">帮助我们了解您的风险承受能力</p>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">风险承受能力</label>
          <div className="space-y-3">
            {riskLevels.map((level) => (
              <label
                key={level.value}
                className={`flex items-start gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
                  data.riskLevel === level.value
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="riskLevel"
                  value={level.value}
                  checked={data.riskLevel === level.value}
                  onChange={(e) => updateData({ riskLevel: e.target.value as RiskLevel })}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{level.icon}</span>
                    <span className="font-semibold text-gray-900">{level.label}</span>
                  </div>
                  <p className="text-sm text-gray-600">{level.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            可投资预算
          </label>
          <select
            value={data.investmentBudget || ''}
            onChange={(e) => updateData({ investmentBudget: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择预算范围...</option>
            <option value="<5k">&lt; $5,000</option>
            <option value="5-20k">$5,000 - $20,000</option>
            <option value="20-50k">$20,000 - $50,000</option>
            <option value="50-100k">$50,000 - $100,000</option>
            <option value=">100k">&gt; $100,000</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            期望回本周期
          </label>
          <select
            value={data.expectedROI || ''}
            onChange={(e) => updateData({ expectedROI: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择期望周期...</option>
            <option value="3months">3 个月内</option>
            <option value="6months">3-6 个月</option>
            <option value="12months">6-12 个月</option>
            <option value="24months">1-2 年</option>
          </select>
        </div>
      </div>
    </div>
  );
}

// ==================== Step 8: Content Creation ====================
function Step8ContentCreation({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const contentLevels = [
    { value: 'none', label: '无内容创作能力', icon: '❌', desc: '需要外包或购买现成内容' },
    { value: 'basic', label: '基础水平', icon: '📱', desc: '可以使用手机拍摄简单内容' },
    { value: 'intermediate', label: '中等水平', icon: '📷', desc: '会使用基本工具制作视频和图文' },
    { value: 'advanced', label: '高级水平', icon: '🎬', desc: '专业设备，熟练运用多种创作工具' },
    { value: 'professional', label: '专业水平', icon: '🏆', desc: '专业团队，高质量内容产出' },
  ];

  const tools = [
    'Canva',
    'CapCut',
    'Premiere Pro',
    'Photoshop',
    'ChatGPT',
    'Midjourney',
    'DaVinci Resolve',
    'Final Cut Pro',
    '其他',
  ];

  const toggleTool = (tool: string) => {
    const current = data.toolsUsed || [];
    const updated = current.includes(tool)
      ? current.filter((t) => t !== tool)
      : [...current, tool];
    updateData({ toolsUsed: updated });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">🎨 内容创作能力</h2>
      <p className="text-gray-600 mb-6">评估您的内容创作水平</p>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">整体内容创作能力</label>
          <div className="space-y-3">
            {contentLevels.map((level) => (
              <label
                key={level.value}
                className={`flex items-start gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
                  data.contentCreationLevel === level.value
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="contentLevel"
                  value={level.value}
                  checked={data.contentCreationLevel === level.value}
                  onChange={(e) => updateData({ contentCreationLevel: e.target.value as ContentCreationLevel })}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{level.icon}</span>
                    <span className="font-semibold text-gray-900">{level.label}</span>
                  </div>
                  <p className="text-sm text-gray-600">{level.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">您的能力范围</label>
          <div className="grid md:grid-cols-3 gap-3">
            <label className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
              data.videoCapability ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
            }`}>
              <input
                type="checkbox"
                checked={data.videoCapability || false}
                onChange={(e) => updateData({ videoCapability: e.target.checked })}
                className="w-5 h-5"
              />
              <span className="font-medium">📹 视频制作</span>
            </label>
            <label className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
              data.photoCapability ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
            }`}>
              <input
                type="checkbox"
                checked={data.photoCapability || false}
                onChange={(e) => updateData({ photoCapability: e.target.checked })}
                className="w-5 h-5"
              />
              <span className="font-medium">📸 摄影</span>
            </label>
            <label className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
              data.copywritingCapability ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
            }`}>
              <input
                type="checkbox"
                checked={data.copywritingCapability || false}
                onChange={(e) => updateData({ copywritingCapability: e.target.checked })}
                className="w-5 h-5"
              />
              <span className="font-medium">✍️ 文案写作</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">使用的工具（可多选）</label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tools.map((tool) => (
              <label
                key={tool}
                className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-all ${
                  data.toolsUsed?.includes(tool)
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={data.toolsUsed?.includes(tool) || false}
                  onChange={() => toggleTool(tool)}
                  className="w-5 h-5"
                />
                <span className="text-sm font-medium">{tool}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== Step 9: Membership Plan ====================
function Step9Membership({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const tiers = [
    {
      value: 'free',
      label: '免费会员',
      icon: '🎁',
      price: '$0',
      features: ['基础验证（3次/月）', '基础评分', '社区支持'],
    },
    {
      value: 'starter',
      label: '入门会员',
      icon: '🚀',
      price: '$29/月',
      features: ['10次验证/月', '基础视频生成', 'Listing生成', '邮件支持'],
      popular: false,
    },
    {
      value: 'pro',
      label: '专业会员',
      icon: '⭐',
      price: '$99/月',
      features: ['30次验证/月', '高级视频生成', '批量验证', '报告对比', '优先支持'],
      popular: true,
    },
    {
      value: 'enterprise',
      label: '企业会员',
      icon: '🏢',
      price: '$299/月',
      features: ['无限验证', '所有视频引擎', 'API访问', '专属客服', '团队协作'],
    },
    {
      value: 'influencer',
      label: '网红会员',
      icon: '🌟',
      price: '$149/月',
      features: ['直播带货支持', 'KOL资源对接', '内容创作指导', '数据分析'],
    },
    {
      value: 'creator',
      label: '创作者会员',
      icon: '🎨',
      price: '$79/月',
      features: ['内容创作工具', '视频模板', '素材库', '培训课程'],
    },
  ];

  const priorityFeatures = [
    '视频广告生成',
    'Listing优化',
    'ROI模拟',
    '批量验证',
    '数据分析',
    '直播带货',
    '内容创作',
    '选品推荐',
  ];

  const toggleFeature = (feature: string) => {
    const current = data.priorityFeatures || [];
    const updated = current.includes(feature)
      ? current.filter((f) => f !== feature)
      : [...current, feature];
    updateData({ priorityFeatures: updated });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">👑 选择会员计划</h2>
      <p className="text-gray-600 mb-6">选择最适合您业务的会员等级</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {tiers.map((tier) => (
          <div
            key={tier.value}
            onClick={() => updateData({ memberTier: tier.value as MemberTier })}
            className={`relative border-2 rounded-xl p-5 cursor-pointer transition-all hover:shadow-lg ${
              data.memberTier === tier.value
                ? 'border-brand-600 bg-brand-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            {tier.popular && (
              <div className="absolute -top-3 right-4 bg-brand-900 text-white px-3 py-1 rounded-full text-xs font-bold">
                推荐
              </div>
            )}
            <div className="text-3xl mb-2">{tier.icon}</div>
            <h3 className="font-bold text-gray-900 mb-1">{tier.label}</h3>
            <p className="text-2xl font-bold text-brand-900 mb-3">{tier.price}</p>
            <ul className="space-y-1">
              {tier.features.map((feature, idx) => (
                <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-green-500">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          您最看重哪些功能？（可多选）
        </label>
        <div className="grid md:grid-cols-2 gap-3">
          {priorityFeatures.map((feature) => (
            <label
              key={feature}
              className={`flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer transition-all ${
                data.priorityFeatures?.includes(feature)
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-gray-200'
              }`}
            >
              <input
                type="checkbox"
                checked={data.priorityFeatures?.includes(feature) || false}
                onChange={() => toggleFeature(feature)}
                className="w-5 h-5"
              />
              <span className="font-medium text-gray-900">{feature}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== Step 10: Live Commerce ====================
function Step10LiveCommerce({
  data,
  updateData,
}: {
  data: Partial<OnboardingData>;
  updateData: (updates: Partial<OnboardingData>) => void;
}) {
  const platforms: { value: LivePlatform; label: string; icon: string }[] = [
    { value: 'tiktok', label: 'TikTok', icon: '🎵' },
    { value: 'instagram', label: 'Instagram', icon: '📷' },
    { value: 'youtube', label: 'YouTube', icon: '📺' },
    { value: 'twitter', label: 'Twitter/X', icon: '🐦' },
    { value: 'linkedin', label: 'LinkedIn', icon: '💼' },
    { value: 'facebook', label: 'Facebook', icon: '📘' },
    { value: 'twitch', label: 'Twitch', icon: '🎮' },
    { value: 'other', label: '其他', icon: '✨' },
  ];

  const contentTypes = [
    { value: 'tutorial', label: '教程类', icon: '📚' },
    { value: 'review', label: '评测类', icon: '⭐' },
    { value: 'unboxing', label: '开箱类', icon: '📦' },
    { value: 'demo', label: '演示类', icon: '🎬' },
    { value: 'lifestyle', label: '生活方式', icon: '🌟' },
    { value: 'educational', label: '教育类', icon: '🎓' },
    { value: 'entertainment', label: '娱乐类', icon: '🎭' },
    { value: 'behind_scenes', label: '幕后花絮', icon: '🎥' },
  ];

  const togglePlatform = (platform: LivePlatform) => {
    const current = data.livePlatforms || [];
    const updated = current.includes(platform)
      ? current.filter((p) => p !== platform)
      : [...current, platform];
    updateData({ livePlatforms: updated });
  };

  const toggleContentType = (type: string) => {
    const current = data.contentTypes || [];
    const updated = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    updateData({ contentTypes: updated });
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">🎥 直播电商计划</h2>
      <p className="text-gray-600 mb-6">告诉我们您的直播和内容创作计划</p>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            计划使用的直播平台（可多选）
          </label>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {platforms.map((platform) => (
              <label
                key={platform.value}
                className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all hover:shadow-md ${
                  data.livePlatforms?.includes(platform.value)
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={data.livePlatforms?.includes(platform.value) || false}
                  onChange={() => togglePlatform(platform.value)}
                  className="w-5 h-5"
                />
                <span className="text-2xl">{platform.icon}</span>
                <span className="font-medium text-gray-900">{platform.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">粉丝数量</label>
          <select
            value={data.followerCount || ''}
            onChange={(e) => updateData({ followerCount: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择粉丝范围...</option>
            <option value="<1k">&lt; 1,000 粉丝</option>
            <option value="1-10k">1,000 - 10,000 粉丝</option>
            <option value="10-50k">10,000 - 50,000 粉丝</option>
            <option value="50-100k">50,000 - 100,000 粉丝</option>
            <option value=">100k">&gt; 100,000 粉丝</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            主要发布的内容类型（可多选）
          </label>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
            {contentTypes.map((type) => (
              <label
                key={type.value}
                className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer transition-all ${
                  data.contentTypes?.includes(type.value)
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={data.contentTypes?.includes(type.value) || false}
                  onChange={() => toggleContentType(type.value)}
                  className="w-5 h-5"
                />
                <span className="text-lg">{type.icon}</span>
                <span className="text-sm font-medium">{type.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">发布频率</label>
          <select
            value={data.postingFrequency || ''}
            onChange={(e) => updateData({ postingFrequency: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
          >
            <option value="">选择发布频率...</option>
            <option value="daily">每天</option>
            <option value="3x_week">每周 3 次</option>
            <option value="weekly">每周 1 次</option>
            <option value="occasional">偶尔发布</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            对内容创作的具体要求或期望
          </label>
          <textarea
            value={data.contentTypeGoal || ''}
            onChange={(e) => updateData({ contentTypeGoal: e.target.value })}
            placeholder="描述您对内容创作的具体要求、风格偏好、目标受众等..."
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none resize-none"
          />
        </div>
      </div>
    </div>
  );
}
