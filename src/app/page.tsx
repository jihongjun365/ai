import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VK</span>
            </div>
            <span className="font-bold text-lg">VerifyKit</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#how" className="text-sm text-gray-600 hover:text-gray-900">
              How it works
            </a>
            <a href="#pricing" className="text-sm text-gray-600 hover:text-gray-900">
              Pricing
            </a>
            <Link href="/verify">
              <Button size="sm">Try Free →</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-20 px-6 bg-gradient-to-b from-brand-50 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white border rounded-full px-4 py-1.5 text-sm mb-6">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-gray-700">AI Product Validation OS for Cross-border Sellers</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-brand-900 mb-6 leading-tight">
            Know if it sells,
            <br />
            <span className="text-brand-600">before you spend.</span>
          </h1>

          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            AI-powered product validation with <strong>13-dimension scoring</strong>,{" "}
            <strong>video ad generation</strong>, <strong>multi-language listings</strong>, and{" "}
            <strong>ROI prediction</strong>. Save $300-5000+ per failed test.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link href="/verify">
              <Button size="lg">🚀 Start Your First Validation — Free</Button>
            </Link>
            <a href="#how">
              <Button variant="secondary" size="lg">See How It Works</Button>
            </a>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            <div>
              <div className="text-3xl font-bold text-brand-900">13</div>
              <div className="text-sm text-gray-600">Scoring Dimensions</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-brand-900">6</div>
              <div className="text-sm text-gray-600">Video Engines</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-brand-900">30min</div>
              <div className="text-sm text-gray-600">From idea to verdict</div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="py-16 px-6 bg-brand-900 text-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Traditional Validation vs VerifyKit
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white/10 rounded-xl p-8 border border-white/20">
              <h3 className="text-xl font-bold mb-4 opacity-70">❌ Traditional Way</h3>
              <div className="text-5xl font-bold mb-2 opacity-90">$2,000 - $5,000</div>
              <div className="text-lg mb-6 opacity-70">30 - 60 days</div>
              <ul className="space-y-3 text-sm">
                <li>✗ 达人样片 $500/条</li>
                <li>✗ 小批量备货 $1000+</li>
                <li>✗ 广告测试 $1000+</li>
                <li>✗ 人工分析，主观判断</li>
                <li>✗ 失败 = 钱全打水漂</li>
              </ul>
            </div>
            <div className="bg-amber-400 text-brand-900 rounded-xl p-8">
              <h3 className="text-xl font-bold mb-4">✨ VerifyKit</h3>
              <div className="text-5xl font-bold mb-2">$15</div>
              <div className="text-lg mb-6 opacity-80">30 minutes</div>
              <ul className="space-y-3 text-sm">
                <li>✓ AI 生成测试视频，零达人成本</li>
                <li>✓ 无需备货，先验证再投入</li>
                <li>✓ AI 投放模拟，预估 ROI</li>
                <li>✓ 13 维度客观评分</li>
                <li>✓ 失败 = 只花 $15，立即换品</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">How it works</h2>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: "1",
                title: "Import Product",
                desc: "URL, image, or just a product name",
                icon: "📦",
              },
              {
                step: "2",
                title: "AI Scoring",
                desc: "13 dimensions analyzed, GO/KILL verdict",
                icon: "📊",
              },
              {
                step: "3",
                title: "Generate Assets",
                desc: "Video ads + multi-language listings",
                icon: "🎬",
              },
              {
                step: "4",
                title: "Get Decision",
                desc: "ROI prediction + actionable next steps",
                icon: "💡",
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="text-4xl mb-3">{item.icon}</div>
                <div className="text-xs font-bold text-brand-600 mb-2">STEP {item.step}</div>
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="py-16 px-6 bg-white border-y">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">
            Not just data. A complete validation system.
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
            Other tools show you what's selling. We tell you if YOU can sell it —
            with everything you need to test it.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: "🎯",
                title: "13-Dimension Scoring",
                desc: "9 core (Evaly-inspired) + 4 cross-border exclusive (tariff, logistics, compliance, supply chain)",
              },
              {
                icon: "🎬",
                title: "6 Video Engines",
                desc: "Kling 3.0/4.0, Veo 3.1, Hailuo, Seedance. Automatic routing by budget and style.",
              },
              {
                icon: "📝",
                title: "Multi-Language Listings",
                desc: "SEO / Conversion / Balanced versions. 6 languages. Amazon, TikTok, Shopify optimized.",
              },
              {
                icon: "💰",
                title: "ROI Simulation",
                desc: "Based on platform benchmarks + your score. Predict CTR, conversion, ROAS, break-even CPA.",
              },
              {
                icon: "🌐",
                title: "Cross-Border First",
                desc: "Built for Chinese sellers going global. Tariff, logistics, 1688 supply chain — all calculated.",
              },
              {
                icon: "📊",
                title: "Clear Verdict",
                desc: "GREENLIGHT / GO / FIX / KILL. No ambiguity. Decisive answers with clear reasoning.",
              },
            ].map((item) => (
              <div key={item.title} className="p-6 rounded-xl border hover:border-brand-300 transition-colors">
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Simple, usage-based pricing</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { name: "Free", price: "$0", credits: "1 validation", features: ["1 validation", "Score + verdict", "1 video", "Basic report"], cta: "Start Free" },
              { name: "Starter", price: "$29", credits: "5 validations", features: ["5 validations/mo", "3 videos each", "3 listings", "ROI prediction"], cta: "Get Started" },
              { name: "Pro", price: "$99", credits: "15 validations", features: ["15 validations/mo", "5 videos each", "All languages", "Priority support"], cta: "Go Pro", popular: true },
              { name: "Team", price: "$249", credits: "50 validations", features: ["50 validations/mo", "API access", "Bulk import", "Team seats"], cta: "Contact Sales" },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`p-6 rounded-xl border ${
                  plan.popular ? "border-brand-600 ring-2 ring-brand-200 relative" : "border-gray-200"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    POPULAR
                  </div>
                )}
                <h3 className="font-bold text-lg mb-1">{plan.name}</h3>
                <div className="text-3xl font-bold mb-1">{plan.price}</div>
                <div className="text-sm text-gray-500 mb-4">{plan.credits}/mo</div>
                <ul className="space-y-2 text-sm mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/verify">
                  <Button
                    variant={plan.popular ? "primary" : "secondary"}
                    className="w-full"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-brand-900 text-white text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl font-bold mb-4">
            Stop guessing. Start validating.
          </h2>
          <p className="text-lg opacity-80 mb-8">
            Join 1,000+ cross-border sellers who validate before they invest.
          </p>
          <Link href="/verify">
            <Button size="lg" className="bg-amber-400 text-brand-900 hover:bg-amber-300">
              🚀 Start Your First Validation — Free
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t text-center text-sm text-gray-500">
        <p>
          © 2026 VerifyKit. Built for cross-border sellers. 10 years of IT expertise, distilled.
        </p>
      </footer>
    </div>
  );
}
