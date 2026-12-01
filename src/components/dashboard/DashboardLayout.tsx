'use client';

import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, balance, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Please sign in</h2>
          <p className="text-gray-600 mb-6">You need to sign in to access the dashboard</p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/login"
              className="px-6 py-2.5 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-auto">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 px-4 md:px-8 py-4 flex flex-wrap gap-3 items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Welcome back, {user.name || user.email}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-600">Credits</p>
              <p className="text-lg font-bold text-brand-900">{balance}</p>
            </div>
            <Link
              href="/verify"
              className="px-5 py-2.5 bg-brand-900 text-white rounded-lg font-semibold hover:bg-brand-800 transition-colors"
            >
              🚀 New Validation
            </Link>
          </div>
        </header>

        {/* Content */}
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
