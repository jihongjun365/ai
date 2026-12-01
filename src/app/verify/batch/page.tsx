'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { runValidation } from '@/lib/orchestrator';
import type { ValidationReport } from '@/types';
import { VerdictBadge, ScoreRing } from '@/components/ui/primitives';

interface BatchItem {
  id: string;
  productName: string;
  targetPrice: string;
  costPrice: string;
  platform: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  report?: ValidationReport;
  error?: string;
}

export default function BatchValidationPage() {
  const router = useRouter();
  const { user, balance, refresh } = useAuth();
  const [items, setItems] = useState<BatchItem[]>([
    { id: '1', productName: '', targetPrice: '', costPrice: '', platform: 'amazon', status: 'pending' },
    { id: '2', productName: '', targetPrice: '', costPrice: '', platform: 'amazon', status: 'pending' },
    { id: '3', productName: '', targetPrice: '', costPrice: '', platform: 'amazon', status: 'pending' },
  ]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const updateItem = (id: string, updates: Partial<BatchItem>) => {
    setItems(items.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const addItem = () => {
    const newId = Date.now().toString();
    setItems([...items, {
      id: newId,
      productName: '',
      targetPrice: '',
      costPrice: '',
      platform: 'amazon',
      status: 'pending',
    }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const runBatch = async () => {
    if (!user) {
      router.push('/login?redirect=/verify/batch');
      return;
    }

    const validItems = items.filter(item => 
      item.productName && item.targetPrice && item.costPrice
    );

    if (validItems.length === 0) {
      alert('Please fill in at least one product');
      return;
    }

    const creditsNeeded = validItems.length * 23; // ~23 credits per validation
    if (balance < creditsNeeded) {
      alert(`Insufficient credits. Need ${creditsNeeded}, have ${balance}`);
      router.push('/pricing');
      return;
    }

    setRunning(true);
    setProgress(0);

    for (let i = 0; i < validItems.length; i++) {
      const item = validItems[i];
      updateItem(item.id, { status: 'processing' });

      try {
        const result = await runValidation({
          productName: item.productName,
          targetPrice: Number(item.targetPrice),
          costPrice: Number(item.costPrice),
          platform: item.platform as any,
          businessModel: 'amazon_fba',
          capitalLevel: 'growth',
          riskTolerance: 'medium',
          userId: user.id,
        });

        // Save report
        import('@/lib/db/mock').then(({ saveReport }) => {
          saveReport(result.report);
        });

        updateItem(item.id, { status: 'done', report: result.report });
      } catch (error: any) {
        updateItem(item.id, { status: 'error', error: error.message });
      }

      setProgress(((i + 1) / validItems.length) * 100);
    }

    await refresh();
    setRunning(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">VK</span>
            </div>
            <span className="font-bold text-lg">VerifyKit Batch</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              💰 {balance} credits
            </span>
            <Link
              href="/pricing"
              className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
            >
              Buy Credits
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Batch Validation
          </h1>
          <p className="text-gray-600">
            Validate multiple products at once. Save time and compare results.
          </p>
        </div>

        {/* Progress Bar */}
        {running && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Processing...</span>
              <span className="text-sm text-gray-500">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="h-full bg-brand-600 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Items */}
        <div className="space-y-4 mb-6">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`bg-white rounded-xl border p-6 ${
                item.status === 'done' ? 'border-green-300' :
                item.status === 'error' ? 'border-red-300' :
                item.status === 'processing' ? 'border-blue-300' :
                'border-gray-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="text-2xl font-bold text-gray-400 w-8">
                  {idx + 1}
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      value={item.productName}
                      onChange={(e) => updateItem(item.id, { productName: e.target.value })}
                      placeholder="e.g., Portable Blender"
                      disabled={running}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Price (USD) *
                    </label>
                    <input
                      type="number"
                      value={item.targetPrice}
                      onChange={(e) => updateItem(item.id, { targetPrice: e.target.value })}
                      placeholder="29.99"
                      disabled={running}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cost Price (USD) *
                    </label>
                    <input
                      type="number"
                      value={item.costPrice}
                      onChange={(e) => updateItem(item.id, { costPrice: e.target.value })}
                      placeholder="8.50"
                      disabled={running}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Platform
                    </label>
                    <select
                      value={item.platform}
                      onChange={(e) => updateItem(item.id, { platform: e.target.value })}
                      disabled={running}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none disabled:bg-gray-50"
                    >
                      <option value="amazon">Amazon</option>
                      <option value="tiktok">TikTok Shop</option>
                      <option value="shopify">Shopify</option>
                      <option value="ebay">eBay</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === 'done' && item.report && (
                    <div className="flex items-center gap-2">
                      <ScoreRing score={item.report.scoring.composite} size={50} />
                      <VerdictBadge type={item.report.scoring.verdict.type} size="sm" />
                    </div>
                  )}
                  {item.status === 'processing' && (
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  )}
                  {item.status === 'error' && (
                    <span className="text-red-600 text-sm">❌ Error</span>
                  )}
                  {!running && items.length > 1 && (
                    <button
                      onClick={() => removeItem(item.id)}
                      className="px-3 py-2 text-gray-400 hover:text-red-600"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button
            onClick={addItem}
            disabled={running}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            + Add Product
          </button>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              Total: ~{items.filter(i => i.productName && i.targetPrice && i.costPrice).length * 23} credits
            </span>
            <button
              onClick={runBatch}
              disabled={running}
              className="px-6 py-3 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800 disabled:opacity-50"
            >
              {running ? 'Processing...' : `🚀 Run Batch (${items.filter(i => i.productName).length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
