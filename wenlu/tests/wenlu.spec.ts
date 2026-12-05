import { test, expect } from '@playwright/test';

// A caller can point at a locally installed Chromium without downloading one.
test.use({ viewport: { width: 390, height: 844 }, ...(process.env.WENLU_CHROMIUM ? { launchOptions: { executablePath: process.env.WENLU_CHROMIUM, args: ['--no-sandbox'] } } : {}) });
test('guest can explore, filter, answer demo questions and complete the tag survey', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await expect(page.getByRole('button', { name: '为你推荐' })).toBeVisible();
  await expect(page.getByRole('button', { name: '我发布的' })).toBeVisible();
  await page.getByRole('button', { name: '我发布的' }).click();
  await expect(page.getByText('暂无符合条件的问题')).toBeVisible();
  await page.getByRole('button', { name: '为你推荐' }).click();
  await expect(page.getByText('以下为示例问题，不来自真实用户')).toBeVisible();
  await page.getByRole('button', { name: '筛选', exact: true }).click();
  await page.getByRole('button', { name: '团队管理', exact: true }).click();
  await expect(page.getByText('团队从 10 人到 30 人', { exact: false })).toBeVisible();
  await expect(page.getByText('如何找到真正需要我们产品的第一批客户？')).toHaveCount(0);
  await expect(page.locator('.wl-stream-card')).toHaveCount(1);
  await page.getByRole('button', { name: '回答', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '查看问题' })).toContainText('希望交流的人');
  await page.getByRole('dialog', { name: '查看问题' }).getByRole('button', { name: '关闭' }).click();
  await page.getByRole('button', { name: '查看问题' }).click();
  await page.getByPlaceholder('写下你愿意分享的经验或建议…').fill('演示回答');
  await page.getByRole('button', { name: '体验检查' }).click();
  await expect(page.getByText('请先完善资料，再回来回答问题。')).toBeVisible();
  const dialog = page.getByRole('dialog', { name: '完善资料' });
  await dialog.getByPlaceholder('姓名或称呼').fill('测试用户');
  await dialog.getByRole('button', { name: '北京', exact: true }).click();
  await dialog.getByRole('button', { name: '创始人', exact: true }).click();
  await dialog.getByRole('button', { name: '继续' }).click();
  await dialog.getByRole('button', { name: '初创期', exact: true }).click();
  await dialog.getByRole('button', { name: '制造业', exact: true }).click();
  await dialog.getByRole('button', { name: '继续' }).click();
  await dialog.getByRole('button', { name: '客户增长', exact: true }).click();
  await expect(dialog.getByRole('button', { name: '完成' })).toBeDisabled();
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: '完成' }).click();
  await expect(page.getByText('演示资料仅保留在当前页面。')).toBeVisible();
  await page.getByRole('button', { name: '查看问题' }).click();
  await page.getByPlaceholder('写下你愿意分享的经验或建议…').fill('演示回答');
  await page.getByRole('button', { name: '体验检查' }).click();
  await expect(page.getByText('此处没有实际调用 AI。', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '确认体验回答' }).click();
  await expect(page.getByText('演示回答不会发送，也不会获得积分。')).toBeVisible();
});

test('guest can preview a clearly marked invitation card without creating an invite', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await page.getByRole('button', { name: '打开菜单' }).click();
  await page.getByRole('dialog', { name: '主菜单' }).getByRole('button', { name: '邀请好友' }).click();
  await page.getByRole('button', { name: '生成邀请卡' }).click();
  const dialog = page.getByRole('dialog', { name: '邀请好友' });
  await expect(dialog.getByText('这是演示卡片，不能用于注册', { exact: false })).toBeVisible();
  await expect(dialog.getByRole('img',{name:'邀请二维码卡片，长按保存'})).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: '下载图片' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('wenlu-invitation.png');
});

