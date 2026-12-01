# VerifyKit 遗留问题清单

> 最后更新: 2026-12-01
> 版本: v0.5 — 网红广告匹配平台 + 中英文切换

---

## ✅ 已完成

- [x] AI 产品验证系统（5维度评分）
- [x] 数据飞轮 + 产品飞轮 + 用户飞轮
- [x] UI 商业化重构（参考 Evaly.ai）
- [x] 移动端响应式布局
- [x] 中英文切换（LanguageContext + i18n）
- [x] 网红广告匹配平台
  - [x] /influencers 网红匹配中心
  - [x] /influencers/register 网红入驻申请
  - [x] /influencers/marketplace 网红市场
  - [x] /dashboard/campaign 发布产品匹配网红
  - [x] 网红匹配引擎（5维度评分）
  - [x] 多平台支持（TikTok/Instagram/YouTube/小红书）
- [x] 代码提交 GitHub（8次提交）
- [x] Build 通过 — 28 pages, 0 errors

---

## 🔴 P0 — 紧急问题

### 1. GitHub Push 需要 Token
- **问题**: push 到 github.com/jihongjun365/ai.git 需要 Personal Access Token
- **状态**: 等待用户提供 token
- **代码已在本地 commit**: `33cd198`

### 2. 数据抓取未接入真实 API
- **问题**: Amazon/TikTok scraper 使用 mock 数据，需要 Apify Token
- **文件**: `src/lib/scraper/real-scraper.ts`
- **需要**: APIFY_API_TOKEN 环境变量
- **影响**: 无法获取真实产品数据

### 3. 认证系统未完整
- **问题**: 登录/注册是 mock 实现，没有真实数据库
- **需要**: 
  - 接入 Supabase/PostgreSQL
  - 实现 JWT/OAuth
  - Google/Facebook OAuth 还是 placeholder
- **文件**: `src/lib/auth/service.ts`, `src/context/AuthContext.tsx`

---

## 🟡 P1 — 重要功能

### 4. 网红数据抓取系统
- **问题**: 需要真实抓取网红数据（粉丝数、互动率、内容分析）
- **方案**: 
  - 接入 Apify TikTok/Instagram/YouTube scraper actors
  - 或使用平台官方 API（TikTok for Business, Instagram Graph API）
- **优先级**: 高 — 这是核心商业功能

### 5. 网红匹配算法优化
- **问题**: 当前基于静态数据，需要动态分析
- **需要**:
  - 实时互动率计算
  - 内容质量评分
  - 历史带货效果追踪
  - 受众画像匹配
- **文件**: `src/lib/influencer/matching-engine.ts`

### 6. 联盟/佣金结算系统
- **问题**: 18% 平台抽成的结算流程未实现
- **需要**:
  - Stripe Connect 或类似支付系统
  - 网红提现功能
  - 卖家充值/扣款
  - 对账和报表

### 7. Dashboard 侧边栏移动端适配
- **问题**: DashboardLayout.tsx 侧边栏在移动端需要折叠/汉堡菜单
- **状态**: 桌面端正常，移动端体验不佳

---

## 🟢 P2 — 改善优化

### 8. 网红详情页
- **问题**: 点击"查看详情"没有详情页
- **需要**: `/influencers/[id]` 页面
- **内容**: 完整数据分析、作品集、历史合作、粉丝画像

### 9. 卖家 Campaign 管理
- **问题**: 发布产品后没有管理页面
- **需要**: `/dashboard/campaigns` 管理所有发布的产品和匹配进度

### 10. 网红 Dashboard
- **问题**: 网红入驻后没有自己的管理面板
- **需要**: `/influencer/dashboard` 
- **功能**: 查看合作邀请、收入统计、内容提交

### 11. SEO 优化
- **问题**: 缺少 meta tags, sitemap, robots.txt
- **需要**: next-sitemap, 动态 meta, Open Graph tags

### 12. 错误处理和监控
- **问题**: 没有 Sentry 或类似错误监控
- **需要**: @sentry/nextjs 集成

### 13. Google Analytics
- **问题**: 没有用户行为分析
- **需要**: GA4 或 Plausible/PostHog

---

## 🔵 P3 — 未来规划

### 14. 网红个人品牌页面
- 每个网红有公开的品牌页面
- 展示数据、作品、合作案例
- 可分享给品牌方

### 15. 实时聊天系统
- 卖家和网红可以直接沟通
- WebSocket 实时消息
- 文件/图片分享

### 16. AI 内容生成
- 帮网红生成推广脚本
- 帮卖家生成产品描述
- AI 生成短视频脚本

### 17. 多语言支持
- 当前：中文 + 英文
- 未来：日文、韩文、西班牙文、葡萄牙文

### 18. 移动端 App
- React Native / Flutter
- 推送通知
- 离线使用

---

## 📊 技术债务

### 数据库
- [ ] 从 localStorage 迁移到真实数据库
- [ ] 设计完整的数据库 schema
- [ ] 数据迁移脚本

### 安全性
- [ ] API 路由需要认证中间件
- [ ] Rate limiting
- [ ] CORS 配置
- [ ] Input validation/sanitization

### 性能
- [ ] 图片 CDN（网红头像）
- [ ] 数据缓存策略
- [ ] Lazy loading 优化
- [ ] Bundle size 分析

### 测试
- [ ] 单元测试（Jest）
- [ ] 集成测试
- [ ] E2E 测试（Playwright/Cypress）
- [ ] 匹配算法测试

---

## 📝 已知 Bug

1. DashboardLayout 侧边栏 flywheel 导航可能显示不全
2. 移动端某些页面字体偏小
3. mock 数据在不同页面可能不一致

---

## 🚀 部署检查清单

- [ ] 配置环境变量（APIFY_TOKEN, DATABASE_URL, JWT_SECRET）
- [ ] 配置 Vercel/生产环境
- [ ] 配置自定义域名
- [ ] SSL 证书
- [ ] 监控告警
- [ ] 备份策略
- [ ] CDN 配置

---

## 💡 产品方向备忘

### 核心商业模式
```
卖家发布产品 → AI 匹配 KOC 网红 → 网红创作推广 → 按效果付费
                                                        ↓
                                              平台抽成 18%
```

### 数据飞轮
```
更多卖家 → 更多合作数据 → 更好的匹配算法 → 更高的转化率 → 吸引更多卖家
```

### 竞争壁垒
1. **数据壁垒**: 真实的合作效果数据（互动率、转化率、ROI）
2. **网络效应**: 卖家和网红双边增长
3. **算法优势**: 基于真实效果的匹配算法
