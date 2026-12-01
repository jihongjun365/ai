"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui/primitives";
import type { BusinessModel, Platform, CapitalLevel, RiskTolerance, VideoStyle } from "@/types";

interface FormData {
  productName: string;
  businessModel: string;
  platform: string;
  capitalLevel: string;
  riskTolerance: string;
  targetPrice: string;
  costPrice: string;
  productUrl: string;
  niche: string;
}

interface ValidationFormProps {
  onSubmit: (data: any) => void;
  loading?: boolean;
}

const VIDEO_STYLES = [
  { id: "ugc", label: "UGC 真人风", desc: "第一人称视角", credits: 2 },
  { id: "demo", label: "产品演示", desc: "功能展示", credits: 2 },
  { id: "cinematic", label: "电影感", desc: "专业质感", credits: 4 },
  { id: "unboxing", label: "开箱视频", desc: "拆箱体验", credits: 2 },
  { id: "problem_solution", label: "问题解决", desc: "痛点切入", credits: 2 },
  { id: "comparison", label: "对比评测", desc: "vs 竞品", credits: 2 },
];

export function ValidationForm(props: ValidationFormProps) {
  const { onSubmit, loading } = props;
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    productName: "",
    businessModel: "amazon_fba",
    platform: "amazon",
    capitalLevel: "growth",
    riskTolerance: "medium",
    targetPrice: "",
    costPrice: "",
    productUrl: "",
    niche: "",
  });

  const [selectedStyles, setSelectedStyles] = useState([
    "ugc",
    "demo",
    "problem_solution",
  ]);

  function updateField(key: string, value: string) {
    setFormData((prev) => ({ ...prev, [key]: value }));
  }

  function toggleStyle(styleId: string) {
    if (selectedStyles.includes(styleId)) {
      setSelectedStyles(selectedStyles.filter((s) => s !== styleId));
    } else {
      setSelectedStyles([...selectedStyles, styleId]);
    }
  }

  function canProceed() {
    if (step === 1) {
      return formData.productName && formData.targetPrice && formData.costPrice;
    }
    return true;
  }

  function handleNext() {
    if (step < 3) setStep(step + 1);
  }

  function handleBack() {
    if (step > 1) setStep(step - 1);
  }

  function handleSubmit() {
    onSubmit({
      productName: formData.productName,
      businessModel: formData.businessModel,
      platform: formData.platform,
      capitalLevel: formData.capitalLevel,
      riskTolerance: formData.riskTolerance,
      targetPrice: Number(formData.targetPrice),
      costPrice: Number(formData.costPrice),
      productUrl: formData.productUrl,
      niche: formData.niche,
      videoStyles: selectedStyles,
    });
  }

  const totalCredits = 10 + selectedStyles.length * 2 + 6 + 5;

  // --- RENDER ---

  return (
    <div className="max-w-2xl mx-auto">
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        {/* Progress */}
        <div className="flex gap-2 mb-6">
          <div className={`h-1 flex-1 rounded-full ${step >= 1 ? "bg-blue-600" : "bg-gray-200"}`} />
          <div className={`h-1 flex-1 rounded-full ${step >= 2 ? "bg-blue-600" : "bg-gray-200"}`} />
          <div className={`h-1 flex-1 rounded-full ${step >= 3 ? "bg-blue-600" : "bg-gray-200"}`} />
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Step 1 / 3</h3>
              <p className="text-sm text-gray-600">产品信息</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">产品名称 *</label>
              <input
                type="text"
                value={formData.productName}
                onChange={(e) => updateField("productName", e.target.value)}
                placeholder="例：便携式搅拌杯"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">目标售价 (USD) *</label>
                <input
                  type="number"
                  value={formData.targetPrice}
                  onChange={(e) => updateField("targetPrice", e.target.value)}
                  placeholder="29.99"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">成本价 (USD) *</label>
                <input
                  type="number"
                  value={formData.costPrice}
                  onChange={(e) => updateField("costPrice", e.target.value)}
                  placeholder="8.50"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">品类 / 细分领域</label>
              <input
                type="text"
                value={formData.niche}
                onChange={(e) => updateField("niche", e.target.value)}
                placeholder="例：厨房小工具 / 家居收纳"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">产品链接（可选）</label>
              <input
                type="url"
                value={formData.productUrl}
                onChange={(e) => updateField("productUrl", e.target.value)}
                placeholder="Amazon / 1688 / TikTok 链接"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Step 2 / 3</h3>
              <p className="text-sm text-gray-600">商业背景</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">商业模式</label>
              <select
                value={formData.businessModel}
                onChange={(e) => updateField("businessModel", e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="amazon_fba">Amazon FBA</option>
                <option value="tiktok_shop">TikTok Shop</option>
                <option value="dropshipping">Dropshipping</option>
                <option value="shopify_dtc">Shopify DTC</option>
                <option value="private_label">Private Label</option>
                <option value="wholesale_b2b">Wholesale B2B</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">目标平台</label>
              <select
                value={formData.platform}
                onChange={(e) => updateField("platform", e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="amazon">Amazon</option>
                <option value="tiktok">TikTok Shop</option>
                <option value="shopify">Shopify</option>
                <option value="ebay">eBay</option>
                <option value="walmart">Walmart</option>
                <option value="etsy">Etsy</option>
                <option value="temu">Temu</option>
                <option value="shopee">Shopee</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">资金水平</label>
                <select
                  value={formData.capitalLevel}
                  onChange={(e) => updateField("capitalLevel", e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="starter">入门 (&lt; $1K)</option>
                  <option value="growth">成长 ($1K-10K)</option>
                  <option value="scaling">扩张 ($10K-50K)</option>
                  <option value="enterprise">企业 (&gt; $50K)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">风险偏好</label>
                <select
                  value={formData.riskTolerance}
                  onChange={(e) => updateField("riskTolerance", e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="low">保守型</option>
                  <option value="medium">平衡型</option>
                  <option value="high">激进型</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Step 3 / 3</h3>
              <p className="text-sm text-gray-600">选择要生成的视频风格</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {VIDEO_STYLES.map((style) => {
                const isSelected = selectedStyles.includes(style.id);
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => toggleStyle(style.id)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? "border-blue-600 bg-blue-50 ring-2 ring-blue-200"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-medium text-sm">{style.label}</span>
                      <span className="text-xs text-gray-500">{style.credits} cr</span>
                    </div>
                    <p className="text-xs text-gray-600">{style.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                💡 推荐至少选择 3 种风格。预计消耗 <strong>{totalCredits}</strong> credits。
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6 pt-4 border-t">
          <Button
            variant="secondary"
            onClick={handleBack}
            disabled={step === 1}
          >
            ← 上一步
          </Button>

          {step < 3 ? (
            <Button onClick={handleNext} disabled={!canProceed()}>
              下一步 →
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "🔄 正在验证中..." : "🚀 开始验证"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
