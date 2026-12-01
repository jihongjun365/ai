import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readStored, writeStored } from '@/lib/storage';
import { signUp, signIn, updateCurrentUser, getCurrentUserAsync } from '@/lib/auth/service';
import { addCredits, deductCredits, getBalance, purchaseCredits } from '@/lib/credits';
import { getUsers } from '@/lib/db/mock';
import { matchInfluencers } from '@/lib/influencer/matching-engine';
import { MOCK_INFLUENCERS } from '@/lib/influencer/types';
import { calculateProjectFinancials, getProductListings, saveProductListing } from '@/lib/influencer/system';
import { createCampaignListing, type CampaignInput } from '@/lib/influencer/campaign';
import { verifyRequest, tiktokRequest } from '@/lib/validation/requests';
beforeEach(() => {
  const map = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => map.set(k, v), removeItem: (k: string) => map.delete(k) } });
  vi.stubGlobal('localStorage', window.localStorage);
});
describe('storage resilience', () => {
  it.each(['{broken', '{}', 'null', '42'])('rejects invalid array data: %s', raw => {
    localStorage.setItem('vk_users', raw); expect(getUsers()).toEqual([]);
  });
  it('survives unavailable storage reads and surfaces failed writes', () => {
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(readStored('x', [])).toEqual([]);
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(() => writeStored('x', [])).toThrow('quota');
  });
});
describe('local demo auth and credits', () => {
  it('normalizes email, hashes password and grants the initial balance before returning', async () => {
    const r = await signUp({ email: ' A@Example.com ', password: 'secret123' });
    expect(r.success).toBe(true); expect(r.user?.email).toBe('a@example.com');
    expect(getBalance(r.user!.id)).toBe(10);
    expect(localStorage.getItem('vk_passwords')).not.toContain('secret123');
    expect((await signIn({ email: 'A@example.com', password: 'secret123' })).success).toBe(true);
    expect((await signIn({ email: 'a@example.com', password: 'incorrect' })).success).toBe(false);
    expect((await signUp({ email: 'a@example.com', password: 'other123' })).success).toBe(false);
  });
  it('prevents profile identity/plan escalation and reads current balance data', async () => {
    const { user } = await signUp({ email: 'a@b.com', password: 'secret123' });
    await updateCurrentUser({ id: 'other', plan: 'team', name: 'New' });
    expect((await getCurrentUserAsync())?.id).toBe(user!.id);
    expect((await getCurrentUserAsync())?.plan).toBe('free');
  });
  it('does not create fake purchases', async () => {
    const { user } = await signUp({ email: 'a@b.com', password: 'secret123' });
    expect((await purchaseCredits(user!.id, 'pro')).success).toBe(false);
    expect(getBalance(user!.id)).toBe(10);
  });
  it('rejects negative, non-finite, fractional and overdraft deductions', async () => {
    const { user } = await signUp({ email: 'a@b.com', password: 'secret123' });
    for (const amount of [-5, 0, NaN, Infinity, 0.5, 11]) expect(deductCredits(user!.id, amount, 'verification', 'test').success).toBe(false);
    expect(getBalance(user!.id)).toBe(10);
    expect(addCredits('missing', 10, 'bonus', 'test').success).toBe(false);
    expect(deductCredits(user!.id, 3, 'verification', 'test').success).toBe(true);
    expect(getBalance(user!.id)).toBe(7);
  });
});
const product = { name: 'Serum', category: 'beauty', priceRange: '$20–$40', targetAudience: '', description: '', images: [] };
const criteria = { category: 'beauty', budget: 10000, targetFollowersMin: 1000, targetFollowersMax: 50000 };
describe('matching regressions', () => {
  it('uses raw scores for reasons and risk, and parses price ranges correctly', () => {
    const [r] = matchInfluencers(product, criteria, [MOCK_INFLUENCERS[0]]);
    expect(r.reasons.some(s => s.includes('内容匹配'))).toBe(true);
    expect(r.reasons.some(s => s.includes('互动率'))).toBe(true);
    expect(r.riskLevel).toBe('low');
    expect(r.estimatedROI).toBe(MOCK_INFLUENCERS[0].avgViews * 0.03 * 20 / MOCK_INFLUENCERS[0].avgPrice);
  });
  it('handles empty videos without NaN and can consume non-mock candidates', () => {
    const [r] = matchInfluencers(product, criteria, [{ ...MOCK_INFLUENCERS[0], recentVideos: [] }]);
    expect(Number.isFinite(r.matchScore)).toBe(true);
    expect(matchInfluencers(product, criteria, [])).toEqual([]);
    expect(matchInfluencers(product, { ...criteria, budget: 0 })).toEqual([]);
  });
});
const campaign: CampaignInput = { productName: 'Test', productUrl: '', category: 'beauty', description: '', budget: '100', targetPlatform: 'tiktok', targetFollowers: 'micro', targetNiches: [], deadline: '', requirements: 'Review', commissionRate: 10 };
describe('campaign persistence and financials', () => {
  it('persists complete campaigns and rejects invalid inputs', () => {
    const listing = createCampaignListing(campaign, 'seller'); saveProductListing(listing);
    expect(getProductListings()[0].id).toBe(listing.id);
    expect(() => createCampaignListing(campaign, '')).toThrow();
    expect(() => createCampaignListing({ ...campaign, budget: '-1' }, 's')).toThrow();
    expect(() => createCampaignListing({ ...campaign, productUrl: 'javascript:alert(1)' }, 's')).toThrow();
  });
  it('calculates 18% fee with cent precision and rejects invalid money', () => {
    expect(calculateProjectFinancials(100, 10, 2, 20)).toEqual({ platformFee: 18, influencerEarnings: 86, estimatedCommission: 4, totalCost: 104 });
    expect(calculateProjectFinancials(19.99, 0, 0, 0).platformFee).toBe(3.60);
    expect(() => calculateProjectFinancials(-1, 0, 0, 0)).toThrow();
  });
});
describe('API input schemas', () => {
  it('accepts zero cost but rejects negative prices, infinity, bad platform and null', () => {
    const input = { productName: 'Test', sellingPrice: '20', costPrice: 0 };
    expect(verifyRequest.safeParse(input).success).toBe(true);
    for (const x of [null, { ...input, sellingPrice: -1 }, { ...input, costPrice: '' }, { ...input, sellingPrice: Infinity }, { ...input, platform: 'invalid' }]) expect(verifyRequest.safeParse(x).success).toBe(false);
  });
  it('caps potentially billable scraper requests', () => {
    expect(tiktokRequest.safeParse({ keyword: 'x', maxItems: 100000 }).success).toBe(false);
  });
});
