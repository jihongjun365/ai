'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getAllReports, getAllCreditLogs, getUsers } from '@/lib/db/mock';
import type { ValidationReport, CreditLog, User } from '@/types';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [creditLogs, setCreditLogs] = useState<CreditLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tab, setTab] = useState<'overview' | 'users' | 'revenue'>('overview');

  useEffect(() => {
    setReports(getAllReports());
    setCreditLogs(getAllCreditLogs());
    setUsers(getUsers());
  }, []);

  // 统计数据
  const totalUsers = users.length;
  const paidUsers = users.filter(u => u.plan !== 'free').length;
  const totalValidations = reports.length;
  const totalRevenue = creditLogs
    .filter(log => log.type === 'purchase')
    .reduce((sum, log) => sum + log.amount, 0);

  // 最近 7 天收入
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentRevenue = creditLogs
    .filter(log => log.type === 'purchase' && new Date(log.createdAt) > sevenDaysAgo)
    .reduce((sum, log) => sum + log.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">VK</span>
              </div>
              <span className="font-bold text-lg">VerifyKit Admin</span>
            </Link>
            <div className="h-6 w-px bg-gray-200"></div>
            <div className="flex gap-1">
              {(['overview', 'users', 'revenue'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    tab === t
                      ? 'bg-brand-900 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {t === 'overview' ? '📊 Overview' : t === 'users' ? '👥 Users' : '💰 Revenue'}
                </button>
              ))}
            </div>
          </div>
          <Link
            href="/dashboard"
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Overview Tab */}
        {tab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <StatCard
                icon="👥"
                label="Total Users"
                value={totalUsers.toString()}
                sublabel={`${paidUsers} paid (${((paidUsers / totalUsers) * 100).toFixed(1)}%)`}
                color="blue"
              />
              <StatCard
                icon="📊"
                label="Total Validations"
                value={totalValidations.toString()}
                sublabel={`${(totalValidations / Math.max(totalUsers, 1)).toFixed(1)} per user`}
                color="green"
              />
              <StatCard
                icon="💰"
                label="Total Revenue"
                value={`$${totalRevenue.toFixed(2)}`}
                sublabel="All time"
                color="emerald"
              />
              <StatCard
                icon="📈"
                label="Last 7 Days"
                value={`$${recentRevenue.toFixed(2)}`}
                sublabel="Recent revenue"
                color="amber"
              />
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Recent Validations */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Validations</h3>
                {reports.length === 0 ? (
                  <p className="text-gray-500 text-sm">No validations yet</p>
                ) : (
                  <div className="space-y-3">
                    {reports.slice(0, 5).map(report => (
                      <div key={report.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            report.scoring.verdict.type === 'GREENLIGHT' ? 'bg-emerald-100' :
                            report.scoring.verdict.type === 'GO' ? 'bg-blue-100' :
                            report.scoring.verdict.type === 'FIX' ? 'bg-amber-100' :
                            'bg-red-100'
                          }`}>
                            <span className="text-lg">
                              {report.scoring.verdict.type === 'GREENLIGHT' ? '🚀' :
                               report.scoring.verdict.type === 'GO' ? '✅' :
                               report.scoring.verdict.type === 'FIX' ? '⚠️' :
                               '❌'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{report.input.productName}</p>
                            <p className="text-xs text-gray-500">
                              {report.input.platform} · Score: {report.scoring.composite}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Transactions */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Transactions</h3>
                {creditLogs.length === 0 ? (
                  <p className="text-gray-500 text-sm">No transactions yet</p>
                ) : (
                  <div className="space-y-3">
                    {creditLogs.slice(0, 5).map(log => (
                      <div key={log.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            log.amount > 0 ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            <span className="text-lg">{log.amount > 0 ? '📥' : '📤'}</span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{log.description}</p>
                            <p className="text-xs text-gray-500">{log.type}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${log.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {log.amount > 0 ? '+' : ''}{log.amount}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(log.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">All Users ({users.length})</h3>
            {users.length === 0 ? (
              <p className="text-gray-500">No users yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">User</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Email</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Plan</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Joined</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Validations</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => {
                      const userReports = reports.filter(r => r.userId === u.id);
                      return (
                        <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center">
                                <span className="text-brand-900 font-semibold text-sm">
                                  {u.name?.[0]?.toUpperCase() || 'U'}
                                </span>
                              </div>
                              <span className="font-medium text-gray-900">{u.name || 'Unknown'}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-600 text-sm">{u.email}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              u.plan === 'free' ? 'bg-gray-100 text-gray-700' :
                              u.plan === 'starter' ? 'bg-blue-100 text-blue-700' :
                              u.plan === 'pro' ? 'bg-purple-100 text-purple-700' :
                              'bg-amber-100 text-amber-700'
                            }`}>
                              {u.plan.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-600 text-sm">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-gray-900 font-medium">
                            {userReports.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Revenue Tab */}
        {tab === 'revenue' && (
          <>
            {/* Revenue Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <StatCard
                icon="💰"
                label="Total Revenue"
                value={`$${totalRevenue.toFixed(2)}`}
                sublabel="All time"
                color="emerald"
              />
              <StatCard
                icon="📈"
                label="Last 7 Days"
                value={`$${recentRevenue.toFixed(2)}`}
                sublabel="Recent"
                color="amber"
              />
              <StatCard
                icon="🎯"
                label="Avg Revenue/User"
                value={`$${totalUsers > 0 ? (totalRevenue / totalUsers).toFixed(2) : '0.00'}`}
                sublabel="Per user"
                color="blue"
              />
            </div>

            {/* All Transactions */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">All Transactions ({creditLogs.length})</h3>
              {creditLogs.length === 0 ? (
                <p className="text-gray-500">No transactions yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {creditLogs.map(log => (
                        <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-600 text-sm">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-gray-900">{log.description}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              log.amount > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {log.type}
                            </span>
                          </td>
                          <td className={`py-3 px-4 text-right font-bold ${
                            log.amount > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {log.amount > 0 ? '+' : ''}{log.amount} credits
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sublabel, color }: {
  icon: string;
  label: string;
  value: string;
  sublabel: string;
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
      <div className="text-xs opacity-60 mt-1">{sublabel}</div>
    </div>
  );
}
