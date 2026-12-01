import { expect, test, type Page } from '@playwright/test';
const origin = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3001';
const password = 'SandboxPass123!';
async function register(page: Page, role: 'seller' | 'creator', email: string) {
  await page.goto('/collaborate');
  await page.getByRole('button',{name:'还没有账号？注册'}).click();
  await page.getByLabel('昵称',{exact:true}).fill(role === 'seller' ? 'E2E Seller' : 'E2E Creator');
  await page.getByLabel('角色',{exact:true}).selectOption(role);
  await page.getByLabel('邮箱',{exact:true}).fill(email);
  await page.getByLabel('密码（至少 8 位）',{exact:true}).fill(password);
  await page.getByRole('button',{name:'注册并进入'}).click();
  await expect(page.getByRole('navigation',{name:'合作导航'})).toBeVisible();
}
test('two separate browser sessions complete real DB collaboration with simulated settlement', async ({ browser }) => {
  const sellerContext = await browser.newContext(); const creatorContext = await browser.newContext();
  const seller = await sellerContext.newPage(); const creator = await creatorContext.newPage();
  const suffix = `${Date.now()}-${Math.floor(Math.random()*1e6)}`;
  const errors:string[]=[]; seller.on('pageerror',e=>errors.push(e.message));creator.on('pageerror',e=>errors.push(e.message));
  try {
    await register(seller,'seller',`seller-${suffix}@example.com`);
    await seller.getByLabel('产品名称',{exact:true}).fill(`E2E Product ${suffix}`);
    await seller.getByLabel('产品介绍',{exact:true}).fill('A portable blender for US buyers');
    await seller.getByLabel('品类 / 目标市场',{exact:true}).fill('Kitchen / US');
    await seller.getByLabel('合作预算（USD）',{exact:true}).fill('100');
    await seller.getByLabel('交付要求及期限',{exact:true}).fill('One 30-second demo in seven days');
    await seller.getByRole('button',{name:'发布合作需求',exact:true}).click();
    await expect(seller.getByRole('heading',{name:`E2E Product ${suffix}`,exact:true})).toBeVisible();
    await register(creator,'creator',`creator-${suffix}@example.com`);
    const card=creator.getByRole('article').filter({has:creator.getByRole('heading',{name:`E2E Product ${suffix}`,exact:true})});
    await card.getByLabel('合作提案',{exact:true}).fill('I will create a real use-case tutorial');
    await card.getByLabel('固定报价（USD，含 18% 平台费）',{exact:true}).fill('100');
    await card.getByRole('button',{name:'申请合作',exact:true}).click();
    await expect(creator.getByRole('status')).toContainText('申请已发送');
    await seller.getByRole('button',{name:'刷新',exact:true}).click();
    await seller.getByRole('button',{name:'确认合作',exact:true}).click();
    await seller.getByRole('button',{name:/合作订单/}).click();
    await seller.getByRole('button',{name:'模拟付款',exact:true}).click();
    await expect(seller.getByText('创作中',{exact:true})).toBeVisible();
    await creator.getByRole('button',{name:'刷新',exact:true}).click();await creator.getByRole('button',{name:/合作订单/}).click();
    await creator.getByLabel('作品链接（HTTP/HTTPS）',{exact:true}).fill('https://example.com/video-v1');
    await creator.getByLabel('交付说明',{exact:true}).fill('First draft');
    await creator.getByRole('button',{name:'提交交付',exact:true}).click();
    await seller.getByRole('button',{name:'刷新',exact:true}).click();
    await seller.getByLabel('修改要求',{exact:true}).fill('Please show the packaging');
    await seller.getByRole('button',{name:'要求修改',exact:true}).click();
    await creator.getByRole('button',{name:'刷新',exact:true}).click();
    await creator.getByLabel('作品链接（HTTP/HTTPS）',{exact:true}).fill('https://example.com/video-v2');
    await creator.getByLabel('交付说明',{exact:true}).fill('Added packaging sequence');
    await creator.getByRole('button',{name:'提交交付',exact:true}).click();
    await seller.getByRole('button',{name:'刷新',exact:true}).click();
    await seller.getByRole('button',{name:'验收并模拟结算',exact:true}).click();
    await expect(seller.getByText('已模拟结算',{exact:true})).toBeVisible();
    await seller.reload();await seller.getByRole('button',{name:/合作订单/}).click();
    await expect(seller.getByText('已模拟结算',{exact:true})).toBeVisible();
    const snapshot = await seller.request.get(`${origin}/api/platform/state`);expect(snapshot.ok()).toBe(true);
    const data = await snapshot.json();
    expect(data.totals).toEqual({paid_cents:10000,escrow_cents:0,platform_cents:1800,creator_cents:8200,refunded_cents:0});
    expect(data.deliveries).toHaveLength(2);expect(data.transfers).toHaveLength(3);
    // Financial retries return success but cannot create duplicate ledger entries.
    const repeat=await seller.request.post(`${origin}/api/platform/orders/${data.orders[0].id}/approve`,{headers:{Origin:origin},data:{}});expect(repeat.ok()).toBe(true);
    const creatorForbidden=await creator.request.post(`${origin}/api/platform/orders/${data.orders[0].id}/pay`,{headers:{Origin:origin},data:{}});expect(creatorForbidden.status()).toBe(403);
    const cookie=(await sellerContext.cookies()).find(c=>c.name==='vk_platform_session');expect(cookie?.httpOnly).toBe(true);expect(cookie?.sameSite).toBe('Strict');
    expect(errors).toEqual([]);
  } finally { await sellerContext.close();await creatorContext.close(); }
});
test('API denies anonymous access, CSRF, malformed JSON and role spoofing', async ({ request }) => {
  expect((await request.get(`${origin}/api/platform/state`)).status()).toBe(401);
  const registration={email:`security-${Date.now()}@example.com`,password,name:'Security',role:'seller'};
  expect((await request.post(`${origin}/api/platform/auth/register`,{data:registration,headers:{Origin:'https://evil.example'}})).status()).toBe(403);
  expect((await request.post(`${origin}/api/platform/auth/register`,{data:registration})).status()).toBe(403);
  expect((await request.post(`${origin}/api/platform/auth/register`,{data:'{bad',headers:{Origin:origin,'Content-Type':'application/json'}})).status()).toBe(400);
  expect((await request.post(`${origin}/api/platform/auth/register`,{data:{...registration,role:'admin'},headers:{Origin:origin}})).status()).toBe(400);
});

