// ============================================================
// 视频引擎注册表 - 6 引擎路由（仿 Dropship Spy）
// ============================================================

import type { VideoEngine, VideoEngineId } from "@/types";

export const VIDEO_ENGINES: VideoEngine[] = [
  // Budget Tier
  {
    id: "kling_3",
    name: "Kling 3.0",
    provider: "Kuaishou",
    tier: "budget",
    costPerSecond: 0.084,
    maxDuration: 10,
    supportedStyles: ["ugc", "demo", "comparison", "unboxing"],
    requiresKey: true,
    apiKeyEnv: "KLING_API_KEY",
    status: "mock", // 没 key 时用 mock
  },
  {
    id: "hailuo",
    name: "Hailuo 02",
    provider: "MiniMax",
    tier: "budget",
    costPerSecond: 0.05,
    maxDuration: 6,
    supportedStyles: ["ugc", "demo", "problem_solution"],
    requiresKey: true,
    apiKeyEnv: "HAILUO_API_KEY",
    status: "mock",
  },

  // Mid Tier
  {
    id: "kling_4",
    name: "Kling 4.0",
    provider: "Kuaishou",
    tier: "mid",
    costPerSecond: 0.157,
    maxDuration: 10,
    supportedStyles: [
      "ugc",
      "cinematic",
      "demo",
      "comparison",
      "unboxing",
      "problem_solution",
    ],
    requiresKey: true,
    apiKeyEnv: "KLING_API_KEY",
    status: "mock",
  },
  {
    id: "seedance",
    name: "Seedance Pro",
    provider: "ByteDance",
    tier: "mid",
    costPerSecond: 0.12,
    maxDuration: 8,
    supportedStyles: ["ugc", "cinematic", "demo", "problem_solution"],
    requiresKey: true,
    apiKeyEnv: "SEEDANCE_API_KEY",
    status: "mock",
  },

  // Premium Tier
  {
    id: "veo_3_lite",
    name: "Veo 3.1 Fast",
    provider: "Google",
    tier: "premium",
    costPerSecond: 0.15,
    maxDuration: 8,
    supportedStyles: [
      "ugc",
      "cinematic",
      "demo",
      "comparison",
      "unboxing",
      "problem_solution",
    ],
    requiresKey: true,
    apiKeyEnv: "VEO_API_KEY",
    status: "mock",
  },
  {
    id: "veo_3_full",
    name: "Veo 3.1",
    provider: "Google",
    tier: "premium",
    costPerSecond: 0.4,
    maxDuration: 8,
    supportedStyles: [
      "cinematic",
      "problem_solution",
      "comparison",
      "demo",
    ],
    requiresKey: true,
    apiKeyEnv: "VEO_API_KEY",
    status: "mock",
  },
];

export function getEngine(id: VideoEngineId): VideoEngine {
  const engine = VIDEO_ENGINES.find((e) => e.id === id);
  if (!engine) {
    throw new Error(`Unknown video engine: ${id}`);
  }
  return engine;
}

export function getEnginesByTier(tier: "budget" | "mid" | "premium") {
  return VIDEO_ENGINES.filter((e) => e.tier === tier);
}

// 智能选择引擎：根据预算、风格、可用性选择最佳引擎
export function selectBestEngine(options: {
  budget?: "budget" | "mid" | "premium";
  style?: string;
  duration?: number;
}): VideoEngine {
  const { budget = "mid" } = options;

  let candidates = VIDEO_ENGINES.filter((e) => e.tier === budget);

  if (options.style) {
    candidates = candidates.filter((e) =>
      e.supportedStyles.includes(options.style as any)
    );
  }

  if (options.duration) {
    candidates = candidates.filter((e) => e.maxDuration >= options.duration!);
  }

  // 如果没有匹配的，降级到其他 tier
  if (candidates.length === 0) {
    candidates = VIDEO_ENGINES;
    if (options.duration) {
      candidates = candidates.filter(
        (e) => e.maxDuration >= options.duration!
      );
    }
  }

  // 返回成本最低的
  return candidates.sort((a, b) => a.costPerSecond - b.costPerSecond)[0];
}

export function estimateVideoCost(
  engineId: VideoEngineId,
  duration: number
): number {
  const engine = getEngine(engineId);
  return engine.costPerSecond * duration;
}
