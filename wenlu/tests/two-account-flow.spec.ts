import { test, expect, type Page } from '@playwright/test';
import Database from 'better-sqlite3';
import { createHash, randomBytes } from 'node:crypto';

// Only run against an isolated DB, a mock model and test-only servers. Never run against production.
const dbPath = process.env.WENLU_E2E_DB;
test.skip(!dbPath, 'Requires an isolated WENLU_E2E_DB and an explicitly configured mock model.');
test.use({ viewport: { width: 390, height: 844 }, ...(process.env.WENLU_CHROMIUM ? { launchOptions: { executablePath: process.env.WENLU_CHROMIUM, args: ['--no-sandbox'] } } : {}) });

test('two accounts: AI topic, consent, recommendation, answer and two-way messages', async ({ browser, request, baseURL }) => {
  test.setTimeout(60000);
  if (!dbPath || !baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL) || !dbPath.startsWith('/tmp/')) throw new Error('Only isolated localhost test setup allowed');
  const db = new Database(dbPath);
  const codes = [randomBytes(24).toString('hex'), randomBytes(24).toString('hex')];
  for (const code of codes) db.prepare('INSERT INTO wl_invites VALUES(?,?,?,?)').run(createHash('sha256').update(code).digest('hex'), 1, Date.now()+3600000, Date.now());
  const post = async (path:string, body:unknown, token?:string) => {
    const response = await request.post(`${baseURL}/api/wenlu/${path}`, { headers: { origin:baseURL, 'x-wenlu-preview':'1', ...(token ? {'x-wenlu-session':token} : {}) }, data:body });
    expect(response.status(), `${path}: ${await response.text()}`).toBe(200); return response.json();
  };
  const stamp=randomBytes(5).toString('hex');
  const a=db.prepare('SELECT id FROM wl_users WHERE email=?').get('owner@e2e.test') ? await post('login',{email:'owner@e2e.test',password:'test-only-Password1'}) : await post('register',{email:'owner@e2e.test',password:'test-only-Password1',invite:codes[0]});
  const b=await post('register',{email:`peer-${stamp}@e2e.test`,password:'test-only-Password2',invite:codes[1]});
  for(const [account,name] of [[a,'提问者测试'],[b,`回应者${stamp}`]] as const) await post('onboarding',{name,city:'北京',identity:'创始人',stage:'初创期',industry:'企业服务',topics:['客户增长']},account.previewToken);
  const contexts=await Promise.all([browser.newContext({viewport:{width:390,height:844}}),browser.newContext({viewport:{width:390,height:844}})]);
  try {
    const [pa,pb]=await Promise.all(contexts.map(c=>c.newPage()));
    const nav=async (page:Page,label:string)=>{await page.getByRole('button',{name:'打开菜单'}).click();await page.getByRole('dialog',{name:'主菜单'}).getByRole('button',{name:label,exact:true}).click();};
    await post('intro/admin/model',{provider:'deepseek',model:'mock-model',apiKey:'mock-key'},a.previewToken);
    await pa.goto(`${baseURL}/wenlu`); await pb.goto(`${baseURL}/wenlu`);
    for (const [page,email,password] of [[pa,'owner@e2e.test','test-only-Password1'],[pb,`peer-${stamp}@e2e.test`,'test-only-Password2']] as const) {
      await page.getByPlaceholder('name@example.com').fill(email); await page.getByPlaceholder('至少 8 位').fill(password);
      await page.locator('form').getByRole('button',{name:'登录'}).click();
      await expect(page.getByRole('heading',{name:'发现值得聊的问题'})).toBeVisible();
    }
    await expect(pa.getByRole('heading',{name:'发现值得聊的问题'})).toBeVisible();
    await expect(pa.getByRole('button',{name:'完善我的资料'})).toHaveCount(0);await pa.getByRole('button',{name:'打开菜单'}).click();await expect(pa.getByRole('dialog',{name:'主菜单'}).getByRole('button',{name:'运营管理'})).toHaveCount(0);await pa.getByRole('dialog',{name:'主菜单'}).getByRole('button',{name:'关闭'}).click();
    const openContext=await browser.newContext({viewport:{width:390,height:844}});const openPage=await openContext.newPage();await openPage.goto(`${baseURL}/wenlu`);await openPage.getByRole('button',{name:'注册',exact:true}).click();await openPage.getByPlaceholder('name@example.com').fill(`open-${stamp}@e2e.test`);await openPage.getByPlaceholder('至少 8 位').fill('test-only-Password4');await openPage.getByRole('button',{name:'加入问路'}).click();await expect(openPage.getByRole('button',{name:'打开菜单'})).toBeVisible();await openContext.close();
    await pa.getByRole('button',{name:'打开菜单'}).click();await pa.getByRole('dialog',{name:'主菜单'}).getByRole('button',{name:'邀请好友'}).click();const inviteDialog=pa.getByRole('dialog',{name:'邀请好友'});await inviteDialog.getByRole('button',{name:'生成邀请卡'}).click();await expect(inviteDialog.getByRole('img',{name:'邀请二维码卡片，长按保存'})).toBeVisible();const invitationURL=await inviteDialog.locator('.wl-share-url').innerText();const inviteCode=new URL(invitationURL).searchParams.get('invite');expect(inviteCode).toBeTruthy();await expect(inviteDialog.locator('.wl-invite-code')).toHaveText(inviteCode!);
    if(process.env.WENLU_JSQR){await pa.addScriptTag({path:process.env.WENLU_JSQR});const decoded=await inviteDialog.locator('canvas').evaluate(c=>{const canvas=c as HTMLCanvasElement;const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height);return (window as unknown as {jsQR:(data:Uint8ClampedArray,w:number,h:number)=>{data:string}|null}).jsQR(pixels.data,canvas.width,canvas.height)?.data;});expect(decoded).toBe(invitationURL);}
    const inviteContext=await browser.newContext();const invitePage=await inviteContext.newPage();await invitePage.goto(invitationURL);await invitePage.getByPlaceholder('name@example.com').fill(`invite-${stamp}@e2e.test`);await invitePage.getByPlaceholder('至少 8 位').fill('test-only-Password5');await expect(invitePage.getByPlaceholder('请输入邀请码')).toHaveValue(inviteCode!);await invitePage.getByRole('button',{name:'加入问路'}).click();await expect(invitePage.getByRole('button',{name:'打开菜单'})).toBeVisible();const linked=db.prepare('SELECT inviter_id FROM wl_invite_attribution WHERE user_id=(SELECT id FROM wl_users WHERE email=?)').get(`invite-${stamp}@e2e.test`) as {inviter_id:string};expect(linked.inviter_id).toBe(a.user.id);await inviteContext.close();await inviteDialog.getByRole('button',{name:'关闭'}).click();
    await nav(pb,'设置');
    const privacy=pb.locator('.wl-settings-advanced');await expect(privacy).not.toHaveAttribute('open','');await expect(pb.getByRole('heading',{name:'提问者资料展示'})).not.toBeVisible();
    await privacy.locator('summary').click();await expect(privacy.getByRole('heading',{name:'提问者资料展示'})).toBeVisible();await expect(privacy.getByRole('heading',{name:'参与话题候选匹配'})).toBeVisible();
    await privacy.getByRole('button',{name:'同意向受推荐者展示资料'}).click();await expect(privacy.getByRole('button',{name:'已开启，点击关闭'})).toBeVisible();
    await privacy.getByRole('button',{name:'同意参与推荐'}).click();await expect(privacy.getByRole('button',{name:'已开启，点击退出'})).toBeVisible();
    await pb.reload();await nav(pb,'设置');await pb.locator('.wl-settings-advanced summary').click();await expect(pb.getByRole('button',{name:'已开启，点击关闭'})).toBeVisible();await expect(pb.getByRole('button',{name:'已开启，点击退出'})).toBeVisible();
    await pb.getByRole('button',{name:'已开启，点击关闭'}).click();await pb.getByRole('button',{name:'已开启，点击退出'}).click();await nav(pb,'问题首页');
    await nav(pa,'提出问题');
    await pa.getByRole('checkbox').check();
    await pa.getByPlaceholder('说说你遇到的问题…').fill('如何找到第一批企业客户？');
    await pa.getByRole('button',{name:'发送',exact:true}).click();
    await expect(pa.getByRole('heading',{name:'确认本轮交流整理'})).toBeVisible();
    await pa.getByRole('button',{name:'确认整理，继续交流'}).click();
    await pa.getByPlaceholder('说说你遇到的问题…').fill('我希望先找到制造业客户。');
    await pa.getByRole('button',{name:'发送',exact:true}).click();
    await expect(pa.getByRole('heading',{name:'确认本轮交流整理'})).toBeVisible();
    await pa.getByRole('textbox',{name:'背景与想法'}).fill('寻找制造业企业客户');
    await pa.getByRole('button',{name:'确认整理，继续交流'}).click();
    await pa.getByRole('button',{name:'话题卡'}).click();
    await expect(pa.getByRole('textbox',{name:'问题背景与摘要'})).toHaveValue('寻找制造业企业客户');
    await pa.getByRole('dialog',{name:'问题卡'}).getByRole('checkbox').check();
    await pa.getByRole('button',{name:'发布并分享问题'}).click();
    const initialShare=pa.getByRole('dialog',{name:'分享问题'});await expect(initialShare).toBeVisible();await expect(initialShare.getByRole('button',{name:'生成分享卡'})).toBeDisabled();await initialShare.getByRole('checkbox').first().check();await initialShare.getByRole('checkbox').nth(1).check();await initialShare.getByRole('button',{name:'生成分享卡'}).click();
    await expect(initialShare.getByRole('img',{name:'问题分享图片，长按保存'})).toBeVisible();await expect(initialShare.getByText('分享到微信朋友圈：',{exact:false})).toBeVisible();await initialShare.getByRole('button',{name:'关闭'}).click();
    const stateResponse=await request.get(`${baseURL}/api/wenlu/state`,{headers:{'x-wenlu-session':a.previewToken}}); const state=await stateResponse.json(); const q=state.questions.find((x:{title:string})=>x.title==='第一批企业客户'); expect(q).toBeTruthy();
    await post('admin/recommend',{questionId:q.id,recipientId:b.user.id,reason:'测试：有客户增长经验'},a.previewToken);
    await pb.reload();
    await expect(pb.getByText('第一批企业客户',{exact:true})).toBeVisible();
    await pb.getByRole('button',{name:'分享问题: 第一批企业客户'}).click();const forwardDialog=pb.getByRole('dialog',{name:'分享问题'});await expect(forwardDialog).toBeVisible();await forwardDialog.getByRole('checkbox').check();await forwardDialog.getByRole('button',{name:'生成分享卡'}).click();await expect(forwardDialog.getByRole('img',{name:'问题分享图片，长按保存'})).toBeVisible();const forwardURL=await forwardDialog.locator('.wl-share-url').innerText();const forwardGuest=await browser.newContext();const forwardedPage=await forwardGuest.newPage();await forwardedPage.goto(forwardURL);await expect(forwardedPage.getByRole('heading',{name:'第一批企业客户'})).toBeVisible();await forwardGuest.close();await forwardDialog.getByRole('button',{name:'关闭'}).click();
    await pb.getByRole('button',{name:/查看问题/}).click();
    const answer='我建议先访谈目标企业，了解真实采购流程。';
    await pb.getByPlaceholder('写下你愿意分享的经验或建议…').fill(answer);
    await pb.getByLabel('同意将问题摘要和我的回答发送给模型服务进行切题检查。').check();
    await pb.getByRole('button',{name:'AI 切题检查'}).click();
    await pb.getByRole('button',{name:'确认并发送'}).click();
    const q2=await post('questions',{title:'第二个待解话题',summary:'测试新的企业问题',goal:'有经验的人'},a.previewToken);await post('publish',{id:q2.id,consent:true},a.previewToken);
    await nav(pb,'我的提问'); await expect(pb.getByText(answer)).toBeVisible();
    await nav(pb,'问题首页');
    await pb.getByRole('button',{name:/查看提问者资料/}).click();
    const author=pb.getByRole('dialog',{name:'提问者资料'});
    await expect(author.getByText('匿名提问者')).toBeVisible();
    await author.getByPlaceholder('简单介绍你希望如何交流，请勿填写敏感信息。').fill('愿意交流获客经验');
    await author.getByRole('checkbox').check(); await author.getByRole('button',{name:'发送请求'}).click();
    await expect(author.getByText('请求已发送，等待对方决定。')).toBeVisible(); await author.getByRole('button',{name:'关闭'}).click();
    await pa.getByRole('button',{name:'返回主菜单'}).click(); await nav(pa,'联系人'); await pa.locator('.wl-intro-item').filter({hasText:`回应者${stamp}`}).getByRole('button',{name:'同意站内私信'}).click();
    await nav(pb,'联系人');
    await pa.locator('.wl-intro-item').filter({hasText:`回应者${stamp}`}).getByRole('button',{name:'打开私信'}).click(); await pb.getByRole('button',{name:'打开私信'}).click();
    const ca=pa.getByRole('dialog',{name:'交流消息'});const cb=pb.getByRole('dialog',{name:'交流消息'});
    await expect(ca.getByText('已连接')).toBeVisible();await expect(cb.getByText('已连接')).toBeVisible();
    await ca.getByLabel('消息内容').fill('你好，感谢交流');await ca.getByRole('button',{name:'发送'}).click();await expect(cb.getByText('你好，感谢交流')).toBeVisible();
    await cb.getByLabel('消息内容').fill('你好，很高兴交流');await cb.getByRole('button',{name:'发送'}).click();await expect(ca.getByText('你好，很高兴交流')).toBeVisible();
    // Block new websocket connections while keeping normal page/API requests online.
    // A pending message must survive a reload and be sent once connectivity returns.
    let blockSockets=true;await pa.routeWebSocket('**/api/wenlu/chat/*/socket', ws => {if(blockSockets)ws.close();else ws.connectToServer();});
    await ca.getByRole('button',{name:'关闭'}).click();await pa.getByRole('button',{name:'打开私信'}).click();
    await expect(ca.getByText('连接中断，正在重试…')).toBeVisible();
    await ca.getByLabel('消息内容').fill('离线待发测试');await ca.getByRole('button',{name:'发送'}).click();
    await expect(ca.getByText('发送中，等待服务端确认…')).toBeVisible();
    await pa.reload(); await nav(pa,'联系人'); await pa.getByRole('button',{name:'打开私信'}).click();
    await expect(ca.getByText('离线待发测试')).toBeVisible();await expect(ca.getByText('发送中，等待服务端确认…')).toBeVisible();
    blockSockets=false;await pa.reload();await nav(pa,'联系人');await pa.getByRole('button',{name:'打开私信'}).click();
    await expect(cb.getByText('离线待发测试')).toBeVisible({timeout:15000});
    await expect(ca.getByText('发送中，等待服务端确认…')).toHaveCount(0,{timeout:15000});
    await ca.getByRole('button',{name:'查看资料授权'}).click(); const profileA=pa.getByRole('dialog',{name:'连接资料'});
    await expect(profileA.getByText('对方尚未授权分享完整资料。')).toBeVisible();
    pa.once('dialog',dialog=>dialog.accept());await profileA.getByRole('button',{name:'向对方分享我的完整资料'}).click();
    await expect(profileA.getByRole('button',{name:'停止向对方分享完整资料'})).toBeVisible();
    await cb.getByRole('button',{name:'查看资料授权'}).click(); const profileB=pb.getByRole('dialog',{name:'连接资料'});
    await expect(profileB.getByText('owner@e2e.test')).toBeVisible();
    await profileA.getByRole('button',{name:'停止向对方分享完整资料'}).click();
    await profileB.getByRole('button',{name:'刷新资料授权'}).click();await expect(profileB.getByText('对方尚未授权分享完整资料。')).toBeVisible();
    await profileA.getByRole('button',{name:'关闭'}).click();await profileB.getByRole('button',{name:'关闭'}).click();

    await pb.reload(); await nav(pb,'联系人');await pb.getByRole('button',{name:'打开私信'}).click();await expect(pb.getByText('你好，感谢交流')).toBeVisible();
    const encrypted=db.prepare("SELECT body,body_encrypted FROM wl_direct_messages WHERE client_id!='initial-request' AND match_id IN (SELECT id FROM wl_intro_requests WHERE requester_id=?)").all(b.user.id) as {body:string;body_encrypted:number}[];
    expect(encrypted.length).toBe(3);expect(encrypted.every(x=>x.body_encrypted===1&&!x.body.includes('你好'))).toBe(true);
    await ca.getByRole('button',{name:'关闭'}).click(); await pb.getByRole('dialog',{name:'交流消息'}).getByRole('button',{name:'关闭'}).click();
    await pa.reload();await nav(pa,'联系人');
    const socialA=pa.locator('section').filter({has:pa.getByRole('heading',{name:'关注与私密群聊'})});
    const peerContact=socialA.locator('.wl-intro-item').filter({hasText:`回应者${stamp}`});
    await peerContact.getByRole('button',{name:'关注',exact:true}).click();await expect(peerContact.getByRole('button',{name:'取消关注'})).toBeVisible();
    await peerContact.getByLabel('邀请入群').check();await socialA.getByLabel('群名称').fill('测试私密群');await socialA.getByRole('button',{name:'创建私密群聊'}).click();
    await pb.reload();await nav(pb,'联系人');
    const socialB=pb.locator('section').filter({has:pb.getByRole('heading',{name:'关注与私密群聊'})});
    const groupB=socialB.locator('.wl-intro-item').filter({hasText:'测试私密群'});await expect(groupB.getByRole('button',{name:'同意加入'})).toBeVisible();await groupB.getByRole('button',{name:'同意加入'}).click();
    await socialA.locator('.wl-intro-item').filter({hasText:'测试私密群'}).getByRole('button',{name:'打开群聊'}).click();await groupB.getByRole('button',{name:'打开群聊'}).click();
    const ga=pa.getByRole('dialog',{name:'私密群聊'});const gb=pb.getByRole('dialog',{name:'私密群聊'});
    await ga.getByLabel('群消息内容').fill('群内交流测试');await ga.getByRole('button',{name:'发送'}).click();await expect(gb.getByText('群内交流测试')).toBeVisible({timeout:10000});
    await ga.getByRole('button',{name:'关闭'}).click();await gb.getByRole('button',{name:'关闭'}).click();await nav(pa,'问题首页');
    await pa.getByRole('button',{name:'我发布的',exact:true}).click();const ownHome=pa.locator('.wl-own-home');await expect(ownHome).toBeVisible();await expect(ownHome.getByText('第一批企业客户')).toHaveCount(0);
    const ownCard=ownHome.locator('.wl-stream-card').filter({hasText:'第二个待解话题'});await expect(ownCard.getByText('第二个待解话题')).toBeVisible();await ownCard.getByRole('button',{name:/查看我的问题/}).click();await expect(pa.getByRole('dialog',{name:'我的问题详情'})).toContainText('第二个待解话题');await pa.getByRole('dialog',{name:'我的问题详情'}).getByRole('button',{name:'关闭'}).click();await ownCard.getByRole('button',{name:'分享',exact:true}).click();await expect(pa.getByRole('dialog',{name:'分享问题'})).toBeVisible();await pa.getByRole('dialog',{name:'分享问题'}).getByRole('button',{name:'关闭'}).click();
    const more=ownHome.getByRole('button',{name:/更多操作: 第二个待解话题/}).first();await more.click();await expect(pa.getByRole('dialog',{name:'查看问题'})).toHaveCount(0);
    await expect(ownHome.getByRole('menuitem',{name:'分享问题'})).toBeVisible();await expect(ownHome.getByRole('menuitem',{name:'邀请别人回答'})).toBeVisible();
    await pa.keyboard.press('Escape');await expect(ownHome.getByRole('menu')).toHaveCount(0);await more.click();await ownHome.getByRole('menuitem',{name:'分享问题'}).click();
    const sharing=pa.getByRole('dialog',{name:'分享问题'});await expect(sharing.getByRole('heading',{name:'把问题分享给朋友'})).toBeVisible();await expect(sharing.getByRole('button',{name:'生成分享卡'})).toBeDisabled();await sharing.getByRole('button',{name:'关闭'}).click();
    await nav(pa,'我的提问');const archive=pa.locator('.wl-archive');await archive.locator('summary').click();const archived=archive.locator('.wl-archive-item').filter({hasText:'第一批企业客户'}).first();await expect(archived.getByText(answer)).toBeVisible();await expect(archived.getByText('已回答',{exact:true})).toBeVisible();await archived.getByRole('button',{name:'分享问题'}).click();await expect(pa.getByRole('dialog',{name:'分享问题'})).toBeVisible();await pa.getByRole('dialog',{name:'分享问题'}).getByRole('button',{name:'关闭'}).click();
    pa.once('dialog',dialog=>dialog.accept());await archived.getByRole('button',{name:'标记已解决'}).click();await expect(archived.getByText('已解决',{exact:true})).toBeVisible();
    const ownList=pa.locator('.wl-list').filter({has:pa.getByRole('heading',{name:'我的问题'})});
    await ownList.getByRole('button',{name:'分享问题: 第二个待解话题'}).click();await expect(sharing).toBeVisible();await expect(sharing.getByText('公开页面不显示你的姓名或联系方式',{exact:false})).toBeVisible();await sharing.getByRole('button',{name:'关闭'}).click();
    await ownList.getByRole('button',{name:/更多操作: 第二个待解话题/}).first().click();await ownList.getByRole('menuitem',{name:'邀请别人回答'}).click();
    await expect(sharing.getByRole('heading',{name:'邀请朋友回答'})).toBeVisible();await expect(sharing.getByText('不会自动向他人发送通知。',{exact:false})).toBeVisible();
    await sharing.getByRole('checkbox').first().check();await sharing.getByRole('button',{name:'生成分享卡'}).click();
    await expect(sharing.getByRole('img',{name:'问题分享图片，长按保存'})).toBeVisible();await expect(sharing.getByText('分享到微信朋友圈：',{exact:false})).toBeVisible();const sharedURL=await sharing.locator('.wl-share-url').innerText();expect(sharedURL).toContain('question=');expect(sharedURL).toContain('invite=');
    const downloading=pa.waitForEvent('download');await sharing.getByRole('button',{name:'下载图片'}).click();expect((await downloading).suggestedFilename()).toBe('wenlu-question.png');
    if(process.env.WENLU_JSQR){await pa.addScriptTag({path:process.env.WENLU_JSQR});const decoded=await sharing.locator('canvas').evaluate(c=>{const canvas=c as HTMLCanvasElement;const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height);const decode=(window as unknown as {jsQR:(data:Uint8ClampedArray,w:number,h:number)=>{data:string}|null}).jsQR;return decode(pixels.data,canvas.width,canvas.height)?.data;});expect(decoded).toBe(sharedURL);}

    const guest=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
    try { const pg=await guest.newPage();await pg.goto(sharedURL);await expect(pg.getByRole('heading',{name:'第二个待解话题'})).toBeVisible();
      await pg.getByRole('button',{name:'登录或注册后参与'}).click();
      await pg.getByPlaceholder('name@example.com').fill(`guest-${stamp}@e2e.test`);await pg.getByPlaceholder('至少 8 位').fill('test-only-Password3');
      await expect(pg.getByPlaceholder('请输入邀请码')).not.toHaveValue('');await pg.getByRole('button',{name:'加入问路'}).click();
      const survey=pg.getByRole('dialog',{name:'完善资料'});await survey.getByPlaceholder('姓名或称呼').fill('分享来访者');await survey.getByRole('button',{name:'北京',exact:true}).click();await survey.getByRole('button',{name:'创始人',exact:true}).click();await survey.getByRole('button',{name:'继续'}).click();
      await survey.getByRole('button',{name:'初创期',exact:true}).click();await survey.getByRole('button',{name:'企业服务',exact:true}).click();await survey.getByRole('button',{name:'继续'}).click();await survey.getByRole('button',{name:'客户增长',exact:true}).click();await survey.getByRole('checkbox').check();await survey.getByRole('button',{name:'完成'}).click();
      await expect(pg.getByRole('button',{name:'加入我的问题列表并回答'})).toBeVisible();await pg.getByRole('button',{name:'加入我的问题列表并回答'}).click();
      await expect(pg.getByRole('button',{name:/查看问题.*第二个待解话题/})).toBeVisible();
      await pg.getByRole('button',{name:/查看问题.*第二个待解话题/}).click();
      await pg.getByPlaceholder('写下你愿意分享的经验或建议…').fill('我愿意交流制造业客户的经验。');
      await pg.getByLabel('同意将问题摘要和我的回答发送给模型服务进行切题检查。').check();
      await pg.getByRole('button',{name:'AI 切题检查'}).click();await pg.getByRole('button',{name:'确认并发送'}).click();
      const guestAttribution=db.prepare('SELECT inviter_id FROM wl_invite_attribution WHERE user_id=(SELECT id FROM wl_users WHERE email=?)').get(`guest-${stamp}@e2e.test`) as {inviter_id:string};expect(guestAttribution.inviter_id).toBe(a.user.id);
      await nav(pg,'我的提问');await expect(pg.getByText('我愿意交流制造业客户的经验。')).toBeVisible();
    } finally {await guest.close();}
    await sharing.getByRole('button',{name:'关闭'}).click();
    for(let i=0;i<5;i++) await post('intro/question-share',{id:q2.id,consent:true},a.previewToken);
    await ownList.getByRole('button',{name:'分享问题: 第二个待解话题'}).click();await sharing.getByRole('checkbox').first().check();await sharing.getByRole('button',{name:'生成分享卡'}).click();
    await expect(sharing.getByRole('img',{name:'问题分享图片，长按保存'})).toBeVisible();const noInviteURL=await sharing.locator('.wl-share-url').innerText();expect(noInviteURL).toContain('invite=');
    const quotaGuest=await browser.newContext();const quotaPage=await quotaGuest.newPage();await quotaPage.goto(noInviteURL);await expect(quotaPage.getByRole('heading',{name:'第二个待解话题'})).toBeVisible();await quotaGuest.close();await sharing.getByRole('button',{name:'关闭'}).click();
    const adminPage=await contexts[0].newPage();await adminPage.goto(`${baseURL}/admin`);
    await expect(adminPage.getByRole('heading',{name:'问路 · Python 管理端'})).toBeVisible();await expect(adminPage.getByRole('heading',{name:'支付与财务'})).toBeVisible();await expect(adminPage.getByText('这些业务尚未接入',{exact:false})).toBeVisible();await expect(adminPage.getByRole('heading',{name:'运营推荐与反馈'})).toBeVisible();await expect(adminPage.getByRole('heading',{name:'大模型配置'})).toBeVisible();await expect(adminPage.getByRole('heading',{name:'用户管理'})).toBeVisible();await expect(adminPage.getByRole('heading',{name:'问题管理'})).toBeVisible();await expect(adminPage.locator('#growth')).toContainText('注册账号');
    const userRow=adminPage.locator('#userList .row').filter({hasText:'owner@e2e.test'});await userRow.getByRole('button',{name:'查看该用户的问题'}).click();await expect(adminPage.locator('#userQuestionsTitle')).toContainText('owner@e2e.test');await expect(adminPage.locator('#userQuestionsList')).toContainText('第二个待解话题');await adminPage.locator('#userQuestionsClose').click();
    await adminPage.locator('#provider').selectOption('deepseek');await adminPage.locator('#modelName').fill('test-model');await adminPage.locator('#modelKey').fill('mock-admin-secret');await adminPage.getByRole('button',{name:'保存配置'}).click();
    await expect(adminPage.locator('#modelNotice')).toContainText('保存成功');await expect(adminPage.locator('#modelKey')).toHaveValue('');
    const saved=db.prepare('SELECT secret FROM wl_ai_config WHERE id=1').get() as {secret:string};expect(saved.secret).not.toContain('mock-admin-secret');
    await adminPage.reload();await expect(adminPage.locator('#modelState')).toContainText('deepseek / test-model');await expect(adminPage.locator('#modelKey')).toHaveValue('');await adminPage.locator('#modelName').fill('changed-model');await adminPage.getByRole('button',{name:'保存配置'}).click();await expect(adminPage.locator('#modelNotice')).toContainText('保存成功');await adminPage.reload();await expect(adminPage.locator('#modelState')).toContainText('deepseek / changed-model');
    await adminPage.close();

  } finally { await Promise.all(contexts.map(c=>c.close()));db.close(); }
});
