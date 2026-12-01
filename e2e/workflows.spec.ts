import { expect, test } from '@playwright/test';
test('demo login updates auth context without a page reload', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/login');
  await page.getByRole('button', { name: /使用 Demo/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText(/Welcome back/)).toBeVisible();
  expect(errors).toEqual([]);
});
test('campaign persists through navigation and reload', async ({ page }) => {
  await page.goto('/login'); await page.getByRole('button', { name: /使用 Demo/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/dashboard/campaign');
  await page.getByPlaceholder('例如：便携式颈椎按摩仪').fill('Browser regression product');
  await page.getByRole('button', { name: /美妆护肤/ }).click();
  await page.getByRole('button', { name: /下一步/ }).click();
  await page.locator('input[type=number]').first().fill('500');
  await page.getByRole('button', { name: /下一步/ }).click();
  await page.getByRole('button', { name: /下一步/ }).click();
  await page.getByRole('button', { name: '保存产品至本地' }).click();
  await expect(page).toHaveURL(/\/dashboard\/campaigns$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Browser regression product' })).toBeVisible();
});
test('verification handles API errors without rendering an invalid result', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/verify', route => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: '测试错误：请修正参数' }) }));
  await page.goto('/verify');
  await page.getByPlaceholder('例如：便携式搅拌杯').fill('Test');
  await page.getByPlaceholder('29.99').fill('20'); await page.getByPlaceholder('8.50').fill('5');
  await page.getByRole('button', { name: /立即验证/ }).click();
  await expect(page.locator('p[role=alert]')).toHaveText('测试错误：请修正参数');
  expect(errors).toEqual([]);
});
test('mobile dashboard has no horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login'); await page.getByRole('button', { name: /使用 Demo/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/dashboard/campaigns');
  await expect(page.getByRole('heading', { name: '我的合作产品' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('verification success renders the real API contract without a runtime error', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  // Amazon verification without an ASIN uses the local simulated provider, not paid upstream scraping.
  await page.goto('/verify');
  await page.getByPlaceholder('例如：便携式搅拌杯').fill('Test product');
  await page.getByPlaceholder('29.99').fill('20'); await page.getByPlaceholder('8.50').fill('5');
  await page.getByRole('button', { name: /立即验证/ }).click();
  await expect(page.getByText('综合评分', { exact: true })).toBeVisible();
  await expect(page.getByText('📊 数据来源: 市场估算')).toBeVisible();
  expect(errors).toEqual([]);
});
