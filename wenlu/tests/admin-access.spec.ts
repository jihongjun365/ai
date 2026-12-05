import { test, expect } from '@playwright/test';

test.use({ ...(process.env.WENLU_CHROMIUM ? { launchOptions: { executablePath: process.env.WENLU_CHROMIUM, args: ['--no-sandbox'] } } : {}) });
test('admin launch page opens the protected backend in a separate window', async ({ page, context }) => {
  await page.goto('/admin-access');
  const link = page.getByRole('link', { name: '打开运营后台' });
  await expect(link).toHaveAttribute('href', '/admin');
  await expect(link).toHaveAttribute('target', '_blank');
  const [admin] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await admin.waitForLoadState();
  await expect(admin.getByRole('heading', { name: '问路 · Python 管理端' })).toBeVisible();
  const response = await context.request.get('/admin');
  expect(response.headers()['x-frame-options']).toBe('DENY');
  expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  await admin.close();
});