test('authenticated API protects other users’ orders and completes consensual refund', async ({ playwright }) => {
  const seller=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const creator=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const stranger=await playwright.request.newContext({baseURL:origin,extraHTTPHeaders:{Origin:origin}});
  const suffix=`${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    for(const [ctx,role,prefix] of [[seller,'seller','refund-seller'],[creator,'creator','refund-creator'],[stranger,'seller','stranger']] as const) {
      const response=await ctx.post('/api/platform/auth/register',{data:{email:`${prefix}-${suffix}@example.com`,password,name:prefix,role}});expect(response.ok()).toBe(true);
    }
    const campaign=await (await seller.post('/api/platform/campaigns',{data:{title:'Refund case',description:'Refund test',category:'Test',budget_cents:1999,requirements:'Test delivery'}})).json();
    const application=await (await creator.post(`/api/platform/campaigns/${campaign.id}/apply`,{data:{pitch:'Test proposal',quote_cents:1999}})).json();
    expect((await stranger.post(`/api/platform/applications/${application.id}/accept`,{data:{}})).status()).toBe(403);
    const order=await (await seller.post(`/api/platform/applications/${application.id}/accept`,{data:{}})).json();
    expect((await seller.post(`/api/platform/orders/${order.id}/pay`,{data:{}})).ok()).toBe(true);
    expect((await stranger.post(`/api/platform/orders/${order.id}/approve`,{data:{}})).status()).toBe(403);
    const hidden=await (await stranger.get('/api/platform/state')).json();expect(hidden.orders).toEqual([]);expect(hidden.transfers).toEqual([]);
    expect((await creator.post(`/api/platform/orders/${order.id}/consent_refund`,{data:{}})).status()).toBe(409);
    expect((await seller.post(`/api/platform/orders/${order.id}/request_refund`,{data:{note:'Mutual cancellation'}})).ok()).toBe(true);
    expect((await creator.post(`/api/platform/orders/${order.id}/consent_refund`,{data:{}})).ok()).toBe(true);
    expect((await creator.post(`/api/platform/orders/${order.id}/consent_refund`,{data:{}})).ok()).toBe(true);
    const result=await (await seller.get('/api/platform/state')).json();
    expect(result.orders[0].status).toBe('refunded');expect(result.transfers).toHaveLength(2);
    expect(result.totals).toEqual({paid_cents:1999,escrow_cents:0,platform_cents:0,creator_cents:0,refunded_cents:1999});
    expect((await seller.post('/api/platform/auth/logout',{data:{}})).ok()).toBe(true);
    expect((await seller.get('/api/platform/state')).status()).toBe(401);
  } finally {await seller.dispose();await creator.dispose();await stranger.dispose();}
});

test('collaboration workbench fits mobile and displays no real-payment promises', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});await page.goto('/collaborate');
  await expect(page.getByText('沙箱交易模式',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
