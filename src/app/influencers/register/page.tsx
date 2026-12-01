'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { saveInfluencer, getInfluencerByUserId, type InfluencerPlatform } from '@/lib/influencer/system';
import { useLanguage } from '@/context/LanguageContext';

export default function InfluencerRegisterPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    platform: 'tiktok',
    accountUrl: '',
    followers: '',
    categories: [] as string[],
    bio: '',
    avgPrice: '',
    location: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const categoryOptions = lang === 'zh'
    ? ['美妆', '护肤', '时尚', '电子产品', '家居', '厨房', '健身', '宠物', '美食', '母婴', '汽车', '户外']
    : ['Beauty', 'Skincare', 'Fashion', 'Electronics', 'Home', 'Kitchen', 'Fitness', 'Pets', 'Food', 'Baby', 'Auto', 'Outdoor'];

  const handleCategoryToggle = (cat: string) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const handleSubmit = () => {
    setError('');
    if (!user) { setError(lang === 'zh' ? '请先登录后再保存创作者资料。' : 'Please sign in before saving your profile.'); return; }
    if (!formData.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()) || !formData.categories.length || !formData.followers.trim() || !Number.isSafeInteger(Number(formData.followers)) || Number(formData.followers) < 0 || !formData.avgPrice.trim() || !Number.isFinite(Number(formData.avgPrice)) || Number(formData.avgPrice) < 0) {
      setError(lang === 'zh' ? '请检查姓名、邮箱、粉丝数、报价和类目。' : 'Check your name, email, followers, price and categories.'); return;
    }
    try {
      const url = new URL(formData.accountUrl);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid URL');
      const existing = getInfluencerByUserId(user.id);
      saveInfluencer({
        id: existing?.id || crypto.randomUUID(), userId: user.id, name: formData.name.trim(), bio: formData.bio,
        platforms: [{ platform: formData.platform as InfluencerPlatform, username: url.href, followers: Number(formData.followers) }],
        niches: formData.categories, contentTypes: [], languages: [lang], pricing: { video30s: Number(formData.avgPrice) },
        stats: existing?.stats || { totalProjects: 0, completedProjects: 0, avgRating: 0, totalSales: 0, conversionRate: 0 },
        status: 'pending', verified: false, featured: false, createdAt: existing?.createdAt || new Date(), updatedAt: new Date(),
      });
      setSubmitted(true);
    } catch {
      setError(lang === 'zh' ? '保存失败，请检查账号链接或浏览器存储权限。' : 'Could not save. Check the account URL and browser storage permissions.');
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {lang === 'zh' ? '资料已保存至本地' : 'Profile saved locally'}
          </h1>
          <p className="text-gray-600 mb-6">
            {lang === 'zh'
              ? '当前为本地演示，资料仅保存在此浏览器；尚未提交人工审核，也不会发送邮件。'
              : 'Local demo only. Your profile is saved in this browser; no review or email has been triggered.'}
          </p>
          <Link href="/" className="text-blue-600 hover:text-blue-700 font-medium">
            {lang === 'zh' ? '← 返回首页' : '← Back to Home'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/" className="text-blue-600 hover:text-blue-700 text-sm">
            ← {lang === 'zh' ? '返回' : 'Back'}
          </Link>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {lang === 'zh' ? '📱 网红入驻申请' : '📱 Influencer Registration'}
          </h1>
          <p className="text-gray-600">
            {lang === 'zh'
              ? '加入 VerifyKit 平台，匹配品牌广告，用你的影响力赚钱'
              : 'Join VerifyKit platform, match brand campaigns, earn with your influence'}
          </p>
        </div>

        <p className="mb-4 bg-amber-50 p-3 rounded-lg text-sm text-amber-900">{lang === 'zh' ? '本地演示：请先登录。资料不会共享到其他设备或用户。' : 'Local demo: sign in first. Profiles are not shared across devices or users.'}</p>
        {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                s <= step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {s}
              </div>
              {s < 3 && <div className={`w-16 h-1 mx-2 ${s < step ? 'bg-blue-600' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {lang === 'zh' ? '基本信息' : 'Basic Information'}
              </h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '你的名字 / 昵称' : 'Your Name / Alias'} *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={lang === 'zh' ? '例如：Lily Chen' : 'e.g. Lily Chen'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '邮箱地址' : 'Email'} *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '所在地区' : 'Location'}
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={lang === 'zh' ? '例如：Los Angeles, CA' : 'e.g. Los Angeles, CA'}
                />
              </div>
              <button
                onClick={() => setStep(2)}
                className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
              >
                {lang === 'zh' ? '下一步 →' : 'Next →'}
              </button>
            </div>
          )}

          {/* Step 2: Platform Info */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {lang === 'zh' ? '平台信息' : 'Platform Information'}
              </h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '主要平台' : 'Main Platform'} *
                </label>
                <select
                  value={formData.platform}
                  onChange={(e) => setFormData({...formData, platform: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="tiktok">TikTok</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="xiaohongshu">{lang === 'zh' ? '小红书' : 'RED (Xiaohongshu)'}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '账号链接' : 'Account URL'} *
                </label>
                <input
                  type="url"
                  value={formData.accountUrl}
                  onChange={(e) => setFormData({...formData, accountUrl: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '粉丝数量' : 'Follower Count'} *
                </label>
                <input
                  type="text"
                  value={formData.followers}
                  onChange={(e) => setFormData({...formData, followers: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={lang === 'zh' ? '例如：10000' : 'e.g. 10000'}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '单条视频/帖子报价 (USD)' : 'Price per Post (USD)'}
                </label>
                <input
                  type="text"
                  value={formData.avgPrice}
                  onChange={(e) => setFormData({...formData, avgPrice: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 500"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                >
                  ← {lang === 'zh' ? '上一步' : 'Previous'}
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  {lang === 'zh' ? '下一步 →' : 'Next →'}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Categories */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {lang === 'zh' ? '内容领域' : 'Content Categories'}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {lang === 'zh'
                  ? '选择你擅长推广的产品类目（可多选）'
                  : 'Select your content categories (multiple allowed)'}
              </p>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map(cat => (
                  <button
                    key={cat}
                    onClick={() => handleCategoryToggle(cat)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                      formData.categories.includes(cat)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {lang === 'zh' ? '个人简介' : 'Bio'}
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({...formData, bio: e.target.value})}
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={lang === 'zh'
                    ? '介绍一下你自己，你的内容风格...'
                    : 'Tell us about yourself and your content style...'
                  }
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
                >
                  ← {lang === 'zh' ? '上一步' : 'Previous'}
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-bold hover:opacity-90"
                >
                  {lang === 'zh' ? '🚀 提交申请' : '🚀 Submit Application'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Benefits */}
        <div className="mt-8 bg-blue-50 rounded-xl p-6">
          <h3 className="font-bold text-blue-900 mb-3">
            {lang === 'zh' ? '加入 VerifyKit 你能获得什么？' : 'What You Get from VerifyKit?'}
          </h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>✓ {lang === 'zh' ? '免费匹配品牌合作广告' : 'Free brand campaign matching'}</li>
            <li>✓ {lang === 'zh' ? 'AI 智能推荐最适合你的产品' : 'AI recommends the best products for you'}</li>
            <li>✓ {lang === 'zh' ? '数据透明，快速结算' : 'Transparent data, fast payouts'}</li>
            <li>✓ {lang === 'zh' ? '专属客户经理支持' : 'Dedicated account manager support'}</li>
            <li>✓ {lang === 'zh' ? '网红专属社区和培训' : 'Exclusive influencer community & training'}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
