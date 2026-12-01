'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { getProductListings, type ProductListing } from '@/lib/influencer/system';
export default function CampaignsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<ProductListing[]>([]);
  useEffect(() => { setListings(user ? getProductListings().filter(l => l.sellerId === user.id) : []); }, [user]);
  return <DashboardLayout><div className="max-w-4xl mx-auto space-y-6">
    <div className="flex flex-wrap gap-4 justify-between items-center"><h1 className="text-2xl font-bold">我的合作产品</h1><Link className="text-purple-700 underline" href="/dashboard/campaign">发布产品</Link></div>
    <p className="bg-amber-50 p-4 rounded-xl text-amber-900">这是旧版本地演示。跨用户接单、交付和模拟结算请使用新的合作工作台。</p>
    <Link href="/collaborate" className="inline-block rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">进入服务端合作工作台 →</Link>
    {!listings.length && <p className="p-8 bg-white rounded-xl">暂无产品。发布后会保存在这里。</p>}
    {listings.map(l => <article key={l.id} className="bg-white p-6 rounded-xl border space-y-2"><h2 className="font-semibold text-lg">{l.productName}</h2><p>{l.description}</p><p className="text-gray-600">预算 ${l.budget} · 佣金 {l.commissionRate}% · {l.targetPlatforms.join(', ')}</p><span className="text-sm text-amber-800">已保存至本地 · 尚未分发</span></article>)}
  </div></DashboardLayout>;
}
