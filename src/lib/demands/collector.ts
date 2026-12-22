// ============================================================
// Agent-Reach 采集器：以子进程方式调用 vendored 的 agent-reach
// CLI（third_party/Agent-Reach，MIT），解析其 JSON envelope，
// 归一化为需求条目。单渠道失败不影响其它渠道。
// ============================================================

import { spawn } from 'node:child_process';
import path from 'node:path';
import {
  DEMAND_CHANNELS,
  type DemandChannel,
  type DemandInput,
  type DemandItemData,
  type ReachEnvelope,
} from './types';

export type ReachRunner = (args: string[], timeoutMs?: number) => Promise<ReachEnvelope>;

const DEFAULT_TIMEOUT_MS = 15000;
const REPO_ROOT = process.cwd();
const VENDORED_ROOT = path.join(REPO_ROOT, 'third_party', 'Agent-Reach');

/** 采集时各渠道的动作与查询模板（v2ex 无全文搜索，用热门列表）。 */
export const CHANNEL_ACTIONS: Record<DemandChannel, { args: (topic: string, limit: number) => string[] }> = {
  web: { args: (topic, limit) => ['web', 'search', `${topic} 需求`, '--limit', String(limit)] },
  github: { args: (topic, limit) => ['github', 'search', topic, '--limit', String(limit)] },
  v2ex: { args: (_topic, limit) => ['v2ex', 'hot', '--limit', String(limit)] },
  bilibili: { args: (topic, limit) => ['bilibili', 'search', topic, '--limit', String(limit)] },
  youtube: { args: (topic, limit) => ['youtube', 'search', topic, '--limit', String(limit)] },
};

function binaryCandidates(): string[] {
  const fromEnv = process.env.AGENT_REACH_BIN?.trim();
  return fromEnv ? [fromEnv, 'agent-reach'] : ['agent-reach'];
}

/** 生成默认的 CLI runner：解析 AGENT_REACH_BIN 或 PATH 中的 agent-reach。 */
export function spawnReachRunner(): ReachRunner {
  return (args, timeoutMs = DEFAULT_TIMEOUT_MS) =>
    new Promise<ReachEnvelope>((resolve) => {
      const bin = binaryCandidates()[0];
      let child: ReturnType<typeof spawn>;
      try {
        child = spawn(bin, args, { cwd: VENDORED_ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
      } catch (e) {
        resolve({ ok: false, error: { code: 'SPAWN_FAILED', message: e instanceof Error ? e.message : '无法启动 agent-reach' } });
        return;
      }
      let out = '';
      let done = false;
      const finish = (envelope: ReachEnvelope) => {
        if (done) return;
        done = true;
        resolve(envelope);
      };
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        finish({ ok: false, error: { code: 'TIMEOUT', message: `agent-reach 超过 ${Math.round(timeoutMs / 1000)} 秒未返回` } });
      }, timeoutMs);
      child.stdout?.on('data', (d: Buffer) => {
        out += d.toString('utf8');
        if (out.length > 2_000_000) {
          child.kill('SIGKILL');
          finish({ ok: false, error: { code: 'OUTPUT_TOO_LARGE', message: 'agent-reach 输出过大' } });
        }
      });
      child.on('error', (e) => {
        clearTimeout(timer);
        finish({ ok: false, error: { code: 'SPAWN_FAILED', message: e.message } });
      });
      child.on('close', () => {
        clearTimeout(timer);
        const line = out.split('\n').reverse().find((l) => l.trim().startsWith('{'));
        if (!line) {
          finish({ ok: false, error: { code: 'NO_OUTPUT', message: 'agent-reach 没有返回 JSON 输出' } });
          return;
        }
        try {
          finish(JSON.parse(line) as ReachEnvelope);
        } catch {
          finish({ ok: false, error: { code: 'BAD_JSON', message: 'agent-reach 输出无法解析为 JSON' } });
        }
      });
    });
}

