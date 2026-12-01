import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
vi.mock('@/lib/scraper/real-scraper', () => ({ scrapeAmazonProduct: vi.fn(), scrapeTikTokShopProduct: vi.fn(), scrapeCompetitorProducts: vi.fn() }));
vi.mock('@/lib/scraper/api', () => ({ scrapeProductData: vi.fn(async () => ({ category: 'home', monthly_sales: 0, review_count: 0, avg_rating: 0, competitor_count: 0, weight_kg: 1, fragile: false, visual_appeal: false })) }));
import { POST as verify } from '@/app/api/verify/route';
import { POST as amazon } from '@/app/api/scraper/amazon/route';
import { POST as tiktok, PUT as competitors } from '@/app/api/scraper/tiktok/route';
import { scrapeAmazonProduct, scrapeTikTokShopProduct } from '@/lib/scraper/real-scraper';
import { verifyProduct } from '@/lib/validation/client';
const req = (body: unknown) => new NextRequest('http://localhost/api/verify', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
describe('route contracts (no paid scraper calls)', () => {
  it('returns 400 for malformed JSON instead of 500', async () => {
    expect((await verify(new NextRequest('http://localhost/api/verify', { method: 'POST', body: '{bad' }))).status).toBe(400);
  });
  it('rejects invalid verification and scraper inputs without invoking upstream', async () => {
    expect((await verify(req({ productName: 'x', sellingPrice: -1, costPrice: 2 }))).status).toBe(400);
    expect((await amazon(req({ asin: 'bad' }))).status).toBe(400);
    expect((await tiktok(req({ keyword: 'x', maxItems: 1000 }))).status).toBe(400);
    expect((await competitors(req(null))).status).toBe(400);
    expect(scrapeAmazonProduct).not.toHaveBeenCalled();
    expect(scrapeTikTokShopProduct).not.toHaveBeenCalled();
  });
  it('returns the contract the client actually renders, identifying simulated data', async () => {
    const response = await verify(req({ productName: 'Test', sellingPrice: '20', costPrice: 0 }));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(Number.isFinite(data.score)).toBe(true);
    expect(['GREENLIGHT', 'GO', 'FIX', 'KILL']).toContain(data.verdict);
    expect(data.market_data.data_source).toBe('mock');
    expect(data.market_data.monthly_sales).toBe(0);
  });
});
describe('verification UI client', () => {
  it('sends sellingPrice rather than the obsolete targetPrice field', async () => {
    const fetchMock = vi.fn(async (_url, options) => {
      const payload = JSON.parse(options.body);
      expect(payload.sellingPrice).toBe(20);
      expect(payload.targetPrice).toBeUndefined();
      return verify(req(payload));
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await verifyProduct({ productName: 'Test', sellingPrice: '20', costPrice: '0' });
    expect(result.metrics.break_even_cpa).toBe(12);
    vi.unstubAllGlobals();
  });
  it('never treats an API failure as a successful report', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Invalid input' }), { status: 400 })));
    await expect(verifyProduct({ productName: 'Test', sellingPrice: 20, costPrice: 1 })).rejects.toThrow('Invalid input');
    vi.unstubAllGlobals();
  });
});
