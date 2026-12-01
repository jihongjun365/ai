import { verifyRequest } from './requests';
import type { z } from 'zod';
/** Shared request contract so the UI cannot silently drift from the API. */
export async function verifyProduct(input: z.input<typeof verifyRequest>) {
  const payload = verifyRequest.parse(input);
  const response = await fetch('/api/verify', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : '验证失败，请重试');
  if (!data || !Number.isFinite(data.score) || !['GREENLIGHT', 'GO', 'FIX', 'KILL'].includes(data.verdict) || !data.metrics) throw new Error('报告格式无效，请重试');
  return data;
}