test('top menu opens connections, profile, settings and question workspace without a bottom menu', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(0);
  const navigate = async (label: string) => {
    await page.getByRole('button', { name: '打开菜单' }).click();
    await page.getByRole('dialog', { name: '主菜单' }).getByRole('button', { name: label, exact: true }).click();
  };
  await navigate('联系人');
  await expect(page.getByRole('heading', { name: '我的连接' })).toBeVisible();
  await navigate('我的');
  await page.getByRole('button', { name: '编辑信息' }).click();
  await expect(page.getByRole('dialog', { name: '完善资料' })).toBeVisible();
  await page.getByRole('dialog', { name: '完善资料' }).getByRole('button', { name: '关闭' }).click();
  await navigate('设置');
  await expect(page.getByText('身份、经历与关注话题')).toBeVisible();
  await navigate('我的提问');
  await expect(page.getByRole('heading', { name: '我的提问' })).toBeVisible();
  await navigate('提出问题');
  await expect(page.getByText('AI 思考伙伴')).toBeVisible();
  await page.getByRole('button', { name: '返回主菜单' }).click();
  await expect(page.getByRole('button', { name: '打开菜单' })).toBeVisible();
});

test('privacy requests are only accessible from settings in a dialog', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await expect(page.getByText('举报、隐私或删除申请')).toHaveCount(0);
  await page.getByRole('button', { name: '打开菜单' }).click();
  await page.getByRole('dialog', { name: '主菜单' }).getByRole('button', { name: '我的', exact: true }).click();
  await expect(page.getByText('举报、隐私或删除申请')).toHaveCount(0);
  await page.getByRole('button', { name: '设置', exact: true }).last().click();
  await page.getByRole('button', { name: /隐私与帮助/ }).click();
  const dialog = page.getByRole('dialog', { name: '举报、隐私或删除申请' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('申请类型').selectOption('deletion');
  await dialog.getByLabel('详细说明').fill('请协助处理');
  await expect(dialog.getByRole('button', { name: '提交申请' })).toBeDisabled();
  await expect(dialog.getByText('演示模式不能提交申请，请登录后使用。')).toBeVisible();
  await dialog.getByRole('button', { name: '关闭' }).click();
  await expect(dialog).toHaveCount(0);
});

test('light web navigation opens the menu and account sheet', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await page.getByRole('button', { name: '打开菜单' }).click();
  const menu = page.getByRole('dialog', { name: '主菜单' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: '我的提问' }).click();
  await expect(page.getByRole('heading', { name: '我的提问' })).toBeVisible();
  await page.getByRole('button', { name: '账户菜单' }).click();
  const account = page.getByRole('dialog', { name: '账户菜单' });
  await expect(account).toBeVisible();
  await account.getByRole('button', { name: '设置' }).click();
  await expect(page.getByRole('button', { name: /隐私与帮助/ })).toBeVisible();
});


test('desktop uses a light mobile-first shell and no bottom navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/wenlu?demo=1');
  await expect(page.getByRole('button', { name: '打开菜单' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(0);
  await expect(page.locator('.wl-main')).toHaveCSS('background-color', 'rgb(244, 246, 249)');
  await page.getByRole('button', { name: '打开菜单' }).click();
  await page.getByRole('dialog', { name: '主菜单' }).getByRole('button', { name: '联系人', exact: true }).click();
  await expect(page.getByRole('heading', { name: '我的连接' })).toBeVisible();
});

test('an example question has an accessible asker avatar and demo profile', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await page.getByRole('button', { name: /查看提问者资料/ }).first().click();
  const card = page.getByRole('dialog', { name: '提问者资料' });
  await expect(card.getByText('示例提问者')).toBeVisible();
  await expect(card.getByText('这是演示资料，没有真实用户或私信。')).toBeVisible();
  await card.getByRole('button', { name: '关闭' }).click();
});


test('community home offers topic discovery and a question entry', async ({ page }) => {
  await page.goto('/wenlu?demo=1');
  await expect(page.getByRole('heading',{name:'问题有解，经验有人分享'})).toBeVisible();
  await page.getByLabel('探索话题').getByRole('button',{name:'团队管理'}).click();
  await expect(page.locator('.wl-stream-card')).toHaveCount(1);
  await expect(page.getByText('团队从 10 人到 30 人', {exact:false})).toBeVisible();
  await page.getByRole('button',{name:'发起一个问题'}).click();
  await expect(page.getByRole('heading',{name:'今天想解决什么？'})).toBeVisible();
});
