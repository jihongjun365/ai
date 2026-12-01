// ============================================================
// VerifyKit Type Definitions
// AI Product Validation OS for Cross-border Sellers
// ============================================================

// --- Business Model & Platform ---
export type BusinessModel =
  | "dropshipping"
  | "amazon_fba"
  | "tiktok_shop"
  | "private_label"
  | "wholesale_b2b"
  | "shopify_dtc";

export type Platform =
  | "amazon"
  | "tiktok"
  | "shopify"
  | "ebay"
  | "walmart"
  | "etsy"
  | "1688"
  | "temu"
  | "shopee";

export type RiskTolerance = "low" | "medium" | "high";
export type CapitalLevel = "starter" | "growth" | "scaling" | "enterprise";

// --- Verdict ---
export type VerdictType = "GREENLIGHT" | "GO" | "FIX" | "KILL";

export interface Verdict {
  type: VerdictType;
  score: number; // 0-100
  summary: string;
  reasons: string[];
  risks: string[];
}

// --- 13-Dimension Scoring (Evaly 9 + 跨境专属 4) ---
export interface DimensionScore {
  key: string;
  label: string;
  labelZh: string;
  score: number; // 0-100
  weight: number;
  notes: string;
  category: "core" | "crossborder";
}

export interface ScoringResult {
  dimensions: DimensionScore[];
  composite: number;
  verdict: Verdict;
}

// --- Video Engine ---
export type VideoEngineId =
  | "kling_3"
  | "kling_4"
  | "veo_3_lite"
  | "veo_3_full"
  | "hailuo"
  | "seedance";

export type VideoStyle =
  | "ugc"
  | "cinematic"
  | "unboxing"
  | "problem_solution"
  | "comparison"
  | "demo";

export interface VideoEngine {
  id: VideoEngineId;
  name: string;
  provider: string;
  tier: "budget" | "mid" | "premium";
  costPerSecond: number;
  maxDuration: number;
  supportedStyles: VideoStyle[];
  requiresKey: boolean;
  apiKeyEnv: string;
  status: "active" | "unavailable" | "mock";
}

export interface VideoGenerationRequest {
  engine: VideoEngineId;
  style: VideoStyle;
  duration: number;
  productImageUrl?: string;
  productName: string;
  prompt: string;
  aspectRatio: "9:16" | "16:9" | "1:1";
}

export interface VideoGenerationResult {
  id: string;
  engine: VideoEngineId;
  style: VideoStyle;
  url: string;
  thumbnailUrl: string;
  duration: number;
  cost: number;
  status: "queued" | "processing" | "completed" | "failed";
}

// --- Listing Generation ---
export type ListingVersion = "seo" | "conversion" | "balanced";
export type ListingLanguage = "en" | "zh" | "es" | "fr" | "de" | "ja";

export interface Listing {
  id: string;
  version: ListingVersion;
  language: ListingLanguage;
  title: string;
  bulletPoints: string[];
  description: string;
  keywords: string[];
  backendSearchTerms: string[];
  platform: Platform;
}

// --- ROI Simulation ---
export interface ROISimulation {
  estimatedCTR: number;
  estimatedConversion: number;
  estimatedROAS: number;
  breakEvenCPA: number;
  suggestedAdBudget: number;
  confidence: "low" | "medium" | "high";
  basis: string;
}

// --- Validation Report (完整输出) ---
export interface ValidationReport {
  id: string;
  createdAt: Date;
  userId: string;

  // 输入
  input: {
    productName: string;
    businessModel: BusinessModel;
    platform: Platform;
    capitalLevel: CapitalLevel;
    riskTolerance: RiskTolerance;
    targetPrice: number;
    costPrice: number;
    productUrl?: string;
    productImageUrl?: string;
    niche?: string;
  };

  // 输出
  scoring: ScoringResult;
  videos: VideoGenerationResult[];
  listings: Listing[];
  roi: ROISimulation;
  recommendation: string;
  nextSteps: string[];

  // 元数据
  creditsUsed: number;
  processingTimeMs: number;
}

// --- Credits & User ---
export interface User {
  id: string;
  email: string;
  name?: string;
  credits: number;
  plan: "free" | "starter" | "pro" | "team";
  createdAt: Date;
}

export interface CreditLog {
  id: string;
  userId: string;
  amount: number; // 正数=增加，负数=消耗
  type: "signup" | "purchase" | "verification" | "video" | "listing" | "refund" | "bonus" | "affiliate";
  description: string;
  createdAt: Date;
}

// --- Plan Pricing ---
export interface Plan {
  id: string;
  name: string;
  price: number; // USD/month
  creditsIncluded: number;
  features: string[];
  popular?: boolean;
}

// --- API Response ---
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    requestId: string;
    processingTimeMs: number;
  };
}
