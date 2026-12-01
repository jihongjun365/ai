import { tiktokRequest, competitorsRequest } from '@/lib/validation/requests';
import { NextRequest, NextResponse } from 'next/server';
import { scrapeTikTokShopProduct, scrapeCompetitorProducts } from '@/lib/scraper/real-scraper';

/**
 * TikTok Shop 产品数据抓取 API
 * 
 * 使用方法：
 * POST /api/scraper/tiktok
 * Body: { keyword: "portable blender", maxItems: 20 }
 * 
 * 返回：TikTok Shop 热销产品列表
 */
export async function POST(request: NextRequest) {
  try {
    const parsed = tiktokRequest.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    const { keyword, maxItems } = parsed.data;

    // 抓取数据
    const products = await scrapeTikTokShopProduct(keyword, maxItems);

    if (!products || products.length === 0) {
      return NextResponse.json(
        { error: 'No products found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error('TikTok scraper error:', error);
    return NextResponse.json(
      { error: 'Failed to scrape TikTok products' },
      { status: 500 }
    );
  }
}

/**
 * 抓取竞品列表
 * POST /api/scraper/tiktok
 * Body: { keyword: "blender", type: "competitors", limit: 10 }
 */
export async function PUT(request: NextRequest) {
  try {
    const parsed = competitorsRequest.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    const { keyword, limit } = parsed.data;

    // 抓取竞品数据
    const competitors = await scrapeCompetitorProducts(keyword, 'tiktok', limit);

    return NextResponse.json({
      success: true,
      count: competitors.length,
      competitors,
    });
  } catch (error) {
    console.error('TikTok competitor scraper error:', error);
    return NextResponse.json(
      { error: 'Failed to scrape competitor data' },
      { status: 500 }
    );
  }
}
