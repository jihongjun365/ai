'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import {
  createAffiliateLink,
  getAffiliateStats,
  getAffiliateUrl,
  generateShareText,
  processAffiliateSignup,
  type AffiliateLink,
} from '@/lib/affiliate';

export default function AffiliatePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [link, setLink] = useState<AffiliateLink | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'overview' | 'links' | 'history'>('overview');

  useEffect(() => {
    if (user) {
      const existingLink = createAffiliateLink(user.id);
      setLink(existingLink);
      setStats(getAffiliateStats(user.id));
    }
  }, [user]);

  const shareUrl = link ? getAffiliateUrl(link.code) : '';
  const shareText = link && stats ? generateShareText(link.code, stats) : '';

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const referralLink = link ? getAffiliateUrl(link.code) : '';

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">💰 分享计划</h1>
        <p className="text-gray-600">邀请朋友加入，赚取 25% 持续佣金</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">邀请人数</div>
          <div className="text-3xl font-bold text-gray-900">{stats?.totalSignups || 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">点击次数</div>
          <div className="text-3xl font-bold text-gray-900">{stats?.totalClicks || 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">累计佣金</div>
          <div className="text-3xl font-bold text-emerald-600">
            ${stats?.totalEarnings?.toFixed(2) || '0.00'}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">待结算</div>
          <div className="text-3xl font-bold text-amber-600">
            ${stats?.pendingAmount?.toFixed(2) || '0.00'}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {(['overview', 'links', 'history'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t
                ? 'bg-brand-900 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t === 'overview' ? '📊 概览' : t === 'links' ? '🔗 我的链接' : '📋 佣金记录'}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* How it works */}
          <div className="bg-gradient-to-br from-brand-50 to-white rounded-2xl border border-brand-200 p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">🎯 如何赚钱？</h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-brand-900 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">1</div>
                <h3 className="font-semibold text-gray-900 mb-1">分享链接</h3>
                <p className="text-sm text-gray-600">复制你的专属邀请链接，分享给朋友</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-brand-900 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">2</div>
                <h3 className="font-semibold text-gray-900 mb-1">朋友注册</h3>
                <p className="text-sm text-gray-600">朋友通过你的链接注册并开始使用</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-brand-900 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">3</div>
                <h3 className="font-semibold text-gray-900 mb-1">朋友付费</h3>
                <p className="text-sm text-gray-600">朋友订阅付费套餐</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">💰</div>
                <h3 className="font-semibold text-emerald-900 mb-1">赚取佣金</h3>
                <p className="text-sm text-gray-600">你获得 25% 持续佣金，朋友续费你就一直赚</p>
              </div>
            </div>
          </div>

          {/* Share Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">🔗 你的专属链接</h2>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-sm font-mono"
              />
              <button
                onClick={() => copyToClipboard(shareUrl)}
                className={`px-6 py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-brand-900 text-white hover:bg-brand-800'
                }`}
              >
                {copied ? '✓ 已复制' : '复制链接'}
              </button>
            </div>
            
            {/* Social Share */}
            <div className="flex gap-3">
              <button
                onClick={() => copyToClipboard(shareText)}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
              >
                📋 复制推广文案
              </button>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent('我在用 VerifyKit 做跨境电商选品验证，AI 帮你判断产品能不能卖！')}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
              >
                🐦 分享到 Twitter
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent('推荐一个跨境电商选品工具')}&body=${encodeURIComponent(shareText)}`}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-2"
              >
                📧 邮件分享
              </a>
            </div>
          </div>

          {/* Rewards */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">🎁 邀请奖励</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <h3 className="font-bold text-amber-900 mb-2">🥉 5 人</h3>
                <p className="text-2xl font-bold text-amber-600 mb-1">+3 次免费验证</p>
                <p className="text-sm text-amber-700">邀请 5 位朋友注册</p>
                <div className="mt-3 bg-amber-100 rounded-full h-2">
                  <div className="bg-amber-500 rounded-full h-2" style={{ width: `${Math.min(((stats?.totalSignups || 0) / 5) * 100, 100)}%` }}></div>
                </div>
                <p className="text-xs text-amber-600 mt-1">{stats?.totalSignups || 0}/5</p>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                <h3 className="font-bold text-purple-900 mb-2">🥈 15 人</h3>
                <p className="text-2xl font-bold text-purple-600 mb-1">+10 次免费验证</p>
                <p className="text-sm text-purple-700">邀请 15 位朋友注册</p>
                <div className="mt-3 bg-purple-100 rounded-full h-2">
                  <div className="bg-purple-500 rounded-full h-2" style={{ width: `${Math.min(((stats?.totalSignups || 0) / 15) * 100, 100)}%` }}></div>
                </div>
                <p className="text-xs text-purple-600 mt-1">{stats?.totalSignups || 0}/15</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <h3 className="font-bold text-emerald-900 mb-2">🥇 50 人</h3>
                <p className="text-2xl font-bold text-emerald-600 mb-1">Pro 会员 1 个月</p>
                <p className="text-sm text-emerald-700">邀请 50 位朋友注册</p>
                <div className="mt-3 bg-emerald-100 rounded-full h-2">
                  <div className="bg-emerald-500 rounded-full h-2" style={{ width: `${Math.min(((stats?.totalSignups || 0) / 50) * 100, 100)}%` }}></div>
                </div>
                <p className="text-xs text-emerald-600 mt-1">{stats?.totalSignups || 0}/50</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Links Tab */}
      {tab === 'links' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">🔗 推广链接</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">通用链接</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-sm font-mono"
                  />
                  <button
                    onClick={() => copyToClipboard(shareUrl)}
                    className="px-4 py-2.5 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
                  >
                    复制
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">邀请码</label>
                <div className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg font-mono text-lg font-bold text-brand-900">
                  {link?.code || 'N/A'}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">推广文案</label>
                <textarea
                  value={shareText}
                  readOnly
                  rows={6}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                />
                <button
                  onClick={() => copyToClipboard(shareText)}
                  className="mt-2 px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
                >
                  复制文案
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">📋 佣金记录</h2>
          {stats?.commissions?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">日期</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">类型</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">被邀请人</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">金额</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.commissions.map((comm: any) => (
                    <tr key={comm.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(comm.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                          {comm.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900">
                        User-{comm.referredUserId?.substring(0, 6)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600">
                        +${comm.amount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          comm.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {comm.status === 'paid' ? '已结算' : '待结算'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-4xl mb-3">📭</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">还没有佣金记录</h3>
              <p className="text-gray-600">分享你的链接给朋友，开始赚取佣金吧！</p>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
