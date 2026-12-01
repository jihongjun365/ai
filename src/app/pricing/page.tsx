'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { purchaseCredits, CREDIT_PACKAGES } from '@/lib/credits';

export default function PricingPage() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);

  const handlePurchase = async (packageId: string) => {
    if (!user) {
      router.push('/login?redirect=/pricing');
      return;
    }

    setLoading(packageId);
    
    // Mock Stripe checkout
    if (confirm(`Purchase ${packageId} package? (Mock checkout - no real payment)`)) {
      await purchaseCredits(user.id, packageId);
      await refresh();
      alert('✅ Credits added successfully!');
      router.push('/dashboard/credits');
    }
    
    setLoading(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VK</span>
            </div>
            <span className="font-bold text-lg">VerifyKit</span>
          </Link>
          <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
            ← Back to Dashboard
          </Link>
        </div>
      </nav>

      {/* Pricing Content */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Simple, Usage-Based Pricing
          </h1>
          <p className="text-xl text-gray-600">
            Pay only for what you use. No hidden fees.
          </p>
        </div>

        {/* Credit Packages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {CREDIT_PACKAGES.map(pkg => (
            <div
              key={pkg.id}
              className={`bg-white rounded-xl border-2 p-8 ${
                pkg.popular ? 'border-brand-600 relative' : 'border-gray-200'
              }`}
            >
              {pkg.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
              )}

              <h3 className="text-xl font-bold text-gray-900 mb-2">{pkg.name}</h3>
              <div className="mb-6">
                <span className="text-5xl font-bold text-gray-900">${pkg.price}</span>
                <span className="text-gray-500 ml-2">one-time</span>
              </div>

              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-brand-600">{pkg.credits}</span>
                  <span className="text-gray-600">credits</span>
                </div>
                <p className="text-sm text-gray-500">
                  ≈ {Math.floor(pkg.credits / 23)} validations
                </p>
                <p className="text-sm text-gray-500">
                  ${((pkg.price / pkg.credits) * 23).toFixed(2)} per validation
                </p>
              </div>

              <ul className="space-y-2 mb-8 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  13-dimension scoring
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  AI video generation
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  Multi-language listings
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  ROI prediction
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✓</span>
                  History & comparison
                </li>
              </ul>

              <button
                onClick={() => handlePurchase(pkg.id)}
                disabled={loading === pkg.id}
                className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                  pkg.popular
                    ? 'bg-brand-900 text-white hover:bg-brand-800'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                } disabled:opacity-50`}
              >
                {loading === pkg.id ? 'Processing...' : `Buy ${pkg.name}`}
              </button>
            </div>
          ))}
        </div>

        {/* What You Get */}
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            What's Included in Every Validation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '📊', title: '13-Dimension Scoring', desc: 'Comprehensive analysis across 13 key dimensions' },
              { icon: '🎬', title: '3-5 AI Videos', desc: 'Test videos in different styles (UGC, demo, cinematic)' },
              { icon: '📝', title: 'Multi-Language Listings', desc: 'SEO-optimized listings in 6 languages' },
              { icon: '💰', title: 'ROI Simulation', desc: 'Predict CTR, conversion, ROAS, break-even CPA' },
              { icon: '🎯', title: 'Clear Verdict', desc: 'GREENLIGHT / GO / FIX / KILL with reasoning' },
              { icon: '📈', title: 'Action Plan', desc: 'Step-by-step next steps based on results' },
              { icon: '🔍', title: 'Competitor Analysis', desc: 'See what others are doing in this niche' },
              { icon: '⚠️', title: 'Risk Assessment', desc: 'Identify potential issues before you invest' },
            ].map(item => (
              <div key={item.title} className="text-center">
                <div className="text-3xl mb-2">{item.icon}</div>
                <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {[
              { q: 'How many validations can I get?', a: 'Each validation costs ~23 credits. A Starter package (50 credits) gets you 2 validations, Pro (150 credits) gets 6, and Team (500 credits) gets 21.' },
              { q: 'Do credits expire?', a: 'No, credits never expire. Use them whenever you need.' },
              { q: 'Can I get a refund?', a: 'Yes, if you\'re not satisfied within 7 days, contact us for a full refund.' },
              { q: 'What payment methods do you accept?', a: 'We accept all major credit cards via Stripe. (Currently in demo mode - no real payments)' },
              { q: 'Is there a free trial?', a: 'Yes! New users get 10 free credits to try the platform.' },
            ].map((faq, i) => (
              <div key={i} className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-900 mb-2">{faq.q}</h3>
                <p className="text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Ready to validate your next product?
          </h2>
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 px-8 py-3 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800"
          >
            🚀 Start Validation
          </Link>
        </div>
      </div>
    </div>
  );
}
