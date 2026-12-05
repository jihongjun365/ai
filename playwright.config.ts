import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: ['e2e/**/*.spec.ts', 'wenlu/tests/**/*.spec.ts'], fullyParallel: true, retries: 0,
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3001', headless: true, trace: 'retain-on-failure' },
});
