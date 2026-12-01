'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/context/LanguageContext';

export default function HomePage() {
  const { lang, setLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState('dropshipping');

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50">
      {/* Sticky Header with Language Switch */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/95 backdrop-blur-sm shadow-md' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">VK</span>
              </div>
              <span className="font-bold text-xl text-gray-900">VerifyKit</span>
              <span className="hidden sm:inline-block px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">
                BETA
              </span>
            </div>
            
            <div className="hidden md:flex items-center gap-6">
              <a href="#features" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                {lang === 'zh' ? '功能' : 'Features'}
              </a>
              <a href="#influencer" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                {lang === 'zh' ? '网红平台' : 'Influencers'}
              </a>
              <Link href="/agents" className="text-sm font-semibold text-indigo-600">{lang === 'zh' ? '智能体研究室' : 'Agent Lab'}</Link>
              <a href="#pricing" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
                {t('pricing')}
              </a>
              <Link href="/collaborate" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                {lang === 'zh' ? '合作工作台' : 'Collaboration Hub'}
              </Link>
            </div>

            <div className="flex items-center gap-3">
              {/* Language Switch Button */}
              <button
                onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
                className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{lang === 'zh' ? 'EN' : '中'}</span>
              </button>
              <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 transition-colors hidden sm:block">
                {t('login')}
              </Link>
              <Link 
                href="/register" 
                className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-all shadow-sm hover:shadow-md"
              >
                {t('register')}
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <Link href="/collaborate" className="mx-auto mb-5 block w-fit rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {lang === 'zh' ? '进入合作工作台 · 卖家发单 / 创作者接单 →' : 'Collaboration Hub · Post a brief / Find a project →'}
            </Link>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-full mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-sm font-medium text-emerald-700">
                {lang === 'zh' ? '已有 12,847+ 卖家使用 · 节省 $2.4M+ 广告费' : 'Trusted by 12,847+ sellers · $2.4M+ saved'}
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              {lang === 'zh' ? (
                <>停止盲目选品<br /><span className="bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent">AI 验证 + 网红带货，双引擎赚钱</span></>
              ) : (
                <>Stop Guessing<br /><span className="bg-gradient-to-r from-emerald-600 to-emerald-500 bg-clip-text text-transparent">AI Validation + Influencer Marketing</span></>
              )}
            </h1>

            {/* Subheadline */}
            <p className="text-lg sm:text-xl text-gray-600 mb-10 leading-relaxed max-w-3xl mx-auto">
              {lang === 'zh'
                ? 'AI 分析产品可行性，告诉你能不能卖、能赚多少。智能匹配 KOC 网红帮你带货推广，一站式从验证到变现。'
                : 'AI analyzes product viability — can it sell? How much profit? Smart matching with KOC influencers to promote your products. All-in-one from validation to revenue.'
              }
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link 
                href="/verify" 
                className="w-full sm:w-auto px-8 py-4 bg-emerald-600 text-white rounded-xl text-lg font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
              >
                🚀 {lang === 'zh' ? '立即免费验证' : 'Verify Product Free'}
              </Link>
              <Link 
                href="/influencers"
                className="w-full sm:w-auto px-8 py-4 bg-white text-gray-700 rounded-xl text-lg font-semibold border-2 border-gray-200 hover:border-emerald-300 hover:text-emerald-700 transition-all"
              >
                🎯 {lang === 'zh' ? '匹配网红带货' : 'Match Influencers'}
              </Link>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                </svg>
                <span>{lang === 'zh' ? '30 秒出结果' : 'Results in 30s'}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                </svg>
                <span>{lang === 'zh' ? '免费试用 3 次' : '3 free trials'}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                </svg>
                <span>{lang === 'zh' ? '无需信用卡' : 'No credit card'}</span>
              </div>
            </div>
          </div>

          {/* Hero Demo */}
          <div className="mt-20 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent z-10 pointer-events-none"></div>
            <div className="bg-gradient-to-br from-emerald-100 to-blue-100 rounded-3xl p-4 sm:p-8 shadow-2xl border border-gray-200">
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg sm:text-2xl font-bold text-gray-900">
                    {lang === 'zh' ? '📊 产品验证报告示例' : '📊 Sample Verification Report'}
                  </h3>
                  <div className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-semibold">
                    GREENLIGHT
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-3 sm:gap-6">
                  <div className="text-center p-3 sm:p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl">
                    <div className="text-3xl sm:text-5xl font-bold text-emerald-600 mb-1 sm:mb-2">82</div>
                    <div className="text-xs sm:text-sm text-gray-600">{lang === 'zh' ? '综合评分' : 'Score'}/100</div>
                  </div>
                  <div className="text-center p-3 sm:p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                    <div className="text-3xl sm:text-5xl font-bold text-blue-600 mb-1 sm:mb-2">71.7%</div>
                    <div className="text-xs sm:text-sm text-gray-600">{lang === 'zh' ? '净利润率' : 'Net Margin'}</div>
                  </div>
                  <div className="text-center p-3 sm:p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                    <div className="text-3xl sm:text-5xl font-bold text-purple-600 mb-1 sm:mb-2">450</div>
                    <div className="text-xs sm:text-sm text-gray-600">{lang === 'zh' ? '预估月销量' : 'Est. Monthly'}</div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700 text-sm sm:text-base">{lang === 'zh' ? '利润率' : 'Profit Margin'}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 sm:w-32 bg-gray-200 rounded-full h-2">
                        <div className="bg-emerald-500 h-2 rounded-full" style={{width: '85%'}}></div>
                      </div>
                      <span className="font-bold text-gray-900 text-sm">85/100</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700 text-sm sm:text-base">{lang === 'zh' ? '需求量' : 'Demand'}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 sm:w-32 bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{width: '78%'}}></div>
                      </div>
                      <span className="font-bold text-gray-900 text-sm">78/100</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium text-gray-700 text-sm sm:text-base">{lang === 'zh' ? '竞争度' : 'Competition'}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-24 sm:w-32 bg-gray-200 rounded-full h-2">
                        <div className="bg-amber-500 h-2 rounded-full" style={{width: '65%'}}></div>
                      </div>
                      <span className="font-bold text-gray-900 text-sm">65/100</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-2">12,847+</div>
              <div className="text-sm text-gray-600">{lang === 'zh' ? '产品已验证' : 'Products Verified'}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-2">$2.4M+</div>
              <div className="text-sm text-gray-600">{lang === 'zh' ? '节省广告费' : 'Ad Spend Saved'}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-2">68%</div>
              <div className="text-sm text-gray-600">{lang === 'zh' ? '失败产品被拦截' : 'Failed Products Blocked'}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-2">4.9/5</div>
              <div className="text-sm text-gray-600">{lang === 'zh' ? '用户评分' : 'User Rating'}</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4">
              {lang === 'zh' ? '工作原理' : 'How It Works'}
            </h2>
            <p className="text-xl text-gray-600">
              {lang === 'zh' ? '5 步完成产品验证，30 秒看到结果' : '5 steps to validate, results in 30 seconds'}
            </p>
          </div>

          {/* Business Model Tabs */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {[
              { id: 'dropshipping', label: 'Dropshipping', icon: '📦' },
              { id: 'amazon', label: 'Amazon FBA', icon: '🛒' },
              { id: 'tiktok', label: 'TikTok Shop', icon: '🎵' },
              { id: 'private', label: 'Private Label', icon: '🏷️' },
              { id: 'wholesale', label: 'Wholesale', icon: '📊' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 sm:px-6 py-3 rounded-xl font-semibold transition-all text-sm sm:text-base ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-lg'
                    : 'bg-white text-gray-600 border-2 border-gray-200 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Steps */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 sm:gap-6">
            {(lang === 'zh' ? [
              { num: 1, title: '输入产品信息', desc: '产品名称、价格、成本' },
              { num: 2, title: '选择平台', desc: 'Amazon、TikTok、Shopify' },
              { num: 3, title: 'AI 分析', desc: '5 维度评分 + 市场数据' },
              { num: 4, title: '获得判定', desc: 'GO / FIX / KILL' },
              { num: 5, title: '匹配网红', desc: '智能匹配 KOC 带货' },
            ] : [
              { num: 1, title: 'Input Product', desc: 'Name, price, cost' },
              { num: 2, title: 'Select Platform', desc: 'Amazon, TikTok, Shopify' },
              { num: 3, title: 'AI Analysis', desc: '5 dimensions + market data' },
              { num: 4, title: 'Get Verdict', desc: 'GO / FIX / KILL' },
              { num: 5, title: 'Match Influencers', desc: 'Smart KOC matching' },
            ]).map((step) => (
              <div key={step.num} className="relative">
                <div className="bg-white rounded-xl p-4 sm:p-6 border-2 border-gray-100 hover:border-emerald-200 transition-all h-full">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold text-lg sm:text-xl mb-3 sm:mb-4">
                    {step.num}
                  </div>
                  <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-1 sm:mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== INFLUENCER PLATFORM SECTION ==================== */}
      <section id="influencer" className="py-20 bg-gradient-to-br from-purple-50 via-white to-emerald-50 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 border border-purple-200 rounded-full mb-4">
              <span className="text-sm font-medium text-purple-700">
                {lang === 'zh' ? '🔥 全新功能' : '🔥 New Feature'}
              </span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4">
              {t('influencer_title')}
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              {t('influencer_subtitle')}
            </p>
          </div>

          {/* Two Paths */}
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            {/* For Influencers */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border-2 border-purple-200 hover:border-purple-400 transition-all shadow-lg">
              <h3 className="text-xl sm:text-2xl font-bold text-purple-900 mb-3">
                {t('influencer_for_creator')}
              </h3>
              <p className="text-gray-600 mb-6">
                {t('influencer_for_creator_desc')}
              </p>
              <ul className="space-y-2 mb-6 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '免费加入，0 门槛' : 'Free to join, zero barriers'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? 'AI 自动匹配最适合的品牌广告' : 'AI auto-matches the best brand campaigns'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '数据透明，快速结算' : 'Transparent data, fast payouts'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '支持 TikTok / Instagram / YouTube / 小红书' : 'Support TikTok / Instagram / YouTube / RED'}
                </li>
              </ul>
              <Link
                href="/influencers/register"
                className="block w-full py-3 text-center bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition-colors"
              >
                {lang === 'zh' ? '📱 网红入驻申请' : '📱 Apply as Influencer'}
              </Link>
            </div>

            {/* For Sellers */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border-2 border-emerald-200 hover:border-emerald-400 transition-all shadow-lg">
              <h3 className="text-xl sm:text-2xl font-bold text-emerald-900 mb-3">
                {t('influencer_for_seller')}
              </h3>
              <p className="text-gray-600 mb-6">
                {t('influencer_for_seller_desc')}
              </p>
              <ul className="space-y-2 mb-6 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? 'AI 根据产品类目智能匹配网红' : 'AI matches influencers by product category'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '真实数据验证，不刷单不造假' : 'Real data verified, no fake engagement'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '按效果付费，ROI 可追踪' : 'Pay for results, ROI trackable'}
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  {lang === 'zh' ? '平台抽成仅 18%，行业最低' : 'Only 18% platform fee, lowest in industry'}
                </li>
              </ul>
              <Link
                href="/register"
                className="block w-full py-3 text-center bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors"
              >
                {lang === 'zh' ? '🏪 发布产品，匹配网红' : '🏪 Post Product, Match Influencers'}
              </Link>
            </div>
          </div>

          {/* Platform Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <div className="bg-white rounded-xl p-4 sm:p-6 text-center shadow">
              <div className="text-2xl sm:text-3xl font-bold text-purple-600 mb-1">3,400+</div>
              <div className="text-xs sm:text-sm text-gray-500">{t('influencer_stats_creators')}</div>
            </div>
            <div className="bg-white rounded-xl p-4 sm:p-6 text-center shadow">
              <div className="text-2xl sm:text-3xl font-bold text-emerald-600 mb-1">890+</div>
              <div className="text-xs sm:text-sm text-gray-500">{t('influencer_stats_brands')}</div>
            </div>
            <div className="bg-white rounded-xl p-4 sm:p-6 text-center shadow">
              <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">1,856</div>
              <div className="text-xs sm:text-sm text-gray-500">{t('influencer_stats_matches')}</div>
            </div>
            <div className="bg-white rounded-xl p-4 sm:p-6 text-center shadow">
              <div className="text-2xl sm:text-3xl font-bold text-orange-600 mb-1">$420K+</div>
              <div className="text-xs sm:text-sm text-gray-500">{t('influencer_stats_revenue')}</div>
            </div>
          </div>

          {/* Matching Process */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xl">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-8 text-center">
              {t('influencer_how_title')}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {(lang === 'zh' ? [
                { step: '1', title: '卖家发布产品', desc: '填写产品信息、预算、目标网红类型', icon: '📝' },
                { step: '2', title: 'AI 智能匹配', desc: '根据品类、风格、粉丝画像精准匹配', icon: '🤖' },
                { step: '3', title: '网红创作推广', desc: 'KOC 根据你的产品创作视频/图文内容', icon: '🎬' },
                { step: '4', title: '效果追踪结算', desc: '实时追踪数据，按效果付费，平台抽成 18%', icon: '💰' },
              ] : [
                { step: '1', title: 'Seller Posts Product', desc: 'Fill product info, budget, target type', icon: '📝' },
                { step: '2', title: 'AI Smart Matching', desc: 'Match by category, style, audience', icon: '🤖' },
                { step: '3', title: 'Influencer Creates', desc: 'KOCs create video/image content', icon: '🎬' },
                { step: '4', title: 'Track & Settle', desc: 'Real-time tracking, pay for results, 18% fee', icon: '💰' },
              ]).map((s) => (
                <div key={s.step} className="text-center">
                  <div className="text-4xl mb-3">{s.icon}</div>
                  <div className="w-8 h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-sm font-bold mx-auto mb-2">
                    {s.step}
                  </div>
                  <h4 className="font-bold text-gray-900 text-sm sm:text-base mb-1">{s.title}</h4>
                  <p className="text-xs sm:text-sm text-gray-500">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4">
              {lang === 'zh' ? '为什么选择 VerifyKit？' : 'Why VerifyKit?'}
            </h2>
            <p className="text-xl text-gray-600">
              {lang === 'zh' ? '产品验证 + 网红匹配，双引擎帮你赚钱' : 'Product validation + influencer matching, dual engine for your growth'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {(lang === 'zh' ? [
              { icon: '🎯', title: '利润优先，不是趋势优先', desc: '我们不追热点，我们分析你能不能赚钱。基于你的成本、平台、商业模式。' },
              { icon: '✅', title: '清晰的 GO/FIX/KILL 判定', desc: '不猜测，每个分析都有明确建议和背后的逻辑。' },
              { icon: '📊', title: '5 维度评分系统', desc: '利润率、需求量、竞争度、物流难度、退货风险，全方位评估。' },
              { icon: '🎬', title: '网红广告匹配', desc: '智能匹配最适合的 KOC 网红，帮你的产品带货推广，按效果付费。' },
              { icon: '💰', title: '早期拦截坏主意', desc: '大多数产品不应该上架。我们在你花广告费前告诉你真相。' },
              { icon: '🔄', title: '数据飞轮效应', desc: '真实销售数据反馈，预测越来越准，形成竞争壁垒。' },
            ] : [
              { icon: '🎯', title: 'Profit First, Not Trends', desc: 'We don\'t chase hype. We analyze if YOU can make money based on your costs, platform, and model.' },
              { icon: '✅', title: 'Clear GO/FIX/KILL Verdicts', desc: 'No guessing. Every analysis has a clear recommendation backed by data.' },
              { icon: '📊', title: '5-Dimension Scoring', desc: 'Profit margin, demand, competition, shipping difficulty, return risk — full evaluation.' },
              { icon: '🎬', title: 'Influencer Ad Matching', desc: 'Smart matching with KOC influencers to promote your products, pay for results.' },
              { icon: '💰', title: 'Intercept Bad Ideas Early', desc: 'Most products shouldn\'t be listed. We tell you the truth before you spend on ads.' },
              { icon: '🔄', title: 'Data Flywheel Effect', desc: 'Real sales data feedback makes predictions more accurate, building competitive moat.' },
            ]).map((feature, idx) => (
              <div key={idx} className="bg-gray-50 rounded-xl p-6 sm:p-8 border border-gray-100 hover:shadow-xl transition-all">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4">
              {lang === 'zh' ? '选择你的计划' : 'Choose Your Plan'}
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              {lang === 'zh' ? '从免费开始，按需升级' : 'Start free, upgrade as you grow'}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
            {/* Free */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border-2 border-gray-200">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">{lang === 'zh' ? '免费' : 'Free'}</h3>
              <p className="text-gray-600 mb-6">{lang === 'zh' ? '开始探索' : 'Start exploring'}</p>
              <div className="mb-6">
                <span className="text-4xl sm:text-5xl font-bold text-gray-900">$0</span>
                <span className="text-gray-600">/{lang === 'zh' ? '月' : 'mo'}</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm sm:text-base">
                <li className="flex items-start gap-3">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  <span className="text-gray-700">{lang === 'zh' ? '3 次产品验证/月' : '3 verifications/month'}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  <span className="text-gray-700">{lang === 'zh' ? '基础评分报告' : 'Basic scoring report'}</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-emerald-500 mt-0.5">✓</span>
                  <span className="text-gray-700">GO/FIX/KILL {lang === 'zh' ? '判定' : 'verdict'}</span>
                </li>
              </ul>
              <Link href="/register" className="block w-full py-3 text-center bg-gray-100 text-gray-900 rounded-lg font-semibold hover:bg-gray-200 transition-colors">
                {lang === 'zh' ? '免费开始' : 'Start Free'}
              </Link>
            </div>

            {/* Pro */}
            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-2xl p-6 sm:p-8 text-white relative shadow-2xl md:scale-105">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-yellow-400 text-gray-900 px-4 py-1 rounded-full text-sm font-bold">
                  {lang === 'zh' ? '最受欢迎' : 'Most Popular'}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold mb-2">{lang === 'zh' ? '专业版' : 'Pro'}</h3>
              <p className="text-emerald-100 mb-6">{lang === 'zh' ? '完整利润智能' : 'Full profit intelligence'}</p>
              <div className="mb-6">
                <span className="text-4xl sm:text-5xl font-bold">$99</span>
                <span className="text-emerald-100">/{lang === 'zh' ? '月' : 'mo'}</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm sm:text-base">
                <li className="flex items-start gap-3"><span className="text-white mt-0.5">✓</span><span>100 {lang === 'zh' ? '次验证/月' : 'verifications/mo'}</span></li>
                <li className="flex items-start gap-3"><span className="text-white mt-0.5">✓</span><span>{lang === 'zh' ? '5 维度完整评分' : '5-dimension scoring'}</span></li>
                <li className="flex items-start gap-3"><span className="text-white mt-0.5">✓</span><span>{lang === 'zh' ? '批量验证' : 'Batch validation'}</span></li>
                <li className="flex items-start gap-3"><span className="text-white mt-0.5">✓</span><span>{lang === 'zh' ? '网红匹配' : 'Influencer matching'}</span></li>
                <li className="flex items-start gap-3"><span className="text-white mt-0.5">✓</span><span>{lang === 'zh' ? '趋势分析' : 'Trend analysis'}</span></li>
              </ul>
              <Link href="/register" className="block w-full py-3 text-center bg-white text-emerald-600 rounded-lg font-bold hover:bg-gray-100 transition-colors">
                {lang === 'zh' ? '开始专业版' : 'Start Pro'}
              </Link>
            </div>

            {/* Enterprise */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border-2 border-gray-200">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">{lang === 'zh' ? '企业版' : 'Enterprise'}</h3>
              <p className="text-gray-600 mb-6">{lang === 'zh' ? '无限能力' : 'Unlimited power'}</p>
              <div className="mb-6">
                <span className="text-4xl sm:text-5xl font-bold text-gray-900">$299</span>
                <span className="text-gray-600">/{lang === 'zh' ? '月' : 'mo'}</span>
              </div>
              <ul className="space-y-3 mb-8 text-sm sm:text-base">
                <li className="flex items-start gap-3"><span className="text-emerald-500 mt-0.5">✓</span><span className="text-gray-700">{lang === 'zh' ? '无限验证' : 'Unlimited validations'}</span></li>
                <li className="flex items-start gap-3"><span className="text-emerald-500 mt-0.5">✓</span><span className="text-gray-700">API {lang === 'zh' ? '访问' : 'access'}</span></li>
                <li className="flex items-start gap-3"><span className="text-emerald-500 mt-0.5">✓</span><span className="text-gray-700">{lang === 'zh' ? '团队协作' : 'Team collaboration'}</span></li>
                <li className="flex items-start gap-3"><span className="text-emerald-500 mt-0.5">✓</span><span className="text-gray-700">{lang === 'zh' ? '专属客户经理' : 'Dedicated manager'}</span></li>
                <li className="flex items-start gap-3"><span className="text-emerald-500 mt-0.5">✓</span><span className="text-gray-700">{lang === 'zh' ? '高级网红匹配' : 'Advanced influencer matching'}</span></li>
              </ul>
              <Link href="/register" className="block w-full py-3 text-center bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors">
                {lang === 'zh' ? '联系销售' : 'Contact Sales'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4">
              {lang === 'zh' ? '常见问题' : 'FAQ'}
            </h2>
            <p className="text-xl text-gray-600">
              {lang === 'zh' ? '关于 VerifyKit 你需要知道的' : 'Everything you need to know about VerifyKit'}
            </p>
          </div>

          <div className="space-y-4">
            {(lang === 'zh' ? [
              { q: 'VerifyKit 分析什么？', a: '我们分析利润率、需求量、竞争度、物流难度、退货风险 5 个维度，结合实时市场数据，给你 GO/FIX/KILL 判定和详细报告。' },
              { q: '网红匹配平台怎么运作？', a: '卖家发布产品和预算 → AI 根据产品类目匹配最合适的 KOC 网红 → 网红创作推广内容 → 按效果付费，平台抽成 18%。' },
              { q: '我粉丝不多，能加入网红平台吗？', a: '当然可以！我们专注于 KOC（粉丝 1K-50K），粉丝少但互动率高的网红反而更受欢迎。品牌看重的是真实性和转化率，不是粉丝数。' },
              { q: '和其他工具有什么不同？', a: '其他工具帮你找产品，我们帮你决定是否应该卖 + 帮你找网红带货。我们是你的一站式赚钱伙伴。' },
              { q: '支持哪些平台？', a: '产品验证支持 Amazon FBA、TikTok Shop、Shopify 等所有主流平台。网红匹配支持 TikTok、Instagram、YouTube、小红书。' },
              { q: '可以退款吗？', a: '30 天内不满意全额退款，无需理由。' },
            ] : [
              { q: 'What does VerifyKit analyze?', a: 'We analyze 5 dimensions: profit margin, demand, competition, shipping difficulty, return risk. Combined with real-time market data, we give you GO/FIX/KILL verdict and detailed reports.' },
              { q: 'How does the influencer platform work?', a: 'Seller posts product & budget → AI matches best KOC influencers by category → Influencers create promotional content → Pay for results, 18% platform fee.' },
              { q: 'I don\'t have many followers, can I still join?', a: 'Absolutely! We focus on KOCs (1K-50K followers). Micro-influencers with high engagement rates are actually more popular. Brands value authenticity and conversion, not follower count.' },
              { q: 'How is this different from other tools?', a: 'Other tools help you find products. We help you decide if you should sell AND find influencers to promote. We\'re your all-in-one money-making partner.' },
              { q: 'What platforms are supported?', a: 'Product validation supports Amazon FBA, TikTok Shop, Shopify and all major platforms. Influencer matching supports TikTok, Instagram, YouTube, and RED (Xiaohongshu).' },
              { q: 'Can I get a refund?', a: 'Full refund within 30 days, no questions asked.' },
            ]).map((faq, idx) => (
              <details key={idx} className="group bg-white rounded-xl border border-gray-200 overflow-hidden">
                <summary className="flex items-center justify-between p-4 sm:p-6 cursor-pointer hover:bg-gray-50 transition-colors">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 pr-4">{faq.q}</h3>
                  <svg className="w-5 h-5 text-gray-500 group-open:rotate-180 transition-transform flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                  </svg>
                </summary>
                <div className="px-4 sm:px-6 pb-4 sm:pb-6 text-sm sm:text-base text-gray-600 leading-relaxed">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-6">
            {t('cta_title')}
          </h2>
          <p className="text-xl text-gray-600 mb-10">
            {t('cta_subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/verify" 
              className="w-full sm:w-auto px-10 py-5 bg-emerald-600 text-white rounded-xl text-lg font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-xl"
            >
              🚀 {t('cta_button')}
            </Link>
            <Link
              href="/influencers"
              className="w-full sm:w-auto px-10 py-5 bg-purple-600 text-white rounded-xl text-lg font-bold hover:bg-purple-700 transition-all shadow-lg hover:shadow-xl"
            >
              🎯 {lang === 'zh' ? '网红平台' : 'Influencer Platform'}
            </Link>
          </div>
          <p className="mt-6 text-sm text-gray-500">
            {lang === 'zh' ? '无需信用卡 · 30 秒出结果 · 30 天退款保证' : 'No credit card · 30s results · 30-day refund guarantee'}
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">VK</span>
                </div>
                <span className="font-bold text-xl">VerifyKit</span>
              </div>
              <p className="text-gray-400 text-sm">
                {lang === 'zh' ? 'AI 产品验证 + 网红广告匹配平台' : 'AI Product Validation + Influencer Ad Platform'}
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">{lang === 'zh' ? '产品' : 'Product'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/verify" className="hover:text-white transition-colors">{lang === 'zh' ? '产品验证' : 'Verify'}</Link></li>
                <li><Link href="/influencers" className="hover:text-white transition-colors">{lang === 'zh' ? '网红匹配' : 'Influencers'}</Link></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">{t('pricing')}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">{lang === 'zh' ? '网红' : 'Influencers'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/influencers/register" className="hover:text-white transition-colors">{lang === 'zh' ? '网红入驻' : 'Join as Creator'}</Link></li>
                <li><Link href="/influencers" className="hover:text-white transition-colors">{lang === 'zh' ? '网红市场' : 'Marketplace'}</Link></li>
                <li><a href="#" className="hover:text-white transition-colors">{lang === 'zh' ? '网红指南' : 'Creator Guide'}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">{lang === 'zh' ? '法律' : 'Legal'}</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">{lang === 'zh' ? '隐私政策' : 'Privacy'}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{lang === 'zh' ? '服务条款' : 'Terms'}</a></li>
                <li><a href="#" className="hover:text-white transition-colors">{lang === 'zh' ? '退款政策' : 'Refunds'}</a></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-gray-400">{t('footer_text')}</p>
            <button
              onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
              className="flex items-center gap-1 px-3 py-1.5 border border-gray-700 rounded-full text-sm text-gray-400 hover:text-white hover:border-gray-500 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {lang === 'zh' ? 'English' : '中文'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
