'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  CHANNEL_LABELS,
  DEMAND_CHANNELS,
  type DemandDetail,
  type DemandItemRow,
  type DemandList,
  type DemandReport,
  type DemandReportDetail,
  type ReportPhases,
} from '@/lib/demands/types';
import { scoreDemandMeta, type Verdict } from './verdictMeta';

async function request(path: string, body?: unknown) {
  const response = await fetch(`/api/platform/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '请求失败');
  return data;
}

const PHASE_LABELS: Record<string, string> = { plan: '① 规划研究角度（Planner）', research: '② 并行研究员（Workers）', synthesize: '③ 综合报告（Synthesizer）' };

function VerdictChip({ verdict, total }: { verdict: string; total: number }) {
  const meta = scoreDemandMeta(verdict as Verdict);
  return <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold ${meta.className}`}>{meta.label} {total}</span>;
}

function ScoreBreakdown({ item }: { item: DemandItemRow }) {
  if (!item.score_json) return null;
  const score = JSON.parse(item.score_json) as { dimensions: Array<{ labelZh: string; score: number; weight: number; notes: string }>; rationale: string };
  return (
    <details className="mt-2 rounded-xl bg-slate-50 p-3">
      <summary className="cursor-pointer text-xs font-semibold text-slate-600">评分明细（启发式，需人工复核）</summary>
      <ul className="mt-2 space-y-1.5">
        {score.dimensions.map((d) => (
          <li key={d.labelZh} className="text-xs text-slate-600">
            <div className="flex items-center justify-between gap-2">
              <span>{d.labelZh} <span className="text-slate-400">×{(d.weight * 100).toFixed(0)}%</span></span>
              <span className="font-mono font-semibold">{d.score}</span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-indigo-400" style={{ width: `${d.score}%` }} /></div>
            <p className="mt-0.5 text-[11px] text-slate-400">{d.notes}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-5 text-slate-500">{score.rationale}</p>
    </details>
  );
}

function WorkerNotesView({ output }: { output: unknown }) {
  const notes = (output as { notes?: Array<{ angle: string; notes: { summary: string; key_points: string[] } }> } | undefined)?.notes;
  if (!Array.isArray(notes) || !notes.length) return null;
  return (
    <details className="rounded-xl border bg-slate-50 p-4">
      <summary className="cursor-pointer text-sm font-bold">研究员笔记（{notes.length} 个角度）</summary>
      <div className="mt-3 space-y-4">
        {notes.map((n) => (
          <div key={n.angle} className="border-l-2 border-indigo-300 pl-3">
            <p className="text-sm font-semibold text-slate-700">{n.angle}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{n.notes.summary}</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-slate-500">
              {n.notes.key_points.map((k, i) => <li key={i}>{k}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

function ReportView({ detail }: { detail: DemandReportDetail }) {
  const phases = detail.phases as ReportPhases;
  const output = phases.synthesize?.output as DemandReport | undefined;
  if (!output || detail.report.status !== 'completed') return null;
  const evidenceById = new Map(detail.evidence.map((e) => [e.id, e]));
  return (
    <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
      <div>
        <p className="text-xs font-bold tracking-widest text-emerald-600">AGENT RESEARCHER REPORT · {detail.report.mode === 'demo' ? '演示（模拟）' : '真实模型'}</p>
        <h3 className="mt-1 text-lg font-bold">{output.headline}</h3>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{output.summary}</p>
      {output.claims.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-bold">带引用的结论</h4>
          {output.claims.map((c, i) => (
            <div key={i} className="rounded-xl border border-emerald-100 bg-white p-3 text-sm">
              <p className="text-slate-700">{c.statement}</p>
              <p className="mt-1 text-xs text-slate-400">
                证据：{c.source_ids.length
                  ? c.source_ids.map((id) => {
                      const e = evidenceById.get(id);
                      return e ? <span key={id} className="mr-2"><a href={e.url} target="_blank" rel="noopener noreferrer" className="font-mono text-indigo-600 underline">{id}</a> {e.title.slice(0, 40)}</span> : <span key={id} className="mr-2 font-mono text-red-500">{id}(不存在)</span>;
                    })
                  : '未引用证据，请当作待验证假设'}
              </p>
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <h4 className="text-sm font-bold text-emerald-700">MVP 范围</h4>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{output.plan.mvp}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <h4 className="text-sm font-bold text-emerald-700">变现路径</h4>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">{output.plan.monetization.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <h4 className="text-sm font-bold text-emerald-700">里程碑</h4>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-slate-700">{output.plan.milestones.map((m, i) => <li key={i}>{m}</li>)}</ol>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-white p-4">
          <h4 className="text-sm font-bold text-red-600">风险</h4>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-700">{output.plan.risks.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      </div>
      {output.gaps.length > 0 && (
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <h4 className="font-semibold">证据缺口与限制</h4>
          <ul className="mt-1 list-inside list-disc">{output.gaps.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export default function DemandLab() {
  const [list, setList] = useState<DemandList | null>(null);
  const [detail, setDetail] = useState<DemandDetail | null>(null);
  const [research, setResearch] = useState<DemandReportDetail | null>(null);
  const [selectedItem, setSelectedItem] = useState<string>('');
  const [researchMode, setResearchMode] = useState<'demo' | 'live'>('demo');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [channelErrors, setChannelErrors] = useState<Array<{ channel: string; code: string; message: string }>>([]);

  const load = async () => setList(await request('demands'));
  useEffect(() => { void load().catch((e) => setError(e.message)); }, []);

  // 选中需求变化或任务详情刷新时，自动恢复该需求已有的研究任务（断点续跑）。
  useEffect(() => {
    if (!detail || !selectedItem) { setResearch(null); return; }
    const rep = detail.reports.find((r) => r.item_id === selectedItem);
    if (!rep) { setResearch(null); return; }
    let stale = false;
    void request(`demands/${detail.run.id}/research/${rep.id}`)
      .then((d) => { if (!stale) setResearch(d as DemandReportDetail); })
      .catch((e) => { if (!stale) setError(e.message); });
    return () => { stale = true; };
  }, [detail, selectedItem]);

  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : '操作失败'); } finally { setBusy(false); }
  }

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const channels = DEMAND_CHANNELS.filter((c) => form.get(`ch-${c}`));
    if (!channels.length) { setError('至少选择一个采集渠道'); return; }
    void run(async () => {
      const created: DemandDetail = await request('demands', {
        topic: String(form.get('topic')),
        channels,
        per_channel: Number(form.get('per_channel')) || 5,
        mode: form.get('mode'),
      });
      setDetail(created);
      setResearch(null);
      setSelectedItem(created.items[0]?.id || '');
      try {
        setChannelErrors(created.run.errors_json ? JSON.parse(created.run.errors_json) : []);
      } catch {
        setChannelErrors([]);
      }
    });
  }

  const unauth = error.includes('登录');
  if (unauth) {
    return (
      <div className="rounded-2xl border bg-white p-8">
        <p>请使用合作工作台的卖家账号登录后开始需求采集。</p>
        <Link href="/collaborate" className="mt-4 inline-block text-indigo-600 underline">前往登录</Link>
      </div>
    );
  }

  const nextPhase = research ? (['plan', 'research', 'synthesize'] as const).find((p) => research.phases[p]?.status !== 'completed') : undefined;
  const researchCancelled = !!research?.report.error.startsWith('已取消');
  const reportForSelected = detail?.reports.find((r) => r.item_id === selectedItem);

  return (
    <div className="space-y-6">
      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-sm font-bold">Agent-Reach 渠道</p><p className="mt-1 text-xs text-slate-500">{list ? (list.reach_ready ? '✅ 已安装，可真实采集' : '⚠️ 未检测到 agent-reach，仅演示模式可用') : '检测中…'}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm font-bold">Agent Researcher 模型</p><p className="mt-1 text-xs text-slate-500">{list ? (list.live_ready ? '✅ 真实模型已配置' : '⚠️ 未配置，仅演示模式可用') : '检测中…'}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm font-bold">调用预算</p><p className="mt-1 text-xs text-slate-500">{list ? `模型 ${list.max_model_calls} 次 / 搜索 ${list.max_search_calls} 次 / 每日 ${list.daily_limit} 个任务` : '—'}</p></div>
      </section>

      {error && !unauth && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-bold">① 采集需求</h2>
        <p className="mt-1 text-xs text-slate-500">通过 Agent-Reach 的默认渠道（网页 / GitHub / V2EX / B站 / YouTube）并行采集与主题相关的需求信号。演示模式使用明确标记的占位数据。</p>
        <form className="mt-4 space-y-3" onSubmit={create}>
          <label className="block text-sm text-slate-600">主题（想赚哪类钱 / 想做哪类项目）
            <input name="topic" required minLength={2} maxLength={120} placeholder="例如：跨境电商选品工具" className="mt-1 block w-full rounded-xl border bg-slate-50 px-3 py-2.5" />
          </label>
          <div className="flex flex-wrap gap-3">
            {DEMAND_CHANNELS.map((c) => (
              <label key={c} className="flex items-center gap-1.5 rounded-xl border bg-slate-50 px-3 py-2 text-sm text-slate-600">
                <input type="checkbox" name={`ch-${c}`} defaultChecked />{CHANNEL_LABELS[c]}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <label className="block text-sm text-slate-600">每渠道条数
              <input name="per_channel" type="number" min={1} max={10} defaultValue={5} className="mt-1 block w-28 rounded-xl border bg-slate-50 px-3 py-2.5" />
            </label>
            <label className="block text-sm text-slate-600">模式
              <select name="mode" className="mt-1 block rounded-xl border p-2.5">
                <option value="demo">演示模式（占位数据，不联网）</option>
                <option value="live">真实采集（调用 agent-reach）</option>
              </select>
            </label>
            <button disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">{busy ? '采集中…' : '创建并采集'}</button>
          </div>
        </form>
      </section>

      {detail && (
        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">「{detail.run.topic}」的采集结果</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-lg px-2 py-1 text-xs font-bold ${detail.run.status === 'ready' ? 'bg-emerald-50 text-emerald-700' : detail.run.status === 'cancelled' ? 'bg-slate-200 text-slate-600' : 'bg-red-50 text-red-700'}`}>
                {detail.run.status === 'ready' ? `${detail.items.length} 条需求` : detail.run.status === 'cancelled' ? '已取消' : '采集失败'}
              </span>
              <button disabled={busy} onClick={() => void run(async () => setDetail(await request(`demands/${detail.run.id}/score`)))} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">② 一键评分</button>
              {!['cancelled'].includes(detail.run.status) && (
                <button disabled={busy} onClick={() => void run(async () => { setDetail(await request(`demands/${detail.run.id}/cancel`, {})); })} className="rounded-xl border px-4 py-2 text-sm">取消任务</button>
              )}
            </div>
          </div>
          {detail.run.error && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{detail.run.error}</p>}
          {channelErrors.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-amber-800">
              {channelErrors.map((e) => <li key={e.channel}>{e.channel}：{e.code} — {e.message.slice(0, 160)}</li>)}
            </ul>
          )}
          <div className="mt-4 space-y-3">
            {[...detail.items].sort((a, b) => (b.score_total ?? -1) - (a.score_total ?? -1)).map((item) => (
              <article key={item.id} className={`rounded-xl border p-4 ${selectedItem === item.id ? 'border-indigo-400 bg-indigo-50/30' : 'bg-white'}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-indigo-600">{CHANNEL_LABELS[item.channel]} · {item.kind === 'demo' ? '演示数据' : '真实采集'}{item.author ? ` · ${item.author}` : ''}</p>
                    <a href={item.url || undefined} target="_blank" rel="noopener noreferrer" className="mt-1 block break-words text-sm font-semibold text-slate-800 underline-offset-2 hover:underline">{item.title}</a>
                    <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-slate-500">{item.excerpt.slice(0, 240)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.score_total !== null && item.verdict && <VerdictChip verdict={item.verdict} total={item.score_total} />}
                    <label className="flex items-center gap-1 text-xs text-slate-500">
                      <input type="radio" name="picked" checked={selectedItem === item.id} onChange={() => { setSelectedItem(item.id); setResearchMode(detail.run.mode); }} />研究
                    </label>
                  </div>
                </div>
                <ScoreBreakdown item={item} />
              </article>
            ))}
            {!detail.items.length && <p className="rounded-xl border border-dashed p-6 text-sm text-slate-500">没有采集到需求条目。检查 agent-reach 安装或改用演示模式。</p>}
          </div>
        </section>
      )}

      {detail && detail.items.some((i) => i.score_total !== null) && detail.run.status !== 'cancelled' && (
        <section className="rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">③ 用 Agent Researcher 生成项目方案</h2>
              <p className="mt-1 text-xs text-slate-500">选中一条需求，按 planner → 并行 workers → synthesizer 逐步研究；每个阶段的结果都会保存，刷新或切换后可自动恢复继续。</p>
            </div>
            <div className="flex items-end gap-2">
              <label className="block text-sm text-slate-600">研究模式
                <select value={researchMode} onChange={(e) => setResearchMode(e.target.value as 'demo' | 'live')} className="mt-1 block rounded-xl border p-2.5">
                  <option value="demo">演示（不调用模型）</option>
                  <option value="live" disabled={!list?.live_ready}>真实模型{list?.live_ready ? '' : '（未配置）'}</option>
                </select>
              </label>
              {!reportForSelected && (
                <button
                  disabled={busy || !selectedItem}
                  onClick={() => void run(async () => {
                    const created: DemandReportDetail = await request(`demands/${detail.run.id}/research`, { item_id: selectedItem, mode: researchMode });
                    setResearch(created);
                  })}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                >
                  开始研究
                </button>
              )}
              {researchCancelled && (
                <button
                  disabled={busy}
                  onClick={() => void run(async () => {
                    const created: DemandReportDetail = await request(`demands/${detail.run.id}/research`, { item_id: selectedItem, mode: research?.report.mode || researchMode });
                    setResearch(created);
                  })}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                >
                  重新开始研究
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {research && (
        <section className="space-y-4 rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">研究执行 · {research.report.mode === 'demo' ? '演示' : '真实模型'}</h2>
            <div className="flex items-center gap-3">
              <p className="text-xs text-slate-500">模型调用 {research.report.model_calls}/{list?.max_model_calls ?? 6} · 搜索 {research.report.search_calls}/{list?.max_search_calls ?? 4}</p>
              {!['completed'].includes(research.report.status) && !researchCancelled && (
                <button disabled={busy} onClick={() => void run(async () => setResearch(await request(`demands/${detail!.run.id}/research/cancel`, { report_id: research.report.id })))} className="rounded-xl border px-3 py-1.5 text-xs">取消研究</button>
              )}
            </div>
          </div>
          <div className="space-y-2">
            {(['plan', 'research', 'synthesize'] as const).map((phase) => {
              const state = research.phases[phase];
              return (
                <div key={phase} className="flex items-center justify-between rounded-xl border bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">{PHASE_LABELS[phase]}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {state?.status === 'completed' ? '✅ 已完成' : state?.status === 'running' ? '执行中…' : state?.status === 'failed' ? `❌ 失败（尝试 ${state.attempts ?? 0}/3）` : '待执行'}
                      {state?.error ? ` — ${state.error}` : ''}
                    </p>
                  </div>
                  {state?.status === 'completed' && phase === 'plan' && Array.isArray((state.output as { angles?: unknown[] })?.angles) && (
                    <p className="max-w-md truncate text-xs text-slate-400">{(state.output as { angles: Array<{ title: string }> }).angles.map((a) => a.title).join(' / ')}</p>
                  )}
                </div>
              );
            })}
          </div>
          <WorkerNotesView output={research.phases.research?.status === 'completed' ? research.phases.research.output : undefined} />
          {research.report.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{research.report.error}</p>}
          {nextPhase && !researchCancelled && (
            <button
              disabled={busy}
              onClick={() => void run(async () => setResearch(await request(`demands/${detail!.run.id}/research/advance`, { report_id: research.report.id })))}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-40"
            >
              {busy ? '执行中，请稍候…' : `执行：${PHASE_LABELS[nextPhase]}`}
            </button>
          )}
          <ReportView detail={research} />
          {research.evidence.length > 0 && (
            <details className="rounded-xl border bg-slate-50 p-4">
              <summary className="cursor-pointer text-sm font-bold">研究证据库（{research.evidence.length}）</summary>
              <div className="mt-3 space-y-3">
                {research.evidence.map((ev) => (
                  <div key={ev.id} className="border-t pt-2 text-sm">
                    <a href={ev.url} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-600 underline">{ev.title}</a>
                    <p className="text-xs text-amber-700">{ev.kind === 'demo' ? '演示占位，不是真实证据' : 'agent-reach 检索摘要，尚未全文核验'} · 角度 {ev.angle} · <span className="font-mono">{ev.id}</span></p>
                    <p className="mt-1 break-words text-xs text-slate-500">{ev.excerpt.slice(0, 300)}</p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
