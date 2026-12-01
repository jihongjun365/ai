'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getHistory, getConsumptionByType } from '@/lib/credits';
import type { CreditLog } from '@/types';

export default function CreditsPage() {
  const { user, balance } = useAuth();
  const [history, setHistory] = useState<CreditLog[]>([]);
  const [consumption, setConsumption] = useState<Record<string, number>>({});

  useEffect(() => {
    if (user) {
      setHistory(getHistory(user.id, 20));
      setConsumption(getConsumptionByType(user.id));
    }
  }, [user]);

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Credits & Billing</h1>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-brand-900 to-brand-700 rounded-xl p-8 text-white mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm opacity-80 mb-1">Current Balance</p>
            <p className="text-5xl font-bold">{balance} credits</p>
            <p className="text-sm opacity-80 mt-2">
              {balance > 50 ? '✅ Healthy balance' : balance > 10 ? '⚠️ Running low' : '❌ Almost out'}
            </p>
          </div>
          <Link
            href="/pricing"
            className="px-6 py-3 bg-amber-400 text-brand-900 rounded-lg font-semibold hover:bg-amber-300"
          >
            💳 Buy More Credits
          </Link>
        </div>
      </div>

      {/* Consumption Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Credit Consumption</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(consumption).map(([type, amount]) => (
            <div key={type} className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 capitalize mb-1">{type}</p>
              <p className="text-2xl font-bold text-gray-900">{amount}</p>
              <p className="text-xs text-gray-500">credits</p>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Transaction History</h2>
        
        {history.length === 0 ? (
          <p className="text-center text-gray-600 py-8">No transactions yet</p>
        ) : (
          <div className="space-y-2">
            {history.map(log => (
              <div
                key={log.id}
                className="flex items-center justify-between p-3 border border-gray-100 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    log.amount > 0 ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    <span className="text-xl">{log.amount > 0 ? '📥' : '📤'}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{log.description}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(log.createdAt).toLocaleString()} · {log.type}
                    </p>
                  </div>
                </div>
                <div className={`text-lg font-bold ${
                  log.amount > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {log.amount > 0 ? '+' : ''}{log.amount}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
