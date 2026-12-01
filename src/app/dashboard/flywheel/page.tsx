'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { getFlywheelStats, generateFlywheelReport, optimizeWeights, getPredictionWeights } from '@/lib/ai/flywheel-algorithm';

export default function FlywheelPage() {
  const [stats, setStats] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [weights, setWeights] = useState<any>(null);
  const [optimizing, setOptimizing] = useState(false);

  useEffect(() => {
    setStats(getFlywheelStats());
    setReport(generateFlywheelReport());
    setWeights(getPredictionWeights());
  }, []);

  const handleOptimize = () => {
    setOptimizing(true);
    setTimeout(() => {
      const newWeights = optimizeWeights();
      setWeights(newWeights);
      setStats(getFlywheelStats());
      setReport(generateFlywheelReport());
      setOptimizing(false);
    }, 1000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">🔄 数据飞轮</h1>
            <p className="text-gray-600 mt-2">让预测越来越准的核心引擎</p>
          </div>
          <button
            onClick={handleOptimize}
            disabled={optimizing || stats?.totalOutcomes < 10}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {optimizing ? '优化中...' : '🚀 优化预测模型'}
          </button>
        </div>

        {/* Flywheel Visualization */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-8 text-white">
          <h2 className="text-2xl font-bold mb-6 text-center">飞轮效应</h2>
          <div className="grid md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-4xl mb-2">📊</div>
              <div className="text-sm font-semibold">验证产品</div>
              <div className="text-xs opacity-80 mt-1">{stats?.totalValidations || 0} 次</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">🚀</div>
              <div className="text-sm font-semibold">上架销售</div>
              <div className="text-xs opacity-80 mt-1">决定中</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">📈</div>
              <div className="text-sm font-semibold">追踪结果</div>
              <div className="text-xs opacity-80 mt-1">{stats?.totalOutcomes || 0} 次</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">🎯</div>
              <div className="text-sm font-semibold">对比预测</div>
              <div className="text-xs opacity-80 mt-1">{stats?.averageAccuracy?.toFixed(1) || 0}%</div>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-2">🔄</div>
              <div className="text-sm font-semibold">优化模型</div>
              <div className="text-xs opacity-80 mt-1">{stats?.weightOptimizationCount || 0} 次</div>
            </div>
          </div>
          <div className="text-center mt-6">
            <p className="text-lg font-semibold">💡 飞轮已经转动 {stats?.weightOptimizationCount || 0} 次</p>
            <p className="text-sm opacity-80 mt-2">
              {stats?.totalOutcomes >= 10
                ? '预测准确度持续提升中...'
                : `还需要 ${10 - (stats?.totalOutcomes || 0)} 个结果追踪才能开始优化`}
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-sm text-gray-600 mb-2">总验证数</div>
            <div className="text-3xl font-bold text-gray-900">{stats?.totalValidations || 0}</div>
            <div className="text-xs text-gray-500 mt-2">持续积累数据</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-sm text-gray-600 mb-2">结果追踪</div>
            <div className="text-3xl font-bold text-emerald-600">{stats?.totalOutcomes || 0}</div>
            <div className="text-xs text-gray-500 mt-2">真实销售数据</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-sm text-gray-600 mb-2">预测准确度</div>
            <div className="text-3xl font-bold text-blue-600">{stats?.averageAccuracy?.toFixed(1) || 0}%</div>
            <div className="text-xs text-gray-500 mt-2">
              {stats?.improvementPercentage > 0
                ? `提升 ${stats.improvementPercentage.toFixed(1)}%`
                : '持续优化中'}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-sm text-gray-600 mb-2">优化次数</div>
            <div className="text-3xl font-bold text-purple-600">{stats?.weightOptimizationCount || 0}</div>
            <div className="text-xs text-gray-500 mt-2">模型迭代</div>
          </div>
        </div>

        {/* Current Weights */}
        {weights && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">📊 当前预测权重</h2>
            <p className="text-sm text-gray-600 mb-4">
              权重根据真实数据自动调整，准确度高的维度权重会增加
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <span className="w-32 text-sm font-medium text-gray-700">利润率</span>
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-emerald-500 h-3 rounded-full transition-all"
                    style={{ width: `${weights.profit_margin * 100}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-bold text-gray-900">
                  {(weights.profit_margin * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-32 text-sm font-medium text-gray-700">需求量</span>
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-500 h-3 rounded-full transition-all"
                    style={{ width: `${weights.demand * 100}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-bold text-gray-900">
                  {(weights.demand * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-32 text-sm font-medium text-gray-700">竞争度</span>
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-amber-500 h-3 rounded-full transition-all"
                    style={{ width: `${weights.competition * 100}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-bold text-gray-900">
                  {(weights.competition * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-32 text-sm font-medium text-gray-700">物流难度</span>
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-orange-500 h-3 rounded-full transition-all"
                    style={{ width: `${weights.shipping * 100}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-bold text-gray-900">
                  {(weights.shipping * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span className="w-32 text-sm font-medium text-gray-700">退货风险</span>
                <div className="flex-1 bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-red-500 h-3 rounded-full transition-all"
                    style={{ width: `${weights.return_risk * 100}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-bold text-gray-900">
                  {(weights.return_risk * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
              最后更新：{new Date(weights.lastUpdated).toLocaleString('zh-CN')}
            </div>
          </div>
        )}

        {/* Report */}
        {report && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">📈 飞轮报告</h2>
            <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
              <p className="text-sm font-semibold text-gray-900">{report.summary}</p>
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">💡 关键洞察</h3>
                <ul className="space-y-2">
                  {report.insights.map((insight: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="text-blue-500 mt-0.5">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">🎯 行动建议</h3>
                <ul className="space-y-2">
                  {report.recommendations.map((rec: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="text-emerald-500 mt-0.5">✓</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Explanation */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">🔄 什么是数据飞轮？</h2>
          <div className="space-y-3 text-sm text-gray-700">
            <p>
              <strong>数据飞轮</strong>是 VerifyKit 的核心竞争力。通过持续收集真实销售数据，
              我们的预测模型会不断优化，变得越来越准确。
            </p>
            <div className="grid md:grid-cols-2 gap-4 mt-4">
              <div className="bg-white rounded-lg p-4">
                <div className="font-semibold text-gray-900 mb-2">📊 传统工具</div>
                <p className="text-xs text-gray-600">
                  固定算法，不会学习，准确度永远一样
                </p>
              </div>
              <div className="bg-white rounded-lg p-4">
                <div className="font-semibold text-gray-900 mb-2">🔄 VerifyKit</div>
                <p className="text-xs text-gray-600">
                  持续学习真实数据，预测越来越准，形成竞争壁垒
                </p>
              </div>
            </div>
            <p className="mt-4">
              <strong>飞轮效应：</strong>更多用户 → 更多数据 → 更准预测 → 更多用户 → 飞轮越转越快
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
