'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getReports } from '@/lib/db/mock';
import type { ValidationReport } from '@/types';
import { ScoreRing } from '@/components/ui/primitives';

export default function ComparePage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      setReports(getReports(user.id));
    }
  }, [user]);

  const toggleSelect = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(s => s !== id));
    } else if (selected.length < 3) {
      setSelected([...selected, id]);
    }
  };

  const selectedReports = reports.filter(r => selected.includes(r.id));

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">⚖️ Compare Reports</h1>
        <p className="text-gray-600">
          Select up to 3 products to compare their validation results side by side
        </p>
      </div>

      {selected.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Select Products to Compare</h2>
          {reports.length === 0 ? (
            <p className="text-gray-500">No validation reports yet</p>
          ) : (
            <div className="space-y-3">
              {reports.map(report => (
                <div
                  key={report.id}
                  onClick={() => toggleSelect(report.id)}
                  className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    selected.includes(report.id)
                      ? 'border-brand-600 bg-brand-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <ScoreRing score={report.scoring.composite} size={50} />
                      <div>
                        <h3 className="font-semibold text-gray-900">{report.input.productName}</h3>
                        <p className="text-sm text-gray-600">
                          {report.input.platform} · Score: {report.scoring.composite}
                        </p>
                      </div>
                    </div>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      selected.includes(report.id)
                        ? 'bg-brand-600 border-brand-600 text-white'
                        : 'border-gray-300'
                    }`}>
                      {selected.includes(report.id) && <span className="text-xs">✓</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Comparison Table */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Comparing {selected.length} Products
              </h2>
              <button
                onClick={() => setSelected([])}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Clear Selection
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Metric</th>
                    {selectedReports.map(report => (
                      <th key={report.id} className="text-center py-3 px-4 text-sm font-semibold text-gray-700">
                        {report.input.productName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Overall Score</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <ScoreRing score={report.scoring.composite} size={40} />
                          <span className="font-bold text-lg">{report.scoring.composite}</span>
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Verdict</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          report.scoring.verdict.type === 'GREENLIGHT' ? 'bg-emerald-100 text-emerald-800' :
                          report.scoring.verdict.type === 'GO' ? 'bg-blue-100 text-blue-800' :
                          report.scoring.verdict.type === 'FIX' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {report.scoring.verdict.type}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Price</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center font-medium">
                        ${report.input.targetPrice}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Cost</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center">
                        ${report.input.costPrice}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Margin</td>
                    {selectedReports.map(report => {
                      const margin = ((report.input.targetPrice - report.input.costPrice) / report.input.targetPrice * 100).toFixed(1);
                      return (
                        <td key={report.id} className="py-3 px-4 text-center font-medium text-emerald-600">
                          {margin}%
                        </td>
                      );
                    })}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Platform</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center">
                        {report.input.platform.toUpperCase()}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-700">Credits Used</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center">
                        {report.creditsUsed}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-gray-700">Date</td>
                    {selectedReports.map(report => (
                      <td key={report.id} className="py-3 px-4 text-center text-sm text-gray-600">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Dimension Comparison */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Dimension Scores</h2>
            <div className="space-y-6">
              {selectedReports[0]?.scoring.dimensions.map((dim, idx) => (
                <div key={dim.key}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">
                    {dim.labelZh} ({dim.label})
                  </h3>
                  <div className="space-y-2">
                    {selectedReports.map(report => {
                      const score = report.scoring.dimensions[idx]?.score || 0;
                      return (
                        <div key={report.id} className="flex items-center gap-3">
                          <span className="text-sm text-gray-600 w-32 truncate">
                            {report.input.productName}
                          </span>
                          <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                score >= 70 ? 'bg-emerald-500' :
                                score >= 50 ? 'bg-amber-500' :
                                'bg-red-500'
                              }`}
                              style={{ width: `${score}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-bold w-12 text-right">{score}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
