"use client";

import type { ValidationReport } from "@/types";
import { Card, ScoreRing, VerdictBadge, DimensionBar } from "@/components/ui/primitives";

export function ValidationReportView({ report }: { report: ValidationReport }) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="text-sm text-gray-500 mb-1">验证报告</p>
            <h2 className="text-2xl font-bold">{report.input.productName}</h2>
            <p className="text-sm text-gray-600 mt-1">
              {report.input.platform.toUpperCase()} · {report.input.businessModel.replace("_", " ")} ·{" "}
              {report.input.niche || "General"}
            </p>
          </div>
          <div className="text-right">
            <VerdictBadge type={report.scoring.verdict.type} size="lg" />
            <div className="mt-2">
              <ScoreRing score={report.scoring.composite} size={100} />
            </div>
          </div>
        </div>
      </Card>

      {/* Verdict Summary */}
      <Card>
        <h3 className="font-bold text-lg mb-3">📋 评估结论</h3>
        <p className="text-gray-700 leading-relaxed">{report.scoring.verdict.summary}</p>

        {report.scoring.verdict.reasons.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-emerald-700 mb-2">✅ 优势</h4>
            <ul className="space-y-1">
              {report.scoring.verdict.reasons.map((r, i) => (
                <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-emerald-500 mt-0.5">•</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {report.scoring.verdict.risks.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium text-red-700 mb-2">⚠️ 风险</h4>
            <ul className="space-y-1">
              {report.scoring.verdict.risks.map((r, i) => (
                <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">•</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* 13 Dimensions */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">📊 13 维度评分</h3>
          <div className="flex gap-2 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              跨境专属
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-x-6">
          {report.scoring.dimensions.map((dim) => (
            <DimensionBar
              key={dim.key}
              label={dim.label}
              labelZh={dim.labelZh}
              score={dim.score}
              category={dim.category}
            />
          ))}
        </div>
      </Card>

      {/* Profit & ROI */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-bold text-lg mb-3">💰 利润测算</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">售价</span>
              <span className="font-medium">${report.input.targetPrice}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">成本</span>
              <span className="font-medium">${report.input.costPrice}</span>
            </div>
            <div className="flex justify-between pt-2 border-t">
              <span className="text-gray-600">毛利</span>
              <span className="font-bold text-emerald-600">
                ${report.input.targetPrice - report.input.costPrice} (
                {(((report.input.targetPrice - report.input.costPrice) / report.input.targetPrice) * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="font-bold text-lg mb-3">📈 ROI 预估</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">预估 CTR</span>
              <span className="font-medium">{(report.roi.estimatedCTR * 100).toFixed(2)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">预估转化率</span>
              <span className="font-medium">{(report.roi.estimatedConversion * 100).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">预估 ROAS</span>
              <span className="font-bold text-blue-600">{report.roi.estimatedROAS.toFixed(1)}x</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">建议广告预算</span>
              <span className="font-medium">${report.roi.suggestedAdBudget.toFixed(0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">置信度</span>
              <span className={`font-medium ${
                report.roi.confidence === "high" ? "text-emerald-600" :
                report.roi.confidence === "medium" ? "text-amber-600" : "text-red-600"
              }`}>
                {report.roi.confidence === "high" ? "高" : report.roi.confidence === "medium" ? "中" : "低"}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Videos */}
      {report.videos.length > 0 && (
        <Card>
          <h3 className="font-bold text-lg mb-4">🎬 AI 生成测试视频</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {report.videos.map((video) => (
              <div key={video.id} className="border rounded-lg overflow-hidden">
                <img
                  src={video.thumbnailUrl}
                  alt={`${video.style} video`}
                  className="w-full h-40 object-cover"
                />
                <div className="p-3">
                  <p className="text-sm font-medium capitalize">{video.style.replace("_", " ")}</p>
                  <p className="text-xs text-gray-500">
                    {video.engine} · {video.duration}s · ${video.cost.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Listings */}
      {report.listings.length > 0 && (
        <Card>
          <h3 className="font-bold text-lg mb-4">📝 AI 生成 Listing</h3>
          <div className="space-y-4">
            {report.listings.slice(0, 3).map((listing) => (
              <div key={listing.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-medium px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                    {listing.version.toUpperCase()}
                  </span>
                  <span className="text-xs text-gray-500">{listing.language.toUpperCase()}</span>
                </div>
                <h4 className="font-medium text-sm mb-2">{listing.title}</h4>
                <ul className="text-xs text-gray-700 space-y-1 mb-2">
                  {listing.bulletPoints.slice(0, 3).map((bp, i) => (
                    <li key={i}>• {bp}</li>
                  ))}
                </ul>
                <p className="text-xs text-gray-600 line-clamp-2">{listing.description}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recommendation */}
      <Card className="bg-gradient-to-br from-brand-50 to-white border-brand-200">
        <h3 className="font-bold text-lg mb-3">💡 行动建议</h3>
        <p className="text-gray-800 leading-relaxed mb-4">{report.recommendation}</p>

        {report.nextSteps.length > 0 && (
          <div>
            <h4 className="font-medium mb-2">接下来要做：</h4>
            <ol className="space-y-1">
              {report.nextSteps.map((step, i) => (
                <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-brand-600 font-medium">{i + 1}.</span>
                  {step.replace(/^\d+\.\s*/, "")}
                </li>
              ))}
            </ol>
          </div>
        )}
      </Card>

      {/* Meta */}
      <div className="text-center text-xs text-gray-500 pb-8">
        <p>
          Report ID: {report.id} · Credits used: {report.creditsUsed} · Processed in{" "}
          {report.processingTimeMs}ms
        </p>
      </div>
    </div>
  );
}
