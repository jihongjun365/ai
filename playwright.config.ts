import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './wenlu/tests', testMatch: '**/*.spec.ts', fullyParallel: true, retries: 0,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3001', headless: true, trace: 'retain-on-failure' },
});
