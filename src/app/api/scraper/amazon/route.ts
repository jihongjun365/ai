import { amazonRequest } from '@/lib/validation/requests';
import { NextRequest, NextResponse } from 'next/server';
import { scrapeAmazonProduct, checkScraperHealth } from '@/lib/scraper/real-scraper';

/**
 * Amazon 产品数据抓取 API
 * 
 * 使用方法：
 * POST /api/scraper/amazon
 * Body: { asin: "B08N5WRWNW", marketplace: "US" }
 * 
 * 返回：真实的 Amazon 产品数据
 */
export async function POST(request: NextRequest) {
  try {
    const parsed = amazonRequest.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
    const { asin, marketplace } = parsed.data;

    // 抓取数据
    const data = await scrapeAmazonProduct(asin, marketplace);

    if (!data) {
      return NextResponse.json(
        { error: 'Failed to scrape product data' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Amazon scraper error:', error);
    return NextResponse.json(
      { error: 'Failed to scrape Amazon product' },
      { status: 500 }
    );
  }
}

/**
 * 检查抓取器健康状态
 * GET /api/scraper/amazon?health=1
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  if (searchParams.get('health')) {
    const health = await checkScraperHealth();
    return NextResponse.json(health);
  }

  return NextResponse.json(
    { error: 'Use POST method with ASIN' },
    { status: 405 }
  );
}
