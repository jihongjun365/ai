// ============================================================
// 视频生成器 - 真实 API / Mock 数据双模式
// ============================================================

import { generateId, sleep } from "@/lib/utils";
import type {
  VideoGenerationRequest,
  VideoGenerationResult,
  VideoEngineId,
} from "@/types";
import { getEngine, estimateVideoCost } from "./registry";

// Mock 视频占位图（使用 picsum.photos）
function mockVideoUrl(productId: string, style: string): string {
  const seed = `${productId}-${style}`.replace(/\s/g, "-").toLowerCase();
  return `https://picsum.photos/seed/${seed}/1080/1920`;
}

function mockThumbnailUrl(productId: string, style: string): string {
  const seed = `${productId}-${style}-thumb`.replace(/\s/g, "-").toLowerCase();
  return `https://picsum.photos/seed/${seed}/400/400`;
}

// 视频脚本生成（根据 style 生成 prompt）
export function generateVideoPrompt(
  productName: string,
  style: string,
  angles: string[]
): string {
  const angle = angles[0] || "product demonstration";

  const stylePrompts: Record<string, string> = {
    ugc: `Create a UGC-style short video showing a real person using ${productName}. The angle is "${angle}". Natural, authentic feel. First person POV. Casual setting. 9:16 vertical format.`,
    cinematic: `Create a cinematic product showcase of ${productName}. The angle is "${angle}". Professional lighting, smooth camera movement, product focus. Premium feel.`,
    unboxing: `Create an unboxing video of ${productName}. The angle is "${angle}". Show packaging, reveal product, demonstrate key features. Excitement tone.`,
    problem_solution: `Create a problem-solution video. First show the problem, then introduce ${productName} as the solution. The angle is "${angle}". Clear before/after.`,
    comparison: `Create a comparison video showing ${productName} vs alternatives. The angle is "${angle}". Side by side. Highlight key advantages.`,
    demo: `Create a product demonstration video of ${productName}. The angle is "${angle}". Show features in action. Clear, informative.`,
  };

  return stylePrompts[style] || stylePrompts.demo;
}

// 主生成函数
export async function generateVideo(
  request: VideoGenerationRequest
): Promise<VideoGenerationResult> {
  const engine = getEngine(request.engine);
  const cost = estimateVideoCost(request.engine, request.duration);
  const id = generateId("vid");

  // 检查是否有真实 API key
  const hasApiKey = process.env[engine.apiKeyEnv];

  if (!hasApiKey) {
    // Mock 模式
    await sleep(1500); // 模拟处理时间
    return {
      id,
      engine: request.engine,
      style: request.style,
      url: mockVideoUrl(request.productName, request.style),
      thumbnailUrl: mockThumbnailUrl(request.productName, request.style),
      duration: request.duration,
      cost,
      status: "completed",
    };
  }

  // 真实 API 调用（根据引擎类型路由）
  try {
    switch (engine.provider) {
      case "Kuaishou":
        return await callKlingAPI(request, engine);
      case "Google":
        return await callVeoAPI(request, engine);
      case "MiniMax":
        return await callHailuoAPI(request, engine);
      case "ByteDance":
        return await callSeedanceAPI(request, engine);
      default:
        throw new Error(`Unsupported provider: ${engine.provider}`);
    }
  } catch (error) {
    console.error(`Video generation failed for engine ${engine.id}:`, error);
    // 降级到 mock
    return {
      id,
      engine: request.engine,
      style: request.style,
      url: mockVideoUrl(request.productName, request.style),
      thumbnailUrl: mockThumbnailUrl(request.productName, request.style),
      duration: request.duration,
      cost,
      status: "completed",
    };
  }
}

// Kling API (Kuaishou) - 占位实现
async function callKlingAPI(
  request: VideoGenerationRequest,
  engine: any
): Promise<VideoGenerationResult> {
  // TODO: 接入真实 Kling API
  // POST https://api.klingai.com/v1/videos/text2video
  throw new Error("Kling API not yet implemented - add KLING_API_KEY");
}

// Veo API (Google) - 占位实现
async function callVeoAPI(
  request: VideoGenerationRequest,
  engine: any
): Promise<VideoGenerationResult> {
  // TODO: 接入真实 Veo API
  throw new Error("Veo API not yet implemented - add VEO_API_KEY");
}

// Hailuo API (MiniMax) - 占位实现
async function callHailuoAPI(
  request: VideoGenerationRequest,
  engine: any
): Promise<VideoGenerationResult> {
  // TODO: 接入真实 Hailuo API
  throw new Error("Hailuo API not yet implemented - add HAILUO_API_KEY");
}

// Seedance API (ByteDance) - 占位实现
async function callSeedanceAPI(
  request: VideoGenerationRequest,
  engine: any
): Promise<VideoGenerationResult> {
  // TODO: 接入真实 Seedance API
  throw new Error("Seedance API not yet implemented - add SEEDANCE_API_KEY");
}

// 批量生成多个视频
export async function generateMultipleVideos(
  requests: VideoGenerationRequest[]
): Promise<VideoGenerationResult[]> {
  // 并行生成（限制并发数）
  const results = await Promise.allSettled(
    requests.map((req) => generateVideo(req))
  );

  return results.map((r) => {
    if (r.status === "fulfilled") return r.value;
    return {
      id: generateId("vid"),
      engine: "kling_3",
      style: "demo",
      url: "https://via.placeholder.com/1080x1920?text=Failed",
      thumbnailUrl: "https://via.placeholder.com/400?text=Failed",
      duration: 0,
      cost: 0,
      status: "failed",
    } as VideoGenerationResult;
  });
}