/** 探测 agent-reach 是否可用（channels 命令离线、快速）。 */
export async function probeReach(runner: ReachRunner = spawnReachRunner()): Promise<{ ready: boolean; channels: string[]; error?: string }> {
  try {
    const envelope = await runner(['channels'], 10000);
    if (!envelope.ok) return { ready: false, channels: [], error: envelope.error?.message || 'agent-reach 不可用' };
    const list = (envelope as unknown as { channels?: Array<{ name?: string }> }).channels || [];
    return { ready: true, channels: list.map((c) => String(c.name || '')).filter(Boolean) };
  } catch (e) {
    return { ready: false, channels: [], error: e instanceof Error ? e.message : 'agent-reach 不可用' };
  }
}

/** 把单条 CLI 返回归一化为需求条目。 */
export function normalizeItem(channel: DemandChannel, raw: NonNullable<ReachEnvelope['items']>[number], kind: 'demo' | 'live'): DemandItemData | null {
  const title = String(raw.title || '').trim().slice(0, 400);
  if (!title) return null;
  return {
    channel,
    title,
    url: String(raw.url || '').trim().slice(0, 1000),
    excerpt: String(raw.text || '').trim().slice(0, 4000),
    published_at: String(raw.published_at || '').trim().slice(0, 40),
    author: String(raw.author || '').trim().slice(0, 200),
    kind,
  };
}

export interface CollectResult {
  items: DemandItemData[];
  errors: Array<{ channel: DemandChannel; code: string; message: string }>;
}

/** 并行采集所选渠道；渠道级错误被记录而不是中断整体。 */
export async function collectDemands(input: DemandInput, runner: ReachRunner = spawnReachRunner()): Promise<CollectResult> {
  const results = await Promise.all(
    input.channels.map(async (channel) => {
      const action = CHANNEL_ACTIONS[channel];
      const envelope = await runner(action.args(input.topic, input.per_channel));
      if (!envelope.ok) {
        return {
          items: [] as DemandItemData[],
          errors: [{ channel, code: envelope.error?.code || 'UNKNOWN', message: envelope.error?.message || `${channel} 渠道采集失败` }],
        };
      }
      const items = (envelope.items || [])
        .map((raw) => normalizeItem(channel, raw, 'live'))
        .filter((x): x is DemandItemData => x !== null)
        .slice(0, input.per_channel);
      return { items, errors: [] as CollectResult['errors'] };
    }),
  );
  return {
    items: results.flatMap((r) => r.items),
    errors: results.flatMap((r) => r.errors),
  };
}

/**
 * 供 Agent Researcher worker 使用的检索：web search 优先，
 * 依次降级 github search（完整查询）→ github search（宽泛查询 fallbackQuery）。
 * 一次调用只消耗一次搜索预算，内部降级不额外计数。
 */
export async function reachWebSearch(
  query: string,
  runner: ReachRunner = spawnReachRunner(),
  fallbackQuery?: string,
): Promise<Array<{ title: string; url: string; excerpt: string }>> {
  const attempts: string[] = [];
  const attempts_list: Array<{ channel: string; args: string[] }> = [
    { channel: 'web', args: ['web', 'search', query, '--limit', '4'] },
    { channel: 'github', args: ['github', 'search', query, '--limit', '4'] },
  ];
  if (fallbackQuery && fallbackQuery !== query) {
    attempts_list.push({ channel: 'github', args: ['github', 'search', fallbackQuery, '--limit', '4'] });
  }
  for (const attempt of attempts_list) {
    try {
      const envelope = await runner(attempt.args);
      if (envelope.ok) {
        const hits = (envelope.items || [])
          .map((raw) => normalizeItem('web', raw, 'live'))
          .filter((x): x is DemandItemData => x !== null)
          .map((x) => ({ title: x.title, url: x.url, excerpt: x.excerpt }));
        if (hits.length) return hits;
        attempts.push(`${attempt.channel}: 无结果`);
      } else {
        attempts.push(`${envelope.channel || attempt.channel}: ${envelope.error?.code || 'UNKNOWN'}`);
      }
    } catch (e) {
      attempts.push(`${attempt.channel}: ${e instanceof Error ? e.message.slice(0, 80) : '失败'}`);
    }
  }
  throw new Error(`检索不可用（${[...new Set(attempts)].join('；')}）`);
}

export const ALL_DEMAND_CHANNELS = DEMAND_CHANNELS;
