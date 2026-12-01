// ============================================================
// Listing 生成器 - 多语言多版本
// ============================================================

import { generateId } from "@/lib/utils";
import type { Listing, ListingLanguage, ListingVersion, Platform } from "@/types";

// Listing 模板库（按平台和版本）
interface ListingTemplate {
  titlePatterns: string[];
  bulletPatterns: string[];
  descriptionPattern: string;
  keywordHints: string[];
}

const TEMPLATES: Record<Platform, Record<ListingVersion, ListingTemplate>> = {
  amazon: {
    seo: {
      titlePatterns: [
        "{product} - {angle} | Premium Quality for {niche}",
        "{product} with {feature} | Best {niche} Solution",
        "{brand} {product} - {angle}, {feature}, {use_case}",
      ],
      bulletPatterns: [
        "✅ {angle}: {description}",
        "🎯 {feature}: {benefit}",
        "📦 What's Included: {content}",
        "💪 Quality: {quality_statement}",
        "🎁 Perfect for: {target_audience}",
      ],
      descriptionPattern:
        "Looking for the best {product}? Our {product} delivers {angle} with premium quality. {key_benefit}. Perfect for {target_audience}. Order now and experience the difference!",
      keywordHints: ["premium", "best", "top rated", "professional"],
    },
    conversion: {
      titlePatterns: [
        "🔥 {product} - {angle} | {benefit} GUARANTEED",
        "⚡ {product} | {main_benefit} in {timeframe}",
        "🎁 {product} - {angle} | {audience} LOVE IT",
      ],
      bulletPatterns: [
        "🚀 INSTANT RESULTS: {description}",
        "💰 SAVE MONEY: {savings_claim}",
        "⭐ TRUSTED BY {number}+ CUSTOMERS",
        "🛡️ 100% SATISFACTION GUARANTEED",
        "🎯 PERFECT FOR: {target_audience}",
      ],
      descriptionPattern:
        "STOP wasting time and money on {old_solution}! Our {product} gives you {main_benefit} in just {timeframe}. Join {number}+ happy customers who made the switch. ORDER NOW and get {bonus}!",
      keywordHints: ["deal", "discount", "best seller", "limited"],
    },
    balanced: {
      titlePatterns: [
        "{product} - {angle} | {benefit} for {niche}",
        "Premium {product} with {feature}",
        "{product}: {main_benefit} | {niche} Essential",
      ],
      bulletPatterns: [
        "• {angle}: {description}",
        "• {feature}: {benefit}",
        "• Quality: {quality_statement}",
        "• Perfect for: {target_audience}",
        "• What's Included: {content}",
      ],
      descriptionPattern:
        "Discover our {product} - designed for {target_audience} who need {angle}. {key_benefit}. {quality_statement}. {call_to_action}",
      keywordHints: ["quality", "reliable", "trusted", "popular"],
    },
  },
  tiktok: {
    seo: {
      titlePatterns: [
        "#{product} #{angle} #viral #{niche}",
        "✨ {product} - {angle} #{hashtag}",
        "{product} you NEED to try! #{angle}",
      ],
      bulletPatterns: [
        "🔥 Why you need this: {angle}",
        "✨ The benefit: {benefit}",
        "💯 Quality you can trust",
        "🎁 Perfect for: {audience}",
        "👇 Check the link in bio!",
      ],
      descriptionPattern:
        "This {product} is a GAME CHANGER! 🤯 {angle} in seconds. {benefit}. #{hashtag} #{niche} #{angle} #viral #fyp #musthave",
      keywordHints: ["viral", "must have", "game changer", "trending"],
    },
    conversion: {
      titlePatterns: [
        "🚨 THIS IS GOING VIRAL: {product}",
        "✨ {product} = {benefit} (PROVEN)",
        "🔥 {number}+ SOLD: {product} #{angle}",
      ],
      bulletPatterns: [
        "🔥 {number}+ HAPPY CUSTOMERS",
        "✨ {benefit} in {timeframe}",
        "💰 LIMITED STOCK - ORDER NOW",
        "🎁 FREE {bonus} with every order",
        "⚡ SHIPS WITHIN 24 HOURS",
      ],
      descriptionPattern:
        "STOP SCROLLING! 🛑 This {product} has {number}+ 5-star reviews. {main_benefit} in {timeframe}. {limited_offer}. LINK IN BIO before it sells out! 🏃‍♂️💨",
      keywordHints: ["sold out", "limited", "going viral", "must buy"],
    },
    balanced: {
      titlePatterns: [
        "✨ {product} - {angle}",
        "{product} #{niche} #{angle}",
        "Your new favorite: {product}",
      ],
      bulletPatterns: [
        "✨ {angle}",
        "💯 {benefit}",
        "🎯 {target_audience}",
        "👇 Link in bio",
      ],
      descriptionPattern:
        "Our {product} is here to {angle}. {benefit}. Perfect for {target_audience}. #{hashtag} #{niche}",
      keywordHints: ["new", "trending", "popular", "recommended"],
    },
  },
  // 简化其他平台（用 amazon 模板 fallback）
  shopify: {
    seo: {
      titlePatterns: ["{product} - {angle}"],
      bulletPatterns: ["• {angle}: {description}"],
      descriptionPattern: "{product} - {angle}. {benefit}.",
      keywordHints: [],
    },
    conversion: {
      titlePatterns: ["🔥 {product} - {angle}"],
      bulletPatterns: ["🚀 {angle}: {description}"],
      descriptionPattern: "GET {product} NOW - {benefit}!",
      keywordHints: [],
    },
    balanced: {
      titlePatterns: ["{product}"],
      bulletPatterns: ["• {angle}"],
      descriptionPattern: "{product} - {description}.",
      keywordHints: [],
    },
  },
  ebay: {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
  walmart: {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
  etsy: {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
  temu: {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
  shopee: {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
  "1688": {
    seo: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    conversion: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
    balanced: { titlePatterns: [], bulletPatterns: [], descriptionPattern: "", keywordHints: [] },
  },
};

// 生成 Listing
export function generateListing(options: {
  productName: string;
  platform: Platform;
  version: ListingVersion;
  language: ListingLanguage;
  angles: string[];
  niche?: string;
}): Listing {
  const { productName, platform, version, language, angles, niche = "general" } = options;

  const template = TEMPLATES[platform]?.[version] ?? TEMPLATES.amazon.balanced;

  const angle = angles[0] || "premium quality";
  const benefit = "delivers exceptional results";
  const targetAudience = "discerning customers";
  const feature = "advanced design";

  // 标题生成
  const titlePattern =
    template.titlePatterns[Math.floor(Math.random() * template.titlePatterns.length)] ||
    "{product} - {angle}";

  const title = titlePattern
    .replace("{product}", productName)
    .replace("{angle}", angle)
    .replace("{benefit}", benefit)
    .replace("{niche}", niche)
    .replace("{feature}", feature)
    .replace("{audience}", targetAudience)
    .replace("{hashtag}", niche.replace(/\s/g, ""));

  // Bullet points 生成
  const bulletPoints = template.bulletPatterns
    .slice(0, 5)
    .map((pattern) =>
      pattern
        .replace("{angle}", angle)
        .replace("{description}", benefit)
        .replace("{benefit}", benefit)
        .replace("{feature}", feature)
        .replace("{target_audience}", targetAudience)
        .replace("{audience}", targetAudience)
        .replace("{quality_statement}", "Premium quality materials")
        .replace("{content}", "1x " + productName)
        .replace("{number}", "1000")
        .replace("{savings_claim}", "Save 50% vs alternatives")
        .replace("{timeframe}", "minutes")
        .replace("{bonus}", "free gift")
        .replace("{main_benefit}", benefit)
        .replace("{limited_offer}", "Limited time offer")
    );

  // Description
  const description = template.descriptionPattern
    .replace("{product}", productName)
    .replace("{angle}", angle)
    .replace("{benefit}", benefit)
    .replace("{key_benefit}", benefit)
    .replace("{target_audience}", targetAudience)
    .replace("{old_solution}", "inferior alternatives")
    .replace("{main_benefit}", benefit)
    .replace("{timeframe}", "minutes")
    .replace("{number}", "1000")
    .replace("{bonus}", "a special gift")
    .replace("{call_to_action}", "Order now!")
    .replace("{quality_statement}", "Premium quality guaranteed")
    .replace("{hashtag}", niche.replace(/\s/g, ""))
    .replace("{niche}", niche);

  // Keywords
  const keywords = [
    productName.toLowerCase(),
    angle.toLowerCase(),
    niche.toLowerCase(),
    ...template.keywordHints,
  ].slice(0, 10);

  // Backend search terms
  const backendSearchTerms = [
    productName.replace(/\s/g, ""),
    angle.replace(/\s/g, ""),
    ...keywords.slice(0, 5),
  ];

  return {
    id: generateId("lst"),
    version,
    language,
    title,
    bulletPoints,
    description,
    keywords,
    backendSearchTerms,
    platform,
  };
}

// 批量生成多版本 Listing
export function generateMultipleListings(options: {
  productName: string;
  platform: Platform;
  languages?: ListingLanguage[];
  angles: string[];
  niche?: string;
}): Listing[] {
  const {
    productName,
    platform,
    languages = ["en"],
    angles,
    niche,
  } = options;

  const versions: ListingVersion[] = ["seo", "conversion", "balanced"];
  const listings: Listing[] = [];

  for (const lang of languages) {
    for (const version of versions) {
      listings.push(
        generateListing({
          productName,
          platform,
          version,
          language: lang,
          angles,
          niche,
        })
      );
    }
  }

  return listings;
}
