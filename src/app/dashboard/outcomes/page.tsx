'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getOutcomesByUserId, updateOutcomeSales, type OutcomeTracking } from '@/lib/outcome/tracking';
import { getReports } from '@/lib/db/mock';
import { createOutcomeTracking } from '@/lib/outcome/tracking';

export default function OutcomesPage() {
  const { user } = useAuth();
  const [outcomes, setOutcomes] = useState<OutcomeTracking[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeTracking | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (user) {
      setOutcomes(getOutcomesByUserId(user.id));
      setReports(getReports(user.id));
    }
  }, [user]);

  const startTracking = (report: any) => {
    const outcome = createOutcomeTracking(
      report.id,
      user!.id,
      report.input.productName,
      report.scoring.composite,
      report.scoring.verdict.type
    );
    setOutcomes([...outcomes, outcome]);
  };

  const openUpdateModal = (outcome: OutcomeTracking) => {
    setSelectedOutcome(outcome);
    setShowModal(true);
  };

  const handleUpdateSales = (period: '30' | '60' | '90', data: { unitsSold: number; revenue: number; adSpend: number }) => {
    if (selectedOutcome) {
      updateOutcomeSales(selectedOutcome.id, period, data);
      setOutcomes(getOutcomesByUserId(user!.id));
      setShowModal(false);
      setSelectedOutcome(null);
    }
  };

  const trackedReports = new Set(outcomes.map(o => o.reportId));
  const untrackedReports = reports.filter(r => !trackedReports.has(r.id));

  // 统计
  const totalTracked = outcomes.length;
  const completed = outcomes.filter(o => o.status === 'completed').length;
  const profitable = outcomes.filter(o => {
    const latest = o.salesData?.days90 || o.salesData?.days60 || o.salesData?.days30;
    return latest && latest.profit > 0;
  }).length;

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📈 结果追踪</h1>
          <p className="text-gray-600">追踪验证后的实际表现，让预测越来越准</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">追踪中</div>
          <div className="text-3xl font-bold text-blue-600">{totalTracked}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">已完成</div>
          <div className="text-3xl font-bold text-gray-900">{completed}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">盈利产品</div>
          <div className="text-3xl font-bold text-emerald-600">{profitable}</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="text-sm text-gray-500 mb-1">成功率</div>
          <div className="text-3xl font-bold text-brand-600">
            {totalTracked > 0 ? `${((profitable / totalTracked) * 100).toFixed(0)}%` : 'N/A'}
          </div>
        </div>
      </div>

      {/* Start Tracking */}
      {untrackedReports.length > 0 && (
        <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-200 rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-2">🚀 开始追踪新产品</h2>
          <p className="text-sm text-gray-600 mb-4">
            选择验证过的产品，追踪实际销售表现
          </p>
          <div className="space-y-3">
            {untrackedReports.slice(0, 3).map((report) => (
              <div
                key={report.id}
                className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    report.scoring.verdict.type === 'GREENLIGHT' ? 'bg-emerald-100' :
                    report.scoring.verdict.type === 'GO' ? 'bg-blue-100' :
                    report.scoring.verdict.type === 'FIX' ? 'bg-amber-100' :
                    'bg-red-100'
                  }`}>
                    {report.scoring.verdict.type === 'GREENLIGHT' ? '🚀' :
                     report.scoring.verdict.type === 'GO' ? '✅' :
                     report.scoring.verdict.type === 'FIX' ? '⚠️' :
                     '❌'}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{report.input.productName}</h3>
                    <p className="text-sm text-gray-500">
                      评分 {report.scoring.composite} · {new Date(report.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => startTracking(report)}
                  className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
                >
                  开始追踪
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tracked Products */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📊 追踪中的产品</h2>
        {outcomes.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📭</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">还没有追踪任何产品</h3>
            <p className="text-gray-600">开始追踪你验证过的产品，看看实际表现如何</p>
          </div>
        ) : (
          <div className="space-y-4">
            {outcomes.map((outcome) => {
              const latest = outcome.salesData?.days90 || outcome.salesData?.days60 || outcome.salesData?.days30;
              return (
                <div
                  key={outcome.id}
                  className="border border-gray-200 rounded-lg p-5 hover:border-brand-300 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg mb-1">
                        {outcome.productName}
                      </h3>
                      <p className="text-sm text-gray-500">
                        验证评分 {outcome.validationScore} · 判定 {outcome.verdict} · 
                        追踪 {Math.floor((Date.now() - new Date(outcome.validationDate).getTime()) / (1000 * 60 * 60 * 24))} 天
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      outcome.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                      outcome.status === 'tracking' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {outcome.status === 'completed' ? '✓ 已完成' :
                       outcome.status === 'tracking' ? '📊 追踪中' :
                       '已放弃'}
                    </span>
                  </div>

                  {latest && (
                    <>
                      <div className="grid grid-cols-4 gap-4 mb-4">
                        <div>
                          <div className="text-xs text-gray-500 mb-1">销量</div>
                          <div className="font-bold text-gray-900">{latest.unitsSold} 件</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">收入</div>
                          <div className="font-bold text-gray-900">${latest.revenue.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">广告支出</div>
                          <div className="font-bold text-gray-900">${latest.adSpend.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">利润</div>
                          <div className={`font-bold ${latest.profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            ${latest.profit.toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-500">ROI:</span>
                          <span className={`font-bold ${latest.roi > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {latest.roi.toFixed(1)}%
                          </span>
                        </div>
                        <button
                          onClick={() => openUpdateModal(outcome)}
                          className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                          更新数据
                        </button>
                      </div>
                    </>
                  )}

                  {!latest && (
                    <div className="text-center py-4">
                      <p className="text-sm text-gray-500 mb-3">还没有销售数据</p>
                      <button
                        onClick={() => openUpdateModal(outcome)}
                        className="px-4 py-2 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
                      >
                        录入数据
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Update Modal */}
      {showModal && selectedOutcome && (
        <UpdateSalesModal
          outcome={selectedOutcome}
          onClose={() => {
            setShowModal(false);
            setSelectedOutcome(null);
          }}
          onUpdate={handleUpdateSales}
        />
      )}
    </DashboardLayout>
  );
}

function UpdateSalesModal({
  outcome,
  onClose,
  onUpdate,
}: {
  outcome: OutcomeTracking;
  onClose: () => void;
  onUpdate: (period: '30' | '60' | '90', data: { unitsSold: number; revenue: number; adSpend: number }) => void;
}) {
  const [period, setPeriod] = useState<'30' | '60' | '90'>('30');
  const [unitsSold, setUnitsSold] = useState('');
  const [revenue, setRevenue] = useState('');
  const [adSpend, setAdSpend] = useState('');

  const handleSubmit = () => {
    onUpdate(period, {
      unitsSold: parseInt(unitsSold) || 0,
      revenue: parseFloat(revenue) || 0,
      adSpend: parseFloat(adSpend) || 0,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">更新销售数据</h2>
        <p className="text-sm text-gray-600 mb-6">{outcome.productName}</p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">统计周期</label>
            <div className="grid grid-cols-3 gap-2">
              {(['30', '60', '90'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                    period === p
                      ? 'bg-brand-900 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {p} 天
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">销量（件）</label>
            <input
              type="number"
              value={unitsSold}
              onChange={(e) => setUnitsSold(e.target.value)}
              placeholder="0"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">收入 ($)</label>
            <input
              type="number"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">广告支出 ($)</label>
            <input
              type="number"
              value={adSpend}
              onChange={(e) => setAdSpend(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-2.5 bg-brand-900 text-white rounded-lg text-sm font-semibold hover:bg-brand-800"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
