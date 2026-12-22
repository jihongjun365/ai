# 🚀 VerifyKit — AI Product Validation OS

**Know if it sells, before you spend.**

AI-powered product validation for cross-border sellers. 13-dimension scoring, video ad generation, multi-language listings, and ROI prediction — all in one workflow.

![VerifyKit](https://img.shields.io/badge/status-beta-blue) ![Next.js](https://img.shields.io/badge/Next.js-15-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

---

> **2026-12-01 最新状态**：新增 `/agents` 智能体研究室，基于开源 Vercel AI SDK，支持八步角色协作、工具调用、证据/轨迹持久化、私有合作草稿及人工编辑发布。
> **2026-12-21 最新状态**：`/agents` 新增“需求采集 → 评分 → 项目方案”标签（Demand Lab）：集成 [Agent-Reach](https://github.com/Panniantong/Agent-Reach)（MIT，vendored 于 `third_party/Agent-Reach`）采集 web/GitHub/V2EX/B站/YouTube 需求信号，7 维启发式评分，再由 Agent Researcher（planner → 并行 workers → synthesizer）产出带引用的项目方案。见 [DEMAND_LAB.md](DEMAND_LAB.md)。
> `/collaborate` 已有服务端 SQLite 账号、合作订单、交付和模拟结算；旧 `/dashboard` 等模块仍使用本地演示，新旧账号未统一。
> 默认演示模式明确标记为模拟。真实研究必须配置自备模型及数据源，尚未完成真实付费供应商验收。所有付款均为模拟，不能真实收款或提现。
> 说明：[AGENT_LAB.md](AGENT_LAB.md) · [PLATFORM_SANDBOX.md](PLATFORM_SANDBOX.md) · [TODO.md](TODO.md) · [开源声明](THIRD_PARTY_NOTICES.md)

### 本轮测试方式

```bash
npm ci
npm run check       # ESLint + TypeScript + 46 项单元/接口回归测试
npm run build
npm audit
# 终端 1：启动生产构建
npm run start -- --hostname 0.0.0.0 --port 3001
# 终端 2：安装浏览器并运行 12 项端到端测试
npx playwright install --with-deps chromium
npm run test:e2e
```

浏览器测试默认使用 3001 端口，可通过 `PLAYWRIGHT_BASE_URL` 覆盖。
不要针对有真实客户数据的线上环境运行会创建演示账户的测试。

## 🎯 What is VerifyKit?

Most products fail. VerifyKit helps you find the winners **before** you spend money.

Traditional product validation costs $2,000-5,000 and takes 30-60 days. VerifyKit does it in **30 minutes for $15** — with 13-dimension AI scoring, generated video ads, multi-language listings, and ROI prediction.

### The Problem
- Sellers spend thousands testing products that don't sell
- Existing tools only show you what's selling, not whether **YOU** can sell it
- Validation is fragmented across multiple tools

### Our Solution
A complete validation system that:
1. **Scores** products across 13 dimensions (9 core + 4 cross-border exclusive)
2. **Generates** test video ads using 6 AI engines
3. **Creates** multi-language listings optimized per platform
4. **Simulates** ROI based on platform benchmarks
5. **Decides** with a clear verdict: GREENLIGHT / GO / FIX / KILL

---

## ✨ Features

### 📊 13-Dimension Scoring
- **9 core dimensions** (Evaly-inspired): Margin, Shipping, Platform Fit, Competition, Trend, Content Difficulty, Capital Efficiency, Scalability, Risk
- **4 cross-border exclusive**: Tariff Impact, Logistics Cost, Compliance Risk, Supply Chain

### 🎬 6 Video Engines
Multi-engine routing for best cost/quality:
- **Budget**: Kling 3.0, Hailuo 02
- **Mid**: Kling 4.0, Seedance Pro
- **Premium**: Veo 3.1 Fast, Veo 3.1

### 📝 Multi-Language Listings
- 3 versions per language: SEO / Conversion / Balanced
- 6 languages: English, Chinese, Spanish, French, German, Japanese
- Platform-optimized: Amazon, TikTok, Shopify, eBay, Walmart, Etsy, Temu, Shopee, 1688

### 💰 ROI Simulation
- Estimated CTR, conversion rate, ROAS
- Break-even CPA calculation
- Suggested ad budget
- Confidence level

### 🌐 Cross-Border First
Built for Chinese sellers going global:
- Tariff calculation (China → US/EU)
- Logistics cost estimation
- Compliance risk assessment (FDA/CE/FCC)
- 1688 supply chain matching

---

## 🏗️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Deployment**: Vercel (recommended)

### Architecture
```
src/
├── app/
│   ├── page.tsx                    # Marketing homepage
│   ├── verify/page.tsx             # Validation form + report
│   └── api/verify/route.ts         # API endpoint
├── components/
│   ├── ui/primitives.tsx           # ScoreRing, VerdictBadge, etc.
│   └── verify/                     # ValidationForm, ValidationReportView
├── lib/
│   ├── orchestrator.ts             # Full validation pipeline
│   ├── scoring/                    # 13-dimension scoring engine
│   ├── engines/                    # 6 video engine router
│   └── ai/                         # Listing generator, ROI simulator
└── types/index.ts                  # TypeScript types
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
cd verifykit
npm install
```

### 2. Run development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 3. Try a validation
Go to `/verify` and submit a product. The system will:
- Run 13-dimension scoring
- Generate test videos (mock mode by default)
- Create multi-language listings
- Simulate ROI
- Return a verdict

---

## 🔌 Video Engine Integration

VerifyKit supports 6 video engines with automatic routing:

| Engine | Provider | Tier | Cost/sec | Status |
|--------|----------|------|----------|--------|
| Kling 3.0 | Kuaishou | Budget | $0.084 | ✅ Mock |
| Kling 4.0 | Kuaishou | Mid | $0.157 | ✅ Mock |
| Hailuo 02 | MiniMax | Budget | $0.05 | ✅ Mock |
| Seedance Pro | ByteDance | Mid | $0.12 | ✅ Mock |
| Veo 3.1 Fast | Google | Premium | $0.15 | ✅ Mock |
| Veo 3.1 | Google | Premium | $0.40 | ✅ Mock |

To enable real video generation, add API keys to `.env.local`:

```bash
KLING_API_KEY=your_kling_key
VEO_API_KEY=your_veo_key
HAILUO_API_KEY=your_hailuo_key
SEEDANCE_API_KEY=your_seedance_key
```

Without API keys, the system runs in **mock mode** using placeholder images.

---

## 📊 Scoring System

### Core Dimensions (9)
1. **Profit Margin** — Gross margin percentage
2. **Shipping Risk** — Logistics complexity
3. **Platform Fit** — Match with target platform
4. **Competition Level** — Market saturation
5. **Trend Velocity** — Demand growth rate
6. **Content Difficulty** — Marketing content creation
7. **Capital Efficiency** — Money required to start
8. **Scalability** — Growth potential
9. **Risk Level** — Overall risk assessment

### Cross-Border Exclusive (4)
10. **Tariff Impact** — Import duties and taxes
11. **Logistics Cost** — International shipping
12. **Compliance Risk** — Regulatory requirements
13. **Supply Chain** — 1688 supplier availability

### Verdict Logic
- **GREENLIGHT** (80+): Strong recommendation to proceed
- **GO** (65-79): Good to go with minor optimizations
- **FIX** (50-64): Needs adjustments before launching
- **KILL** (<50): Do not proceed, find alternatives

---

## 💳 Pricing Model

Credit-based pricing:

| Plan | Price | Credits | Validations |
|------|-------|---------|-------------|
| Free | $0 | 10 | 1 |
| Starter | $29/mo | 50 | 5 |
| Pro | $99/mo | 150 | 15 |
| Team | $249/mo | 500 | 50 |

**Credit consumption**:
- Base validation (scoring + report): 10 credits
- Per video: 2-8 credits (by engine)
- Per listing version: 2 credits
- ROI simulation: 5 credits

---

## 🎯 Who is this for?

- **Chinese cross-border sellers** going to US/EU markets
- **Dropshippers** testing new products
- **Amazon FBA sellers** evaluating private label opportunities
- **TikTok Shop creators** riding trends
- **Shopify DTC brands** expanding product lines
- **Agencies** managing multiple clients

---

## 🗺️ Roadmap

### Phase 1 (MVP) ✅
- [x] 13-dimension scoring
- [x] 6 video engine router
- [x] Multi-language listing generation
- [x] ROI simulation
- [x] Credit system
- [ ] Real API integrations (Kling, Veo, etc.)

### Phase 2 (Q2 2026)
- [ ] Supabase database integration
- [ ] Stripe payment
- [ ] User authentication
- [ ] Report history & comparison
- [ ] Batch validation

### Phase 3 (Q3 2026)
- [ ] Historical product database
- [ ] Trend prediction AI
- [ ] Supplier matching (1688 integration)
- [ ] Team collaboration
- [ ] API for developers

### Phase 4 (Q4 2026)
- [ ] Mobile app
- [ ] Advanced analytics
- [ ] Custom scoring weights
- [ ] White-label for agencies

---

## 🤝 Contributing

This is an open-source project. Contributions welcome!

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing`)
5. Open a Pull Request

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🙏 Acknowledgments

- **Evaly** (evalyai.com) — Inspired the 9-dimension scoring system
- **Dropship Spy** — Validated the "validation + video + landing page" workflow
- **Cross-border seller community** — Real pain points, real feedback

---

## 📞 Contact

- **Website**: [verifykit.com](https://verifykit.com)
- **Email**: hello@verifykit.com
- **Twitter**: [@verifykit](https://twitter.com/verifykit)

---

**Built with ❤️ for cross-border sellers. 10 years of IT expertise, distilled into one tool.**
