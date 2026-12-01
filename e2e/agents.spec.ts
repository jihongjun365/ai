import { test, expect } from '@playwright/test';
const origin=process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:3001';
const task={product:'Agent test product',market:'US',category:'Kitchen',selling_cents:2999,cost_cents:800,shipping_cents:500,platform_fee_bps:1500,test_budget_cents:30000,mode:'demo'};
test('seller executes eight research steps, restores state and explicitly publishes an editable draft',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  const register=await page.request.post(`${origin}/api/platform/auth/register`,{headers:{Origin:origin},data:{email:`agent-ui-${Date.now()}@example.com`,password:'SandboxPass123!',name:'Agent tester',role:'seller'}});expect(register.ok()).toBe(true);
  await page.goto('/agents');await page.getByLabel('产品名称',{exact:true}).fill('Research-to-campaign browser test');
  await page.getByRole('button',{name:'创建任务',exact:true}).click();
  await expect(page.getByText('已完成 0/8',{exact:false})).toBeVisible();
  for(let i=1;i<=8;i++){
    await page.getByRole('button',{name:'执行下一步骤',exact:true}).click();
    await expect(page.getByText(`已完成 ${i}/8`,{exact:false})).toBeVisible();
    if(i===3){await page.reload();await page.getByRole('button').filter({hasText:'Research-to-campaign browser test'}).click();await expect(page.getByText('已完成 3/8',{exact:false})).toBeVisible();}
  }
  await page.getByRole('button',{name:'生成合作草稿（不发布）',exact:true}).click();
  const before=await(await page.request.get(`${origin}/api/platform/state`)).json();expect(before.campaigns).toHaveLength(0);expect(before.transfers).toHaveLength(0);
  await page.getByRole('link',{name:'人工检查并编辑合作草稿 →',exact:true}).click();
  await expect(page.getByLabel('产品名称',{exact:true})).toHaveValue('Research-to-campaign browser test');
  await expect(page.getByLabel('交付要求及期限',{exact:true})).toHaveValue(/内容测试草案/);
  await expect(page.getByText('已加载研究草稿',{exact:false})).toBeVisible();
  const stillBefore=await(await page.request.get(`${origin}/api/platform/state`)).json();expect(stillBefore.campaigns).toHaveLength(0);
  await page.getByLabel('交付要求及期限',{exact:true}).fill('Human reviewed brief: one 30-second unboxing with ad disclosure.');
  await page.getByRole('button',{name:'发布合作需求',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('需求已发布');
  const after=await(await page.request.get(`${origin}/api/platform/state`)).json();expect(after.campaigns).toHaveLength(1);expect(after.orders).toHaveLength(0);
  expect(errors).toEqual([]);
});
test('agent API enforces tenant isolation, creator restrictions and missing-provider behavior',async({playwright})=>{
  const seller=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const attacker=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const creator=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const suffix=Date.now();
  try{
    for(const[ctx,role,name]of[[seller,'seller','owner'],[attacker,'seller','other'],[creator,'creator','creator']]as const){expect((await ctx.post('/api/platform/auth/register',{data:{email:`agent-${name}-${suffix}@example.com`,password:'SandboxPass123!',name,role}})).ok()).toBe(true);}
    expect((await creator.get('/api/platform/agents')).status()).toBe(403);
    const run=await(await seller.post('/api/platform/agents',{data:task})).json();
    expect((await attacker.get(`/api/platform/agents/${run.run.id}`)).status()).toBe(404);
    expect((await attacker.post(`/api/platform/agents/${run.run.id}/advance`,{data:{}})).status()).toBe(404);
    expect((await seller.post(`/api/platform/agents/${run.run.id}/draft`,{data:{}})).status()).toBe(409);
    const config=await(await seller.get('/api/platform/agents')).json();
    if(!config.live_ready)expect((await seller.post('/api/platform/agents',{data:{...task,mode:'live'}})).status()).toBe(503);
    expect((await seller.post(`/api/platform/agents/${run.run.id}/cancel`,{data:{}})).ok()).toBe(true);
    expect((await seller.post(`/api/platform/agents/${run.run.id}/advance`,{data:{}})).status()).toBe(409);
    const state=await(await seller.get('/api/platform/state')).json();expect(state.transfers).toHaveLength(0);
  }finally{await seller.dispose();await attacker.dispose();await creator.dispose();}
});
test('agent lab fits mobile without horizontal overflow',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/agents');
  await expect(page.getByRole('heading',{name:'让专业智能体协作，而不是轮流聊天。'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
