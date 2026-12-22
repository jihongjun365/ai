import { AgentService } from '@/lib/agents/service';
import { DemandService } from '@/lib/demands/service';
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { openDatabase } from '@/lib/platform/database';
import { PlatformService, PlatformError } from '@/lib/platform/service';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const COOKIE = 'vk_platform_session';
let service: PlatformService | undefined;
const getService = () => service ||= new PlatformService(openDatabase());
let agents: AgentService | undefined;
const getAgents = () => agents ||= new AgentService(getService().db);
let demands: DemandService | undefined;
const getDemands = () => demands ||= new DemandService(getService().db);
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await context.params;
    const route = path.join('/');
    const token = request.cookies.get(COOKIE)?.value;
    if (request.method === 'GET') {
      const s = getService(); const user = s.authenticate(token);
      if (route === 'state') return json(s.snapshot(user.id));
      if (route === 'agents') return json(getAgents().list(user.id));
      if (path.length === 2 && path[0] === 'agents') return json(getAgents().detail(user.id,path[1]));
      if (path.length === 2 && path[0] === 'agent-drafts') return json(getAgents().readDraft(user.id,path[1]));
      if (route === 'demands') return json(await getDemands().list(user.id));
      if (path.length === 2 && path[0] === 'demands') return json(getDemands().detail(user.id,path[1]));
      if (path.length === 4 && path[0] === 'demands' && path[2] === 'research') return json(getDemands().researchDetail(user.id,path[1],path[3]));
      return json({ error: '接口不存在' }, 404);
    }
    // SameSite cookies plus mandatory Origin protect browser mutations against CSRF.
    const origin = request.headers.get('origin');
    let originHost = '';
    try { originHost = origin ? new URL(origin).host : ''; } catch { /* Invalid origin is denied below. */ }
    if (!originHost || originHost !== request.headers.get('host')) return json({ error: '请求来源不匹配' }, 403);
    if (!request.headers.get('content-type')?.includes('application/json')) return json({ error: '需要 JSON 请求' }, 415);
    const raw = await request.text();
    if (raw.length > 20000) return json({ error: '请求过大' }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return json({ error: '无效 JSON' }, 400); }
    const s = getService();
    if (['auth/register', 'auth/login'].includes(route)) {
      const result = route === 'auth/register' ? s.register(body) : s.login(body);
      const response = json({ user: result.user });
      response.cookies.set(COOKIE, result.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/platform', maxAge: 604800 });
      return response;
    }
    if (route === 'auth/logout') {
      if (token) s.logout(token);
      const response = json({ ok: true }); response.cookies.set(COOKIE, '', { path: '/api/platform', maxAge: 0, httpOnly: true, sameSite: 'strict' }); return response;
    }
    const user = s.authenticate(token);
    if (route === 'agents') return json(getAgents().create(user.id,body),201);
    if (path.length === 3 && path[0] === 'agents') {
      if(path[2] === 'advance') return json(await getAgents().advance(user.id,path[1]));
      if(path[2] === 'cancel') return json(getAgents().cancel(user.id,path[1]));
      if(path[2] === 'draft') return json(getAgents().draft(user.id,path[1]));
    }
    if (route === 'demands') return json(await getDemands().create(user.id,body),201);
    if (path.length === 3 && path[0] === 'demands') {
      if(path[2] === 'score') return json(getDemands().score(user.id,path[1]));
      if(path[2] === 'research') return json(getDemands().researchInit(user.id,path[1],body),201);
      if(path[2] === 'cancel') return json(getDemands().cancel(user.id,path[1]));
    }
    if (path.length === 4 && path[0] === 'demands' && path[2] === 'research') {
      if(path[3] === 'advance') return json(await getDemands().researchAdvance(user.id,path[1],body));
      if(path[3] === 'cancel') return json(getDemands().cancelResearch(user.id,path[1],body));
    }
    if (route === 'campaigns') return json(s.createCampaign(user.id, body), 201);
    if (path.length === 3 && path[0] === 'campaigns' && path[2] === 'apply') return json(s.apply(user.id, path[1], body), 201);
    if (path.length === 3 && path[0] === 'applications' && ['accept','reject','withdraw'].includes(path[2])) return json(s.decide(user.id, path[1], path[2] as 'accept' | 'reject' | 'withdraw'));
    if (path.length === 3 && path[0] === 'orders') return json(s.act(user.id, path[1], path[2], body));
    return json({ error: '接口不存在' }, 404);
  } catch (e) {
    if (e instanceof PlatformError) return json({ error: e.message }, e.status);
    if (e instanceof ZodError) return json({ error: '输入无效，请检查必填字段、金额或链接', details: e.flatten() }, 400);
    console.error('Platform request failed:', e instanceof Error ? e.message : 'Unknown error');
    return json({ error: '服务暂时不可用，请稍后重试' }, 500);
  }
}
export const GET = handle;
export const POST = handle;
