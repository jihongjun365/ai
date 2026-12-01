'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { getOutcomesByUserId, updateOutcomeSales, getPlatformPredictionAccuracy } from '@/lib/outcome/tracking';
import type { OutcomeTracking } from '@/lib/outcome/tracking';

export default function OutcomesPage() {
  const { user } = useAuth();
  const [outcomes, setOutcomes] = useState<OutcomeTracking[]>([]);
  const [platformStats, setPlatformStats] = useState<any>(null);
  const [selectedOutcome, setSelectedOutcome] = useState<OutcomeTracking | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    if (user) {
      setOutcomes(getOutcomesByUserId(user.id));
      setPlatformStats(getPlatformPredictionAccuracy());
    }
  }, [user]);

  const handleUpdateSales = (period: '30' | '60' | '90', data: { unitsSold: number; revenue: number; profit: number; adSpend: number }) => {
    if (!selectedOutcome) return;
    
    updateOutcomeSales(selectedOutcome.id, period, data);
    setOutcomes(getOutcomesByUserId(user!.id));
    setPlatformStats(getPlatformPredictionAccuracy());
    setShowUpdateModal(false);
    setSelectedOutcome(null);
  };

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'GREENLIGHT': return 'bg-emerald-100 text-emerald-800';
      case 'GO': return 'bg-blue-100 text-blue-800';
      case 'FIX': return 'bg-amber-100 text-amber-800';
      case 'KILL': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">📈 结果追踪</h1>
          <p className="text-gray-600 mt-2">追踪产品实际表现，让预测越来越准</p>
        </div>

        {/* Platform Stats */}
        {platformStats && (
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-6 text-white">
            <h2 className="text-xl font-bold mb-4">🎯 平台预测准确度</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-3xl font-bold">{platformStats.completedTrackings}</div>
                <div className="text-sm opacity-80">已完成追踪</div>
              </div>
              <div>
                <div className="text-3xl font-bold">{platformStats.averageAccuracy.toFixed(0)}%</div>
                <div className="text-sm opacity-80">平均准确度</div>
              </div>
              <div>
                <div className="text-3xl font-bold">{platformStats.accuracyDistribution.excellent}</div>
                <div className="text-sm opacity-80">优秀（90%+）</div>
              </div>
              <div>
                <div className="text-3xl font-bold">{platformStats.totalTrackings}</div>
                <div className="text-sm opacity-80">总追踪数</div>
              </div>
            </div>
            <p className="text-sm opacity-80 mt-4">
              💡 数据飞轮效应：更多追踪 → 更准预测 → 更多用户 → 更多数据
            </p>
          </div>
        )}

        {/* User Outcomes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">我的追踪产品</h2>
          
          {outcomes.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📊</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">还没有追踪任何产品</h3>
              <p className="text-gray-600 mb-6">
                验证产品后，追踪 30/60/90 天的实际销售数据
              </p>
              <p className="text-sm text-gray-500">
                去 Dashboard 验证产品，然后回来追踪结果
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {outcomes.map((outcome) => {
                const latestData = outcome.actualData?.days90 || outcome.actualData?.days60 || outcome.actualData?.days30;
                
                return (
                  <div key={outcome.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-bold text-gray-900">{outcome.productName}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getVerdictColor(outcome.verdict)}`}>
                            {outcome.verdict}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            outcome.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                            outcome.status === 'tracking' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {outcome.status === 'completed' ? '已完成' :
                             outcome.status === 'tracking' ? '追踪中' : '已放弃'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          验证评分：{outcome.validationScore} · 平台：{outcome.platform}
                        </div>
                      </div>
                      {outcome.status !== 'completed' && (
                        <button
                          onClick={() => {
                            setSelectedOutcome(outcome);
                            setShowUpdateModal(true);
                          }}
                          className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                        >
                          更新数据
                        </button>
                      )}
                    </div>

                    {latestData && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
                        <div>
                          <div className="text-sm text-gray-600 mb-1">销量</div>
                          <div className="text-2xl font-bold text-gray-900">{latestData.unitsSold}</div>
                          <div className="text-xs text-gray-500">件</div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">收入</div>
                          <div className="text-2xl font-bold text-emerald-600">${latestData.revenue.toFixed(0)}</div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">利润</div>
                          <div className={`text-2xl font-bold ${latestData.profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            ${latestData.profit.toFixed(0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm text-gray-600 mb-1">ROI</div>
                          <div className={`text-2xl font-bold ${latestData.roi > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {latestData.roi.toFixed(0)}%
                          </div>
                        </div>
                      </div>
                    )}

                    {outcome.predictionAccuracy && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">预测准确度</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  outcome.predictionAccuracy.overallAccuracy >= 80 ? 'bg-emerald-500' :
                                  outcome.predictionAccuracy.overallAccuracy >= 60 ? 'bg-amber-500' :
                                  'bg-red-500'
                                }`}
                                style={{ width: `${outcome.predictionAccuracy.overallAccuracy}%` }}
                              />
                            </div>
                            <span className="text-sm font-bold text-gray-900">
                              {outcome.predictionAccuracy.overallAccuracy.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {!latestData && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <p className="text-sm text-gray-500">
                          还没有实际数据。验证后 30/60/90 天回来更新销售数据。
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Flywheel Explanation */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">🔄 数据飞轮效应</h2>
          <div className="grid md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-3xl mb-2">📊</div>
              <div className="text-sm font-semibold text-gray-900">1. 验证产品</div>
              <div className="text-xs text-gray-600 mt-1">获得 GO/KILL 判定</div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-2">🚀</div>
              <div className="text-sm font-semibold text-gray-900">2. 上架销售</div>
              <div className="text-xs text-gray-600 mt-1">决定是否上架</div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-2">📈</div>
              <div className="text-sm font-semibold text-gray-900">3. 追踪结果</div>
              <div className="text-xs text-gray-600 mt-1">记录实际销售</div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-2">🎯</div>
              <div className="text-sm font-semibold text-gray-900">4. 对比预测</div>
              <div className="text-xs text-gray-600 mt-1">计算准确度</div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-2">🔄</div>
              <div className="text-sm font-semibold text-gray-900">5. 优化模型</div>
              <div className="text-xs text-gray-600 mt-1">预测越来越准</div>
            </div>
          </div>
          <p className="text-sm text-gray-600 mt-4 text-center">
            💡 更多用户追踪 → 更多真实数据 → 预测越来越准 → 更多用户来使用 → 飞轮转起来！
          </p>
        </div>
      </div>

      {/* Update Modal */}
      {showUpdateModal && selectedOutcome && (
        <UpdateSalesModal
          outcome={selectedOutcome}
          onClose={() => {
            setShowUpdateModal(false);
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
  onUpdate: (period: '30' | '60' | '90', data: { unitsSold: number; revenue: number; profit: number; adSpend: number }) => void;
}) {
  const [period, setPeriod] = useState<'30' | '60' | '90'>('30');
  const [unitsSold, setUnitsSold] = useState('');
  const [revenue, setRevenue] = useState('');
  const [profit, setProfit] = useState('');
  const [adSpend, setAdSpend] = useState('');

  const handleSubmit = () => {
    onUpdate(period, {
      unitsSold: parseFloat(unitsSold) || 0,
      revenue: parseFloat(revenue) || 0,
      profit: parseFloat(profit) || 0,
      adSpend: parseFloat(adSpend) || 0,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-2">更新销售数据</h2>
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
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {p} 天
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">销量（件）</label>
            <input
              type="number"
              value={unitsSold}
              onChange={(e) => setUnitsSold(e.target.value)}
              placeholder="例如：150"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">收入（$）</label>
            <input
              type="number"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              placeholder="例如：4500"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">利润（$）</label>
            <input
              type="number"
              value={profit}
              onChange={(e) => setProfit(e.target.value)}
              placeholder="例如：1500"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">广告支出（$）</label>
            <input
              type="number"
              value={adSpend}
              onChange={(e) => setAdSpend(e.target.value)}
              placeholder="例如：500"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors"
          >
            保存数据
          </button>
        </div>
      </div>
    </div>
  );
}
