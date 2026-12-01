'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getReports } from '@/lib/db/mock';
import type { ValidationReport } from '@/types';
import { VerdictBadge, ScoreRing } from '@/components/ui/primitives';

export default function DashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ValidationReport[]>([]);

  useEffect(() => {
    if (user) {
      setReports(getReports(user.id).slice(0, 5));
    }
  }, [user]);

  const totalValidations = reports.length;
  const avgScore = reports.length > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.scoring.composite, 0) / reports.length)
    : 0;
  const greenlights = reports.filter(r => r.scoring.verdict.type === 'GREENLIGHT').length;

  return (
    <DashboardLayout>
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon="📊"
          label="Total Validations"
          value={totalValidations.toString()}
          color="blue"
        />
        <StatCard
          icon="🎯"
          label="Avg Score"
          value={avgScore.toString()}
          color="green"
        />
        <StatCard
          icon="🚀"
          label="Greenlights"
          value={greenlights.toString()}
          color="emerald"
        />
        <StatCard
          icon="💰"
          label="Credits Used"
          value={reports.reduce((sum, r) => sum + r.creditsUsed, 0).toString()}
          color="amber"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <QuickAction
          icon="🚀"
          title="New Validation"
          description="Validate a product in 30 minutes"
          href="/verify"
        />
        <QuickAction
          icon="📦"
          title="Batch Validation"
          description="Validate multiple products at once"
          href="/verify/batch"
        />
        <QuickAction
          icon="💳"
          title="Buy Credits"
          description="Get more validations"
          href="/pricing"
        />
      </div>

      {/* Recent Validations */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-900">Recent Validations</h2>
          <Link
            href="/dashboard/history"
            className="text-sm text-brand-600 hover:underline"
          >
            View all →
          </Link>
        </div>

        {reports.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-4xl mb-4">🎯</p>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No validations yet
            </h3>
            <p className="text-gray-600 mb-6">
              Start by validating your first product
            </p>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800"
            >
              🚀 Start First Validation
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <Link
                key={report.id}
                href={`/dashboard/history/${report.id}`}
                className="block p-4 border border-gray-200 rounded-lg hover:border-brand-300 hover:bg-brand-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <ScoreRing score={report.scoring.composite} size={60} />
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {report.input.productName}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {report.input.platform} · {report.input.businessModel.replace('_', ' ')} ·{' '}
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <VerdictBadge type={report.scoring.verdict.type} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function StatCard({ icon, label, value, color }: {
  icon: string;
  label: string;
  value: string;
  color: 'blue' | 'green' | 'emerald' | 'amber';
}) {
  const colorMap = {
    blue: 'bg-blue-50 text-blue-900',
    green: 'bg-green-50 text-green-900',
    emerald: 'bg-emerald-50 text-emerald-900',
    amber: 'bg-amber-50 text-amber-900',
  };

  return (
    <div className={`rounded-xl p-6 ${colorMap[color]}`}>
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-3xl font-bold mb-1">{value}</div>
      <div className="text-sm opacity-80">{label}</div>
    </div>
  );
}

function QuickAction({ icon, title, description, href }: {
  icon: string;
  title: string;
  description: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="block p-6 bg-white rounded-xl border border-gray-200 hover:border-brand-300 hover:shadow-md transition-all"
    >
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </Link>
  );
}
