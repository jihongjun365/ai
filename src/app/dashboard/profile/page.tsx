'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { getOnboardingData, isOnboardingCompleted } from '@/lib/onboarding/types';
import type { OnboardingData } from '@/lib/onboarding/types';

export default function ProfilePage() {
  const router = useRouter();
  const [data, setData] = useState<OnboardingData | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const d = getOnboardingData();
    setData(d);
    setCompleted(isOnboardingCompleted());
  }, []);

  if (!completed) {
    return (
      <DashboardLayout>
        <div className="bg-gradient-to-br from-brand-50 to-white border-2 border-brand-200 rounded-2xl p-12 text-center">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">完成商业问卷调研</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            我们注意到您还没有完成商业问卷调研。完成调研后，我们将为您提供更精准的个性化服务。
          </p>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-8 py-3 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800 transition-all"
          >
            🚀 开始填写问卷
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-gray-500">加载中...</p>
        </div>
      </DashboardLayout>
    );
  }

  // 计算画像分析
  const businessProfile = generateBusinessProfile(data);

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">👤 我的商业画像</h1>
          <p className="text-gray-600 mt-1">基于您的问卷调研分析结果</p>
        </div>
        <Link
          href="/onboarding"
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          ✏️ 修改问卷
        </Link>
      </div>

      {/* Business Profile Card */}
      <div className="bg-gradient-to-br from-brand-900 to-brand-700 rounded-2xl p-8 text-white mb-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="text-sm opacity-80 mb-1">您的商家类型</div>
            <h2 className="text-3xl font-bold mb-2">{businessProfile.type}</h2>
            <p className="opacity-90">{businessProfile.description}</p>
          </div>
          <div className="text-5xl">{businessProfile.icon}</div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs opacity-70 mb-1">经验等级</div>
            <div className="font-bold text-lg">{businessProfile.experience}</div>
          </div>
          <div>
            <div className="text-xs opacity-70 mb-1">风险偏好</div>
            <div className="font-bold text-lg">{businessProfile.risk}</div>
          </div>
          <div>
            <div className="text-xs opacity-70 mb-1">内容能力</div>
            <div className="font-bold text-lg">{businessProfile.content}</div>
          </div>
          <div>
            <div className="text-xs opacity-70 mb-1">推荐套餐</div>
            <div className="font-bold text-lg">{businessProfile.recommendation}</div>
          </div>
        </div>
      </div>

      {/* Detail Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Business Model */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>💼</span> 商业模式
          </h3>
          <p className="text-gray-700 mb-3">
            {formatBusinessType(data.businessType)}
          </p>
          {data.businessDescription && (
            <p className="text-sm text-gray-600 italic border-l-2 border-brand-200 pl-3">
              {data.businessDescription}
            </p>
          )}
        </div>

        {/* Sales Channels */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>🛍️</span> 销售渠道
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.salesChannels?.map((c) => (
              <span key={c} className="px-3 py-1 bg-brand-50 text-brand-900 rounded-full text-sm">
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* Marketing */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>📣</span> 推广渠道
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.marketingPlatforms?.map((p) => (
              <span key={p} className="px-3 py-1 bg-amber-50 text-amber-900 rounded-full text-sm">
                {p}
              </span>
            ))}
          </div>
        </div>

        {/* Niche */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>🎯</span> 产品领域
          </h3>
          <p className="text-gray-700 mb-1">领域: {data.niche || '未填写'}</p>
          <p className="text-gray-700 mb-1">类别: {data.category || '未填写'}</p>
          <p className="text-gray-700">目标受众: {data.targetAudience || '未填写'}</p>
        </div>

        {/* Experience */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>👤</span> 经验背景
          </h3>
          <p className="text-gray-700 mb-1">经验: {data.experienceYears || '未填写'} 年</p>
          <p className="text-gray-700 mb-1">团队: {formatTeamSize(data.teamSize)}</p>
          {data.biggestChallenge && (
            <p className="text-sm text-gray-600 italic mt-2 border-l-2 border-gray-200 pl-3">
              挑战: {data.biggestChallenge}
            </p>
          )}
        </div>

        {/* Content Creation */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>🎨</span> 内容创作能力
          </h3>
          <p className="text-gray-700 mb-2">整体水平: {formatContentLevel(data.contentCreationLevel)}</p>
          <div className="flex flex-wrap gap-2">
            {data.videoCapability && <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded text-xs">📹 视频</span>}
            {data.photoCapability && <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">📸 摄影</span>}
            {data.copywritingCapability && <span className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs">✍️ 文案</span>}
          </div>
        </div>

        {/* Live Commerce */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 md:col-span-2">
          <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span>🎥</span> 直播电商计划
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600 mb-2">直播平台:</p>
              <div className="flex flex-wrap gap-2">
                {data.livePlatforms?.map((p) => (
                  <span key={p} className="px-3 py-1 bg-pink-50 text-pink-700 rounded-full text-sm">
                    {p}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">内容类型:</p>
              <div className="flex flex-wrap gap-2">
                {data.contentTypes?.map((t) => (
                  <span key={t} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-2xl p-6 mt-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <span>💡</span> AI 个性化建议
        </h3>
        <ul className="space-y-3">
          {businessProfile.recommendations.map((rec, idx) => (
            <li key={idx} className="flex items-start gap-3 text-gray-700">
              <span className="text-purple-600 font-bold">•</span>
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </DashboardLayout>
  );
}

// Helper functions
function formatBusinessType(type: string | undefined): string {
  const map: Record<string, string> = {
    dropshipping: 'Dropshipping 代发货',
    amazon_fba: 'Amazon FBA',
    private_label: 'Private Label 自有品牌',
    wholesale: 'Wholesale 批发',
    b2b_trade: 'B2B 企业贸易',
    d2c_brand: 'D2C 直销品牌',
    other: '其他',
  };
  return map[type || ''] || type || '未填写';
}

function formatTeamSize(size: string | undefined): string {
  const map: Record<string, string> = {
    solo: '独立运营',
    '2-5': '2-5 人',
    '6-20': '6-20 人',
    '21-50': '21-50 人',
    '>50': '50+ 人',
  };
  return map[size || ''] || size || '未填写';
}

function formatContentLevel(level: string | undefined): string {
  const map: Record<string, string> = {
    none: '无内容创作能力',
    basic: '基础水平',
    intermediate: '中等水平',
    advanced: '高级水平',
    professional: '专业水平',
  };
  return map[level || ''] || level || '未填写';
}

function generateBusinessProfile(data: OnboardingData) {
  // 根据用户回答生成画像
  let type = '新兴卖家';
  let icon = '🌱';
  let description = '正在探索跨境电商的新手卖家';

  // 根据商业模式
  if (data.businessType === 'amazon_fba') {
    type = '亚马逊 FBA 卖家';
    icon = '📮';
    description = '专注于亚马逊平台，使用 FBA 物流服务';
  } else if (data.businessType === 'private_label') {
    type = '自有品牌创业者';
    icon = '🏷️';
    description = '打造自主品牌，贴牌生产，长期发展';
  } else if (data.businessType === 'dropshipping') {
    type = '代发货运营商';
    icon = '📦';
    description = '轻资产模式，快速测试产品市场';
  } else if (data.businessType === 'wholesale') {
    type = '批发贸易商';
    icon = '🏬';
    description = '批量采购，规模化运营';
  } else if (data.businessType === 'b2b_trade') {
    type = 'B2B 企业贸易';
    icon = '🤝';
    description = '企业对企业贸易，大宗交易';
  } else if (data.businessType === 'd2c_brand') {
    type = 'D2C 品牌主理人';
    icon = '🎯';
    description = '直接面向消费者，打造品牌认知';
  }

  // Experience level
  let experience = '新手';
  if (data.experienceYears === '3-5' || data.experienceYears === '5-10') experience = '资深';
  else if (data.experienceYears === '>10') experience = '专家';
  else if (data.experienceYears === '1-3') experience = '有经验';

  // Risk
  let risk = '稳健型';
  if (data.riskLevel === 'aggressive' || data.riskLevel === 'very_aggressive') risk = '进取型';
  else if (data.riskLevel === 'conservative') risk = '保守型';

  // Content
  let content = formatContentLevel(data.contentCreationLevel);

  // Recommendation
  let recommendation = data.memberTier || 'pro';

  // Generate personalized recommendations
  const recommendations: string[] = [];

  if (data.businessType === 'dropshipping') {
    recommendations.push('建议优先使用批量验证功能，快速测试多个产品，找到有潜力的选品');
  }
  if (data.salesChannels?.includes('amazon')) {
    recommendations.push('亚马逊平台竞争激烈，建议使用 Listing 优化功能提升转化率');
  }
  if (data.marketingPlatforms?.includes('tiktok_ads')) {
    recommendations.push('TikTok 视频广告效果好，建议生成 3-5 条不同风格的 UGC 视频');
  }
  if (data.contentCreationLevel === 'none' || data.contentCreationLevel === 'basic') {
    recommendations.push('您的内容创作能力还有提升空间，建议使用 AI 视频生成工具降低成本');
  }
  if (data.livePlatforms?.includes('tiktok')) {
    recommendations.push('TikTok 直播带货是跨境电商新趋势，建议尝试 TikTok Shop 对接');
  }
  if (data.teamSize === 'solo') {
    recommendations.push('独立运营建议使用批量验证 + 自动化工具，最大化单人效率');
  }

  if (recommendations.length === 0) {
    recommendations.push('根据您的业务特点，推荐使用 Pro 会员享受全部功能');
    recommendations.push('建议每周至少验证 2-3 个产品，持续发现蓝海机会');
  }

  return {
    type,
    icon,
    description,
    experience,
    risk,
    content,
    recommendation,
    recommendations,
  };
}
