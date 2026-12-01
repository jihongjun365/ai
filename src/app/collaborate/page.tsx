'use client';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import type { AgentDraft } from '@/lib/agents/types';
import type { Snapshot, OrderStatus, Role } from '@/lib/platform/types';
const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const labels: Record<OrderStatus, string> = { awaiting_payment: '待模拟付款', in_progress: '创作中', submitted: '待卖家验收', revision_requested: '待修改', completed: '已模拟结算', refunded: '已模拟退款', cancelled: '已取消' };
async function api(path: string, body?: unknown) {
  const response = await fetch(`/api/platform/${path}`, { method: body === undefined ? 'GET' : 'POST', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '操作失败');
  return data;
}
function Field({ label, name, type = 'text', placeholder, required = true, defaultValue }: { label: string; name: string; type?: string; placeholder?: string; required?: boolean; defaultValue?: string }) {
  return <label className="block text-sm font-medium text-slate-600">{label}<input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} required={required} step={type === 'number' ? '0.01' : undefined} min={type === 'number' ? '0.01' : undefined} max={type === 'number' ? '1000000' : undefined} maxLength={5000} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500" /></label>;
}
function Button({ children, onClick, disabled, type = 'button' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40">{children}</button>;
}
function formValues(event: FormEvent<HTMLFormElement>) { event.preventDefault(); return Object.fromEntries(new FormData(event.currentTarget)); }
function dollars(value: FormDataEntryValue): number {
  const raw = String(value);
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Error('金额需为正数，最多两位小数');
  return Math.round(Number(raw) * 100);
}
export default function CollaboratePage() {
  const [state, setState] = useState<Snapshot | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [register, setRegister] = useState(false);
  const [role, setRole] = useState<Role>('seller');
  const [agentDraft, setAgentDraft] = useState<AgentDraft|null>(null);
  const [tab, setTab] = useState<'market' | 'orders' | 'ledger'>('market');
  const refresh = async () => { const snapshot = await api('state'); setState(snapshot); };
  useEffect(() => {
    let mounted = true;
    api('state').then(data => { if (mounted) setState(data); }).catch(() => {}).finally(() => { if (mounted) setChecking(false); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    const draftId = new URL(window.location.href).searchParams.get('agentDraft');
    if (state?.user.role !== 'seller' || !draftId) return;
    let active = true;
    api(`agent-drafts/${encodeURIComponent(draftId)}`).then(d => { if(active) setAgentDraft(d); }).catch(() => { if(active) setError('研究草稿不存在或不属于当前账号'); });
    return () => { active = false; };
  }, [state?.user.id, state?.user.role]);
  const run = async (operation: () => Promise<unknown>, success = '操作成功') => {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try { await operation(); await refresh(); setNotice(success); }
    catch (e) { setError(e instanceof Error ? e.message : '操作失败'); }
    finally { setBusy(false); }
  };
  const act = (orderId: string, action: string, body: unknown = {}) => run(() => api(`orders/${orderId}/${action}`, body));
  const seller = state?.user.role === 'seller';
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5">
      <Link href="/" className="text-xl font-extrabold tracking-tight">VerifyKit<span className="ml-2 rounded-lg bg-indigo-50 px-2 py-1 text-xs text-indigo-600">COLLAB</span></Link>
      <div className="flex items-center gap-4 text-sm">{state && <><span>{state.user.name} · {seller ? '卖家' : '创作者'}</span><button disabled={busy} className="text-slate-500" onClick={async () => { setBusy(true); try { await api('auth/logout', {}); setState(null); setNotice(''); setError(''); } catch { setError('退出失败'); } finally { setBusy(false); } }}>退出</button></>}<Link href="/agents" className="font-medium text-indigo-600">智能体研究室</Link><Link href="/" className="text-slate-500">返回首页</Link></div>
    </div></header>
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
      <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">From brief to delivery</p><h1 className="mt-3 text-3xl font-bold tracking-tight">把下一次合作，做成一笔好生意。</h1><p className="mt-3 text-slate-500">发布需求 · 双向选择 · 内容交付 · 验收结算</p></div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>沙箱交易模式</strong> · 资料与订单存入服务端 SQLite，可跨浏览器协作。所有付款、托管和收益均为模拟，不收取真实资金，不可提现。此工作台使用独立的服务端账号；旧本地演示账号不自动迁移。</div>
      {agentDraft && <p className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800">已加载研究草稿，请人工检查并编辑右侧内容。点击“发布合作需求”之前不会创建订单或公开需求。</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{notice}</p>}
      {checking ? <p>正在检查登录状态…</p> : !state ? <div className="grid gap-8 md:grid-cols-2">
        <section className="rounded-2xl bg-slate-900 p-8 text-white"><h2 className="text-2xl font-bold">为结果而合作</h2><ol className="mt-8 space-y-6 text-slate-300"><li>01 / 卖家发布产品与固定合作预算</li><li>02 / 创作者主动申请，双方确认报价</li><li>03 / 模拟付款后创作，可多轮交付修改</li><li>04 / 验收后按 18% 服务费自动计算</li></ol><p className="mt-8 text-sm text-slate-400">当前每个需求限选一位创作者。真实物流、销售佣金、争议仲裁与提现未接入。</p></section>
        <section className="rounded-2xl border bg-white p-6 shadow-sm"><h2 className="text-xl font-bold">{register ? '创建合作账号' : '登录合作工作台'}</h2>
          <form className="mt-5 space-y-4" onSubmit={e => { const v = formValues(e); void run(() => api(register ? 'auth/register' : 'auth/login', { ...v, email: String(v.email).trim(), ...(register ? { role } : {}) }), '欢迎进入合作工作台'); }}>
            {register && <><Field name="name" label="昵称" /><label className="block text-sm text-slate-600">角色<select aria-label="角色" value={role} onChange={e => setRole(e.target.value as Role)} className="mt-1 block w-full rounded-xl border p-3"><option value="seller">我是卖家，发布合作</option><option value="creator">我是创作者，选品接单</option></select></label></>}
            <Field name="email" label="邮箱" type="email" /><Field name="password" label="密码（至少 8 位）" type="password" />
            <Button type="submit" disabled={busy}>{busy ? '处理中…' : register ? '注册并进入' : '登录'}</Button>
          </form><button className="mt-5 text-sm text-indigo-600" onClick={() => { setRegister(!register); setError(''); }}>{register ? '已有账号？去登录' : '还没有账号？注册'}</button>
        </section>
      </div> : <>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[
          ['模拟付款累计', state.totals.paid_cents], ['待验收模拟资金', state.totals.escrow_cents],
          ['模拟创作者收益', state.totals.creator_cents], ['模拟服务费', state.totals.platform_cents], ['模拟退款', state.totals.refunded_cents],
        ].map(([label, value]) => <div key={label} className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-xl font-bold">{money(Number(value))}</p></div>)}</section>
        <nav aria-label="合作导航" className="flex gap-2 border-b pb-3">{([['market', seller ? '产品与申请' : '选品接单'], ['orders', `合作订单 (${state.orders.length})`], ['ledger', '资金流水']] as const).map(([key,label]) => <button key={key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>{label}</button>)}<button disabled={busy} className="ml-auto text-sm text-indigo-600" onClick={() => void run(refresh, '已刷新最新状态')}>刷新</button></nav>
        {tab === 'market' && <div className="grid items-start gap-6 lg:grid-cols-3">
          <section className="space-y-4 lg:col-span-2"><h2 className="text-xl font-bold">{seller ? '我的合作产品' : '可申请的合作产品'}</h2>
            {!state.campaigns.length && <p className="rounded-xl border border-dashed p-8 text-slate-500">{seller ? '发布第一款产品，邀请创作者来申请。' : '暂无开放中的合作需求，请稍后刷新。'}</p>}
            {state.campaigns.map(c => <article key={c.id} className="space-y-4 rounded-2xl border bg-white p-6"><div className="flex flex-wrap justify-between gap-2"><h3 className="text-lg font-bold">{c.title}</h3><span className="rounded-lg bg-indigo-50 px-2 py-1 text-xs text-indigo-700">{c.status === 'open' ? '招募中' : c.status === 'contracted' ? '合作中' : c.status === 'completed' ? '已完成' : '已关闭'}</span></div><p className="whitespace-pre-wrap text-sm text-slate-600">{c.description}</p><p className="text-sm">{c.category} · 预算上限 <strong>{money(c.budget_cents)}</strong></p><p className="whitespace-pre-wrap border-l-2 border-indigo-200 pl-3 text-sm text-slate-500">交付要求：{c.requirements}</p>
              {!seller && (!state.applications.some(a => a.campaign_id === c.id) ? <form className="space-y-3 border-t pt-4" onSubmit={e => { const v = formValues(e); void run(async () => api(`campaigns/${c.id}/apply`, { pitch: v.pitch, quote_cents: dollars(v.quote) }), '申请已发送给卖家'); }}><Field label="合作提案" name="pitch" /><Field label="固定报价（USD，含 18% 平台费）" name="quote" type="number" /><Button type="submit" disabled={busy}>申请合作</Button></form> : <p className="text-sm text-indigo-600">你已提交过该产品申请，可在右侧查看状态。</p>)}
              {seller && state.applications.filter(a => a.campaign_id === c.id).map(a => <div key={a.id} className="space-y-2 rounded-xl bg-slate-50 p-4"><p className="font-semibold">{a.creator_name} · {money(a.quote_cents)}</p><p className="text-sm text-slate-600">{a.pitch}</p><p className="text-xs text-slate-500">{a.status}</p>{a.status === 'pending' && <div className="flex gap-2"><Button disabled={busy} onClick={() => void run(() => api(`applications/${a.id}/accept`, {}), '已确认合作，请前往订单模拟付款')}>确认合作</Button><button disabled={busy} className="px-3 text-sm text-slate-600" onClick={() => void run(() => api(`applications/${a.id}/reject`, {}))}>拒绝申请</button></div>}</div>)}
            </article>)}
          </section>
          <aside className="rounded-2xl border bg-white p-6">{seller ? <><h2 className="font-bold">发布合作需求</h2><form key={agentDraft?.id || 'new'} className="mt-4 space-y-4" onSubmit={e => { const v = formValues(e); const form = e.currentTarget; void run(async () => { await api('campaigns', { title: v.title, description: v.description, category: v.category, requirements: v.requirements, budget_cents: dollars(v.budget) }); form.reset(); }, '需求已发布，创作者可在选品广场看到'); }}><Field label="产品名称" name="title" defaultValue={agentDraft?.title} /><Field label="产品介绍" name="description" defaultValue={agentDraft?.description} /><Field label="品类 / 目标市场" name="category" defaultValue={agentDraft?.category} /><Field label="合作预算（USD）" name="budget" type="number" defaultValue={agentDraft ? (agentDraft.budget_cents/100).toFixed(2) : undefined} /><Field label="交付要求及期限" name="requirements" defaultValue={agentDraft?.requirements} /><Button type="submit" disabled={busy}>发布合作需求</Button></form></> : <><h2 className="font-bold">我的申请</h2><div className="mt-4 space-y-4">{!state.applications.length && <p className="text-sm text-slate-500">还没有申请，选择适合你的产品吧。</p>}{state.applications.map(a => <div key={a.id} className="space-y-2 border-b pb-4"><p className="font-medium">{a.campaign_title}</p><p className="text-sm text-slate-500">{money(a.quote_cents)} · {a.status}</p>{a.status === 'pending' && <button disabled={busy} className="text-sm text-indigo-600" onClick={() => void run(() => api(`applications/${a.id}/withdraw`, {}))}>撤回申请</button>}</div>)}</div></>}</aside>
        </div>}
        {tab === 'orders' && <section className="space-y-5"><h2 className="text-xl font-bold">合作订单</h2>{!state.orders.length && <p className="p-8 text-slate-500">确认申请后会自动生成订单。</p>}{state.orders.map(o => <article key={o.id} className="space-y-5 rounded-2xl border bg-white p-6"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="text-lg font-bold">{o.campaign_title}</h3><p className="mt-1 text-sm text-slate-500">卖家 {o.seller_name} × 创作者 {o.creator_name}</p><p className="mt-1 break-all font-mono text-xs text-slate-400">{o.id}</p></div><span className="self-start rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-700">{labels[o.status]}</span></div>
          <div className="flex flex-wrap gap-4 rounded-xl bg-slate-50 p-4 text-sm"><span>合作总额 <strong>{money(o.gross_cents)}</strong></span><span>18% 服务费 {money(o.fee_cents)}</span><span>创作者净收益 {money(o.creator_cents)}</span></div>
          {seller && o.status === 'awaiting_payment' && <div className="flex gap-3"><Button disabled={busy} onClick={() => void act(o.id, 'pay')}>模拟付款</Button><button disabled={busy} onClick={() => void act(o.id, 'cancel')} className="text-sm text-slate-500">取消未付款订单</button></div>}
          {!seller && ['in_progress','revision_requested'].includes(o.status) && <form className="space-y-3 rounded-xl border p-4" onSubmit={e => { const v = formValues(e); void act(o.id, 'deliver', { url: v.url, note: v.note }); }}><Field name="url" type="url" label="作品链接（HTTP/HTTPS）" /><Field name="note" label="交付说明" /><Button type="submit" disabled={busy}>提交交付</Button></form>}
          {state.deliveries.filter(d => d.order_id === o.id).map((d,i) => <div key={d.id} className="rounded-xl border p-4 text-sm"><p className="font-semibold">交付版本 {i+1}</p><a href={d.url} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-indigo-600 underline">{d.url}</a><p className="mt-2 whitespace-pre-wrap text-slate-500">{d.note}</p></div>)}
          {seller && o.status === 'submitted' && <div className="space-y-3"><Button disabled={busy} onClick={() => void act(o.id, 'approve')}>验收并模拟结算</Button><form className="flex flex-wrap items-end gap-3" onSubmit={e => { const v = formValues(e); void act(o.id, 'revise', { note: v.note }); }}><Field name="note" label="修改要求" /><Button type="submit" disabled={busy}>要求修改</Button></form></div>}
          {seller && ['in_progress','submitted','revision_requested'].includes(o.status) && !state.events.some(e => e.order_id === o.id && e.action === 'refund_requested') && <form className="flex flex-wrap items-end gap-3 border-t pt-4" onSubmit={e => { const v = formValues(e); void act(o.id, 'request_refund', { note: v.note }); }}><Field name="note" label="退款原因（需创作者同意）" /><Button type="submit" disabled={busy}>申请模拟退款</Button></form>}
          {!seller && ['in_progress','submitted','revision_requested'].includes(o.status) && state.events.some(e => e.order_id === o.id && e.action === 'refund_requested') && <div className="rounded-xl bg-amber-50 p-4"><p className="mb-3 text-sm">卖家提出退款。仅在你同意后全额模拟退回，不产生创作者收益。</p><Button disabled={busy} onClick={() => void act(o.id, 'consent_refund')}>同意全额模拟退款</Button></div>}
          <details className="text-xs text-slate-500"><summary className="cursor-pointer">查看订单操作记录</summary><ol className="mt-3 space-y-2">{state.events.filter(e => e.order_id === o.id).map(e => <li key={e.id}>{new Date(e.created_at).toLocaleString()} · {e.action} {e.note}</li>)}</ol></details>
        </article>)}</section>}
        {tab === 'ledger' && <section className="rounded-2xl border bg-white p-6"><h2 className="text-xl font-bold">模拟资金流水</h2><p className="mt-2 text-sm text-slate-500">每条记录从一个模拟账户转向另一个；付款及结算均有唯一约束，不会因重复点击重复记账。只显示你参与订单的数据。</p><div className="mt-5 space-y-3">{!state.transfers.length && <p className="text-slate-500">暂无流水。</p>}{state.transfers.map(t => <div key={t.id} className="flex flex-wrap justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm"><div><p className="font-semibold">{t.kind} · {new Date(t.created_at).toLocaleString()}</p><p className="mt-1 break-all text-xs text-slate-500">{t.debit_account} → {t.credit_account}</p></div><strong>{money(t.amount_cents)}</strong></div>)}</div></section>}
      </>}
      <footer className="border-t pt-5 text-xs leading-6 text-slate-400">USD 固定合作费沙箱 · 一单一创作者 · 18% 服务费在验收后确认 · 拒绝或撤回的申请当前不能重复申请 · 无真实资金托管、无自动提现、无邮件通知 · 外部作品链接未经平台安全审核，请谨慎打开。</footer>
    </main>
  </div>;
}
