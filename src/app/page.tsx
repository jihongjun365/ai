'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [productName, setProductName] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');

  const handleQuickCheck = () => {
    if (!productName || !targetPrice || !costPrice) {
      alert('请填写完整信息');
      return;
    }
    // 跳转到验证页面，带上参数
    const params = new URLSearchParams({
      productName,
      targetPrice,
      costPrice,
    });
    router.push(`/verify?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">💰</span>
            </div>
            <span className="font-bold text-xl text-gray-900">VerifyKit</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/marketplace" className="text-sm text-gray-600 hover:text-gray-900">
              网红市场
            </Link>
            <Link href="/pricing" className="text-sm text-gray-600 hover:text-gray-900">
              定价
            </Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
              登录
            </Link>
            <Link
              href="/register"
              className="px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              免费试用
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section - 直接展示赚钱计算器 */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            30秒告诉你<br />
            <span className="text-emerald-600">这个产品能不能赚钱</span>
          </h1>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            不用猜、不用赌。AI 帮你算清楚：能不能卖、能赚多少、怎么卖。
          </p>

          {/* Quick Calculator */}
          <div className="bg-gradient-to-br from-emerald-50 to-white border-2 border-emerald-200 rounded-2xl p-8 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              💰 立即计算你能赚多少
            </h3>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">产品名称</label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="例如：便携式搅拌杯"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">售价 ($)</label>
                <input
                  type="number"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="29.99"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">成本 ($)</label>
                <input
                  type="number"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="8.50"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>
            <button
              onClick={handleQuickCheck}
              className="w-full py-4 bg-emerald-600 text-white rounded-lg text-lg font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-xl"
            >
              🚀 立即计算（免费）
            </button>
            <p className="text-sm text-gray-500 mt-3">
              无需注册，30秒出结果。已有 <span className="font-bold text-emerald-600">12,847</span> 个卖家使用
            </p>
          </div>
        </div>
      </section>

      {/* Social Proof - 成功案例 */}
      <section className="py-16 px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            他们用 VerifyKit 赚了多少钱？
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-2xl">
                  👨‍💼
                </div>
                <div>
                  <div className="font-bold text-gray-900">张先生</div>
                  <div className="text-sm text-gray-500">亚马逊 FBA 卖家</div>
                </div>
              </div>
              <div className="text-3xl font-bold text-emerald-600 mb-2">$52,340</div>
              <p className="text-sm text-gray-600">
                "用 VerifyKit 验证了 23 个产品，5 个 GREENLIGHT，现在月利润 $10,000+"
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
                  👩‍💼
                </div>
                <div>
                  <div className="font-bold text-gray-900">李女士</div>
                  <div className="text-sm text-gray-500">TikTok Shop 卖家</div>
                </div>
              </div>
              <div className="text-3xl font-bold text-emerald-600 mb-2">$38,900</div>
              <p className="text-sm text-gray-600">
                "Avoided 12 个 KILL 产品，省了 $36,000 广告费。现在专做 GREENLIGHT 产品"
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-2xl">
                  👨‍💼
                </div>
                <div>
                  <div className="font-bold text-gray-900">王先生</div>
                  <div className="text-sm text-gray-500">Shopify 独立站</div>
                </div>
              </div>
              <div className="text-3xl font-bold text-emerald-600 mb-2">$67,500</div>
              <p className="text-sm text-gray-600">
                "通过网红市场找到 15 个带货网红，3 个月销售额突破 $67,500"
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Value Proposition - 3 个核心问题 */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            我们只帮你解决 3 个问题
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
            不复杂、不绕弯。直接告诉你答案。
          </p>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
                ✅
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">能不能卖？</h3>
              <p className="text-gray-600">
                AI 分析市场、竞争、趋势，给你 GO 或 KILL 的明确答案
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
                💰
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">能赚多少？</h3>
              <p className="text-gray-600">
                精确计算利润率、ROI、回本周期，让你心里有数
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">
                🚀
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">怎么卖？</h3>
              <p className="text-gray-600">
                推荐最适合的平台、推广方式、甚至帮你找网红带货
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ROI Calculator - 展示能帮用户赚多少 */}
      <section className="py-16 px-6 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            用 VerifyKit，你能省多少、赚多少？
          </h2>
          <div className="grid md:grid-cols-3 gap-8 my-12">
            <div>
              <div className="text-5xl font-bold mb-2">$1,000+</div>
              <div className="text-emerald-200">每次避开 KILL 产品省下的钱</div>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">30 分钟</div>
              <div className="text-emerald-200">从 3 天缩短到 30 分钟的选品时间</div>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">68%</div>
              <div className="text-emerald-200">GREENLIGHT 产品的成功率</div>
            </div>
          </div>
          <Link
            href="/register"
            className="inline-block px-8 py-4 bg-white text-emerald-600 rounded-lg text-lg font-bold hover:bg-gray-100 transition-colors shadow-xl"
          >
            立即免费试用 →
          </Link>
        </div>
      </section>

      {/* How it works - 极简流程 */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            3 步开始赚钱
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">输入产品</h3>
              <p className="text-gray-600">
                产品名、售价、成本。3 个信息就够了。
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">30秒出结果</h3>
              <p className="text-gray-600">
                AI 告诉你：能不能卖、能赚多少、怎么卖。
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-600 text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">开始赚钱</h3>
              <p className="text-gray-600">
                按建议执行，或者直接找网红帮你卖。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            别再赌了，用数据赚钱
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            第一次验证完全免费。30秒看到结果，不满意不收钱。
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/register"
              className="px-8 py-4 bg-emerald-600 text-white rounded-lg text-lg font-bold hover:bg-emerald-700 transition-colors shadow-lg"
            >
              免费开始 →
            </Link>
            <Link
              href="/verify"
              className="px-8 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-lg text-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              无需注册，立即试用
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-gray-200">
        <div className="max-w-6xl mx-auto text-center text-sm text-gray-500">
          <p>© 2026 VerifyKit. 帮跨境电商卖家用数据赚钱。</p>
        </div>
      </footer>
    </div>
  );
}
