'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getReports, deleteReport } from '@/lib/db/mock';
import type { ValidationReport } from '@/types';
import { VerdictBadge, ScoreRing } from '@/components/ui/primitives';

export default function HistoryPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user) {
      setReports(getReports(user.id));
    }
  }, [user]);

  const filteredReports = reports.filter(r => {
    if (filter === 'all') return true;
    return r.scoring.verdict.type === filter;
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this report?')) {
      deleteReport(id);
      setReports(reports.filter(r => r.id !== id));
    }
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Validation History</h1>
        
        <div className="flex gap-2">
          {['all', 'GREENLIGHT', 'GO', 'FIX', 'KILL'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-brand-900 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
      </div>

      {filteredReports.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <p className="text-4xl mb-4">📋</p>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No validations found</h3>
          <p className="text-gray-600 mb-6">
            {filter === 'all'
              ? "You haven't validated any products yet"
              : `No ${filter} verdicts yet`}
          </p>
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800"
          >
            🚀 Start Validation
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map(report => (
            <div
              key={report.id}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:border-brand-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1">
                  <ScoreRing score={report.scoring.composite} size={60} />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {report.input.productName}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {report.input.platform.toUpperCase()} ·{' '}
                      {report.input.businessModel.replace('_', ' ')} ·{' '}
                      {report.input.niche || 'General'}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                      <span>📅 {new Date(report.createdAt).toLocaleDateString()}</span>
                      <span>💰 {report.creditsUsed} credits</span>
                      <span>
                        💵 Margin: {((report.input.targetPrice - report.input.costPrice) / report.input.targetPrice * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <VerdictBadge type={report.scoring.verdict.type} size="md" />
                  <Link
                    href={`/dashboard/history/${report.id}`}
                    className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
                  >
                    View →
                  </Link>
                  <button
                    onClick={() => handleDelete(report.id)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
