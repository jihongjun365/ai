'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: '📊' },
  { href: '/agents', label: 'Agent Lab', icon: '🧠' },
  { href: '/collaborate', label: 'Collaboration Hub', icon: '🚀' },
  { href: '/dashboard/campaigns', label: 'Campaigns', icon: '🤝' },
  { href: '/dashboard/history', label: 'History', icon: '📋' },
  { href: '/dashboard/outcomes', label: 'Outcomes', icon: '📈' },
  { href: '/dashboard/favorites', label: 'Favorites', icon: '⭐' },
  { href: '/dashboard/compare', label: 'Compare', icon: '⚖️' },
  { href: '/dashboard/profile', label: 'My Profile', icon: '👤' },
  { href: '/dashboard/affiliate', label: 'Share & Earn', icon: '💰' },
  { href: '/dashboard/credits', label: 'Credits', icon: '💳' },
  { href: '/dashboard/settings', label: 'Settings', icon: '⚙️' },
  { href: '/dashboard/flywheel', label: 'Flywheel', icon: '🔄' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-full md:w-64 md:shrink-0 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-900 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">VK</span>
          </div>
          <span className="font-bold text-lg text-brand-900">VerifyKit</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex md:block overflow-x-auto md:overflow-visible md:flex-1 p-4 gap-1 md:space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-900'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="hidden md:block p-4 border-t">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center">
            <span className="text-brand-900 font-semibold">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full text-sm text-gray-600 hover:text-gray-900 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
