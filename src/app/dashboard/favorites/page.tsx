'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getReports } from '@/lib/db/mock';
import type { ValidationReport } from '@/types';
import { VerdictBadge, ScoreRing } from '@/components/ui/primitives';

const FAVORITES_KEY = 'vk_favorites';

export default function FavoritesPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      const allReports = getReports(user.id);
      setReports(allReports);
      
      // 从 localStorage 读取收藏
      const saved = localStorage.getItem(FAVORITES_KEY);
      if (saved) {
        setFavorites(JSON.parse(saved));
      }
    }
  }, [user]);

  const favoriteReports = reports.filter(r => favorites.includes(r.id));

  const removeFavorite = (id: string) => {
    const updated = favorites.filter(f => f !== id);
    setFavorites(updated);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">⭐ Favorites</h1>
        <span className="text-sm text-gray-600">{favoriteReports.length} saved reports</span>
      </div>

      {favoriteReports.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <p className="text-4xl mb-4">⭐</p>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No favorites yet</h3>
          <p className="text-gray-600 mb-6">
            Save important validation reports to your favorites for quick access
          </p>
          <Link
            href="/dashboard/history"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800"
          >
            📋 Browse History
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {favoriteReports.map(report => (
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
                    onClick={() => removeFavorite(report.id)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                    title="Remove from favorites"
                  >
                    ⭐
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
