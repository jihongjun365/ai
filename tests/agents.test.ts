import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { openDatabase } from '@/lib/platform/database';
import { PlatformService, PlatformError } from '@/lib/platform/service';
import { AgentService, economics, MAX_MODEL_CALLS } from '@/lib/agents/service';
import { type AgentProvider, type ModelTask, SDKAgentProvider } from '@/lib/agents/provider';
import { AGENTS, type Finding, type ResearchInput } from '@/lib/agents/types';
const input:ResearchInput={product:'Portable blender',market:'United States',category:'Kitchen',selling_cents:2999,cost_cents:800,shipping_cents:500,platform_fee_bps:1500,test_budget_cents:30000,question:'Is a test justified?',mode:'demo'};
const result:Finding={title:'Test result',summary:'Evidence is limited.',claims:[],recommendations:['Test one observable content hypothesis'],gaps:['No attributed sales']};
let s:AgentService, p:PlatformService, seller:string, other:string, creator:string;
beforeEach(()=>{
  const db=openDatabase(':memory:');p=new PlatformService(db);s=new AgentService(db);
  seller=p.register({email:'seller@test.com',password:'password123',name:'Seller',role:'seller'}).user.id;
  other=p.register({email:'other@test.com',password:'password123',name:'Other',role:'seller'}).user.id;
  creator=p.register({email:'creator@test.com',password:'password123',name:'Creator',role:'creator'}).user.id;
});
afterEach(()=>{s.db.close();vi.unstubAllEnvs();vi.unstubAllGlobals();});
function configure(){vi.stubEnv('AGENT_API_KEY','test-not-a-real-key');vi.stubEnv('AGENT_MODEL','test-model');vi.stubEnv('AGENT_BASE_URL','https://model.example/v1');}
function fake(fn?:(task:ModelTask)=>Promise<Finding>):AgentProvider{return{generate:fn|| (async t=>{t.reserveCall();return result;})};}
async function finish(service:AgentService,id:string){for(let i=0;i<AGENTS.length;i++)await service.advance(seller,id);return service.detail(seller,id);}
function status(fn:()=>unknown,code:number){try{fn();throw new Error('Expected failure');}catch(e){expect(e).toBeInstanceOf(PlatformError);expect((e as PlatformError).status).toBe(code);}}
describe('research workflow and deterministic tools',()=>{
  it('finishes eight demo steps, distinguishes simulated evidence and creates an idempotent draft without publishing',async()=>{
    const d=s.create(seller,input);const done=await finish(s,d.run.id);
    expect(done.run.status).toBe('completed');expect(done.steps).toHaveLength(8);expect(done.steps.every(t=>t.status==='completed')).toBe(true);
    expect(done.run.model_calls).toBe(0);expect(done.run.search_calls).toBe(0);expect(done.sources[0].kind).toBe('demo');
    expect(done.steps[7].output_json).toContain('没有真实搜索证据');
    const draft=s.draft(seller,d.run.id);expect(s.draft(seller,d.run.id)).toEqual(draft);
    expect(p.snapshot(seller).campaigns).toHaveLength(0);expect(p.snapshot(seller).transfers).toHaveLength(0);
  });
  it('computes integer cents, separates sales platform fees, and handles zero/negative contribution',()=>{
    expect(economics(input).contribution_cents).toBe(1249);expect(economics(input).break_even_units).toBe(25);
    expect(economics({...input,cost_cents:0}).contribution_cents).toBe(2049);
    const loss=economics({...input,cost_cents:10000});expect(loss.break_even_cpa_cents).toBe(0);expect(loss.break_even_units).toBeNull();
  });
  it('blocks missing live configuration, invalid input and premature drafts',()=>{
    vi.stubEnv('AGENT_API_KEY','');status(()=>s.create(seller,{...input,mode:'live'}),503);
    expect(()=>s.create(seller,{...input,selling_cents:-1})).toThrow();
    const run=s.create(seller,input);status(()=>s.draft(seller,run.run.id),409);
  });
  it('enforces ownership and seller role for reads, drafts, writes and private histories',async()=>{
    const run=s.create(seller,input);status(()=>s.detail(other,run.run.id),404);status(()=>s.cancel(other,run.run.id),404);
    status(()=>s.create(creator,input),403);status(()=>s.list(creator),403);
    expect(s.list(other).runs).toEqual([]);
    await finish(s,run.run.id);const draft=s.draft(seller,run.run.id)!;
    status(()=>s.readDraft(other,draft.id),404);
  });
  it('limits task creation per seller without blocking another seller',()=>{
    for(let i=0;i<10;i++)s.create(seller,input);status(()=>s.create(seller,input),429);expect(s.create(other,input).run.status).toBe('ready');
  });
  it('cancels tasks and prevents execution after cancellation',async()=>{
    const run=s.create(seller,input);s.cancel(seller,run.run.id);
    await expect(s.advance(seller,run.run.id)).rejects.toMatchObject({status:409});
    expect(s.detail(seller,run.run.id).run.model_calls).toBe(0);
  });
});
describe('real provider boundary with injected test doubles',()=>{
  it('records model and search reservations, validates citations and only shares aggregate creator counts',async()=>{
    configure();vi.stubEnv('TAVILY_API_KEY','fake-test-key');
    const service=new AgentService(s.db,fake(async t=>{
      t.reserveCall();if(t.agent==='market'){
        const rows=await t.tools.marketSearch('portable blender US') as {id:string}[];
        return {...result,claims:[{statement:'Search excerpt only, not verified demand.',source_ids:[rows[0].id]}]};
      }
      if(t.agent==='creator')expect(t.tools.creatorPool()).toEqual([{registered_creators:1}]);
      return result;
    }),async()=>[{title:'Example source',url:'https://example.com/report',content:'An unverified excerpt.'}]);
    const run=service.create(seller,{...input,mode:'live'});const done=await finish(service,run.run.id);
    expect(done.run.model_calls).toBe(5);expect(done.run.search_calls).toBe(1);expect(done.sources[0].kind).toBe('search_excerpt');
    expect(done.traces.some(t=>t.tool==='creatorPool')).toBe(true);
  });
  it('does not silently switch failed live tasks to demo and never exposes provider secrets',async()=>{
    configure();const service=new AgentService(s.db,fake(async t=>{t.reserveCall();throw new Error('Authorization: test-not-a-real-key');}));
    const run=service.create(seller,{...input,mode:'live'});const done=await service.advance(seller,run.run.id);
    expect(done.run.status).toBe('failed');expect(done.steps[0].engine).toBe('model');expect(done.steps[0].output_json).toBeNull();
    expect(JSON.stringify(done)).not.toContain('test-not-a-real-key');
    await service.advance(seller,run.run.id);await service.advance(seller,run.run.id);
    await expect(service.advance(seller,run.run.id)).rejects.toMatchObject({status:429});
  });
  it('caps market search before the fourth paid request',async()=>{
    configure();vi.stubEnv('TAVILY_API_KEY','fake-test-key');let searches=0;
    const service=new AgentService(s.db,fake(async t=>{
      t.reserveCall();for(let i=0;i<4;i++)await t.tools.marketSearch(`query ${i}`);return result;
    }),async()=>{searches++;return [{title:'Source',url:'https://example.com',content:'Snippet'}];});
    const run=service.create(seller,{...input,mode:'live'});const done=await service.advance(seller,run.run.id);
    expect(searches).toBe(3);expect(done.run.search_calls).toBe(3);expect(done.run.status).toBe('failed');
  });
  it('rejects fabricated or cross-task source IDs',async()=>{
    configure();const service=new AgentService(s.db,fake(async t=>{t.reserveCall();return {...result,claims:[{statement:'Unsupported',source_ids:['another-task-source']}]};}));
    const run=service.create(seller,{...input,mode:'live'});const done=await service.advance(seller,run.run.id);
    expect(done.run.status).toBe('failed');expect(done.run.error).toContain('不存在的证据');
  });
  it('enforces call caps before invoking the model and counts failed reservations conservatively',async()=>{
    configure();let invoked=0;
    const service=new AgentService(s.db,fake(async t=>{t.reserveCall();invoked++;return result;}));
    const run=service.create(seller,{...input,mode:'live'});s.db.prepare('UPDATE agent_runs SET model_calls=? WHERE id=?').run(MAX_MODEL_CALLS,run.run.id);
    const done=await service.advance(seller,run.run.id);expect(done.run.status).toBe('failed');expect(invoked).toBe(0);expect(done.run.model_calls).toBe(MAX_MODEL_CALLS);
  });
  it('rejects overlapping execution and fences a result after cancellation',async()=>{
    configure();let release!:(value:Finding)=>void;
    const service=new AgentService(s.db,fake(async t=>{t.reserveCall();return new Promise(r=>{release=r;});}));
    const run=service.create(seller,{...input,mode:'live'});const pending=service.advance(seller,run.run.id);
    await expect(service.advance(seller,run.run.id)).rejects.toMatchObject({status:409});
    service.cancel(seller,run.run.id);release(result);const done=await pending;
    expect(done.run.status).toBe('cancelled');expect(done.steps[0].output_json).toBeNull();
  });
  it('recovers an abandoned execution after its lease expires',async()=>{
    const run=s.create(seller,input);s.db.prepare("UPDATE agent_runs SET status='running',lease_token='old',lease_until=0 WHERE id=?").run(run.run.id);
    s.db.prepare("UPDATE agent_steps SET status='running',attempts=1 WHERE run_id=? AND position=0").run(run.run.id);
    const done=await s.advance(seller,run.run.id);expect(done.steps[0].status).toBe('completed');expect(done.steps[0].attempts).toBe(2);
  });
});
describe('installed open source SDK integration',()=>{
  it('executes a real SDK tool loop against a mocked compatible HTTP response',async()=>{
    configure();let requests=0,reserved=0,read=0;
    vi.stubGlobal('fetch',vi.fn(async()=>{
      requests++;const toolCall=requests===1;
      return new Response(JSON.stringify({id:'test-response',object:'chat.completion',created:1,model:'test-model',choices:[{index:0,message:toolCall?{role:'assistant',content:null,tool_calls:[{id:'tool-1',type:'function',function:{name:'readEvidence',arguments:'{}'}}]}:{role:'assistant',content:JSON.stringify(result)},finish_reason:toolCall?'tool_calls':'stop'}],usage:{prompt_tokens:10,completion_tokens:20,total_tokens:30}}),{headers:{'Content-Type':'application/json'}});
    }));
    const output=await new SDKAgentProvider().generate({agent:'market',prompt:'Read available evidence and state gaps.',signal:AbortSignal.timeout(5000),reserveCall:()=>{reserved++;},tools:{evidence:()=>{read++;return [];},marketSearch:async()=>[],creatorPool:()=>[]}});
    expect(output).toEqual(result);expect(requests).toBe(2);expect(reserved).toBe(2);expect(read).toBe(1);
  });
});
