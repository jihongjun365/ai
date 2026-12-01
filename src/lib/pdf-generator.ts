import type { ValidationReport } from '@/types';

/**
 * 生成验证报告的 HTML 内容（可以打印为 PDF）
 */
export function generateReportHTML(report: ValidationReport): string {
  const margin = ((report.input.targetPrice - report.input.costPrice) / report.input.targetPrice * 100).toFixed(1);
  const date = new Date(report.createdAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const verdictColors = {
    GREENLIGHT: '#059669',
    GO: '#0284c7',
    FIX: '#d97706',
    KILL: '#dc2626',
  };

  const verdictEmoji = {
    GREENLIGHT: '🚀',
    GO: '✅',
    FIX: '⚠️',
    KILL: '❌',
  };

  const verdictLabels = {
    GREENLIGHT: '强烈推荐',
    GO: '可以推进',
    FIX: '需要修改',
    KILL: '建议放弃',
  };

  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VerifyKit - ${report.input.productName} 验证报告</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
      line-height: 1.6;
      color: #1a1a1a;
      padding: 40px;
      max-width: 800px;
      margin: 0 auto;
    }
    
    .header {
      border-bottom: 3px solid #0F2A44;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    
    .logo {
      display: inline-block;
      background: #0F2A44;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      font-weight: bold;
      font-size: 18px;
      margin-bottom: 10px;
    }
    
    h1 {
      font-size: 28px;
      color: #0F2A44;
      margin: 15px 0 10px 0;
    }
    
    .meta {
      color: #666;
      font-size: 14px;
    }
    
    .verdict-section {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 30px;
      margin-bottom: 30px;
      text-align: center;
    }
    
    .verdict-badge {
      display: inline-block;
      padding: 12px 24px;
      border-radius: 24px;
      font-size: 18px;
      font-weight: bold;
      color: white;
      margin-bottom: 15px;
    }
    
    .verdict-label {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    
    .verdict-summary {
      font-size: 16px;
      color: #555;
      max-width: 600px;
      margin: 0 auto;
    }
    
    .score-circle {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      background: conic-gradient(
        ${verdictColors[report.scoring.verdict.type]} ${report.scoring.composite}%,
        #e5e7eb ${report.scoring.composite}%
      );
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 20px auto;
      position: relative;
    }
    
    .score-circle::before {
      content: '';
      width: 100px;
      height: 100px;
      border-radius: 50%;
      background: white;
      position: absolute;
    }
    
    .score-value {
      position: relative;
      font-size: 36px;
      font-weight: bold;
      color: ${verdictColors[report.scoring.verdict.type]};
    }
    
    .section {
      margin-bottom: 30px;
    }
    
    .section-title {
      font-size: 20px;
      font-weight: bold;
      color: #0F2A44;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #e5e7eb;
    }
    
    .dimensions {
      display: grid;
      gap: 12px;
    }
    
    .dimension-item {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 8px;
    }
    
    .dimension-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    
    .dimension-name {
      font-weight: 600;
      font-size: 15px;
    }
    
    .dimension-category {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 12px;
      background: #8b5cf6;
      color: white;
    }
    
    .dimension-score {
      font-weight: bold;
      font-size: 18px;
    }
    
    .dimension-bar {
      height: 8px;
      background: #e5e7eb;
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 6px;
    }
    
    .dimension-fill {
      height: 100%;
      border-radius: 4px;
      transition: width 0.3s;
    }
    
    .dimension-notes {
      font-size: 13px;
      color: #666;
    }
    
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
    }
    
    .info-item {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 8px;
    }
    
    .info-label {
      font-size: 13px;
      color: #666;
      margin-bottom: 5px;
    }
    
    .info-value {
      font-size: 18px;
      font-weight: bold;
      color: #0F2A44;
    }
    
    .recommendation {
      background: linear-gradient(135deg, #f0f7ff 0%, #ffffff 100%);
      border: 2px solid #0F2A44;
      border-radius: 12px;
      padding: 25px;
      margin-bottom: 30px;
    }
    
    .recommendation h3 {
      font-size: 20px;
      color: #0F2A44;
      margin-bottom: 15px;
    }
    
    .recommendation-text {
      font-size: 16px;
      color: #333;
      line-height: 1.8;
      margin-bottom: 20px;
    }
    
    .next-steps {
      margin-top: 20px;
    }
    
    .next-steps h4 {
      font-size: 16px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    
    .next-steps ol {
      margin-left: 20px;
    }
    
    .next-steps li {
      margin-bottom: 8px;
      line-height: 1.6;
    }
    
    .footer {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
      text-align: center;
      color: #999;
      font-size: 12px;
    }
    
    @media print {
      body {
        padding: 20px;
      }
      
      .no-print {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="text-align: right; margin-bottom: 20px;">
    <button onclick="window.print()" style="padding: 10px 20px; background: #0F2A44; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">
      🖨️ 打印/保存为 PDF
    </button>
  </div>

  <div class="header">
    <div class="logo">VerifyKit</div>
    <h1>${report.input.productName}</h1>
    <div class="meta">
      <div>验证日期：${date}</div>
      <div>报告编号：${report.id}</div>
    </div>
  </div>

  <div class="verdict-section">
    <div class="verdict-badge" style="background: ${verdictColors[report.scoring.verdict.type]}">
      ${verdictEmoji[report.scoring.verdict.type]} ${report.scoring.verdict.type}
    </div>
    <div class="verdict-label" style="color: ${verdictColors[report.scoring.verdict.type]}">
      ${verdictLabels[report.scoring.verdict.type]}
    </div>
    <div class="score-circle">
      <div class="score-value">${report.scoring.composite}</div>
    </div>
    <div class="verdict-summary">
      ${report.scoring.verdict.summary}
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">📊 基本信息</h2>
    <div class="info-grid">
      <div class="info-item">
        <div class="info-label">目标售价</div>
        <div class="info-value">$${report.input.targetPrice}</div>
      </div>
      <div class="info-item">
        <div class="info-label">成本价格</div>
        <div class="info-value">$${report.input.costPrice}</div>
      </div>
      <div class="info-item">
        <div class="info-label">利润率</div>
        <div class="info-value" style="color: #059669">${margin}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">目标平台</div>
        <div class="info-value">${report.input.platform.toUpperCase()}</div>
      </div>
      <div class="info-item">
        <div class="info-label">商业模式</div>
        <div class="info-value">${report.input.businessModel}</div>
      </div>
      <div class="info-item">
        <div class="info-label">细分领域</div>
        <div class="info-value">${report.input.niche || '通用'}</div>
      </div>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">📈 13 维度评分</h2>
    <div class="dimensions">
      ${report.scoring.dimensions.map(dim => {
        const barColor = dim.score >= 70 ? '#059669' : dim.score >= 50 ? '#d97706' : '#dc2626';
        return `
          <div class="dimension-item">
            <div class="dimension-header">
              <div>
                <span class="dimension-name">${dim.labelZh}</span>
                ${dim.category === 'crossborder' ? '<span class="dimension-category">跨境专属</span>' : ''}
              </div>
              <div class="dimension-score" style="color: ${barColor}">${dim.score}</div>
            </div>
            <div class="dimension-bar">
              <div class="dimension-fill" style="width: ${dim.score}%; background: ${barColor}"></div>
            </div>
            <div class="dimension-notes">${dim.notes}</div>
          </div>
        `;
      }).join('')}
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">💰 ROI 预估</h2>
    <div class="info-grid">
      <div class="info-item">
        <div class="info-label">预估点击率 (CTR)</div>
        <div class="info-value">${(report.roi.estimatedCTR * 100).toFixed(2)}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">预估转化率</div>
        <div class="info-value">${(report.roi.estimatedConversion * 100).toFixed(1)}%</div>
      </div>
      <div class="info-item">
        <div class="info-label">预估 ROAS</div>
        <div class="info-value">${report.roi.estimatedROAS.toFixed(1)}x</div>
      </div>
      <div class="info-item">
        <div class="info-label">盈亏平衡 CPA</div>
        <div class="info-value">$${report.roi.breakEvenCPA.toFixed(2)}</div>
      </div>
      <div class="info-item">
        <div class="info-label">建议广告预算</div>
        <div class="info-value">$${report.roi.suggestedAdBudget.toFixed(0)}</div>
      </div>
      <div class="info-item">
        <div class="info-label">置信度</div>
        <div class="info-value">
          ${report.roi.confidence === 'high' ? '🟢 高' : report.roi.confidence === 'medium' ? '🟡 中' : '🔴 低'}
        </div>
      </div>
    </div>
  </div>

  <div class="recommendation">
    <h3>💡 行动建议</h3>
    <div class="recommendation-text">
      ${report.recommendation}
    </div>
    
    ${report.nextSteps.length > 0 ? `
      <div class="next-steps">
        <h4>接下来要做：</h4>
        <ol>
          ${report.nextSteps.map(step => `<li>${step.replace(/^\d+\.\s*/, '')}</li>`).join('')}
        </ol>
      </div>
    ` : ''}
  </div>

  <div class="footer">
    <p>本报告由 VerifyKit AI 生成 · verifykit.com</p>
    <p>报告仅供参考，实际结果可能因市场变化而不同</p>
  </div>
</body>
</html>
  `.trim();
}

/**
 * 下载 PDF 报告
 */
export function downloadReport(report: ValidationReport) {
  const html = generateReportHTML(report);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `VerifyKit_${report.input.productName.replace(/\s+/g, '_')}_${report.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
