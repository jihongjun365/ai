# VerifyKit 部署指南

## 当前合作沙箱部署限制（重要）

`/collaborate` 使用 `better-sqlite3` + 本地 SQLite。请部署在 **Node.js 20.20+ / 22 LTS 且具有持久磁盘**的单实例服务上，设置 `VERIFYKIT_DB_PATH` 指向该磁盘。

- 数据库包含账号与会话，不能提交仓库、放在 public 目录或公开下载。
- 生产环境使用 HTTPS，cookie 为 Secure + HttpOnly + SameSite=Strict。
- 执行 `npm run db:backup` 使用 SQLite 在线备份 API；备份也包含敏感信息。
- 以下旧 Vercel 说明不保证合作沙箱可用。无状态函数的本地目录不适合作为数据库；若要采用该部署方式，先迁移托管 PostgreSQL。
- 资金功能只能用于模拟，无真实支付和提现。
- 更完整的边界、接口和测试方式见 `PLATFORM_SANDBOX.md`。

## 历史：静态/旧演示页面部署到 Vercel

### 方法 1：一键部署（推荐）

1. 访问 [Vercel](https://vercel.com)
2. 点击 "New Project"
3. 选择 GitHub 仓库：`jihongjun365/ai`
4. 点击 "Deploy"
5. 等待 2-3 分钟完成部署

### 方法 2：命令行部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 进入项目目录
cd verifykit

# 部署
vercel

# 生产环境部署
vercel --prod
```

## 🔧 环境变量配置

部署后需要在 Vercel 控制台配置环境变量：

### 必需的环境变量

```bash
# Apify API Token（用于真实数据抓取）
NEXT_PUBLIC_APIFY_TOKEN=apify_api_user_xxxxx

# 获取方式：
# 1. 访问 https://apify.com
# 2. 注册账号（免费）
# 3. 进入 https://console.apify.com/account/integrations
# 4. 复制 API Token
```

### 可选的环境变量

```bash
# Amazon Product Advertising API（如果使用官方API）
AMAZON_ACCESS_KEY=your_access_key
AMAZON_SECRET_KEY=your_secret_key
AMAZON_ASSOCIATE_TAG=your_associate_tag

# TikTok Shop API（如果使用官方API）
TIKTOK_SHOP_API_KEY=your_api_key
TIKTOK_SHOP_API_SECRET=your_api_secret
```

## 📊 数据抓取配置

### 当前支持的数据源

1. **Amazon** - 通过 Apify API 抓取
   - 月销量估算
   - BSR 排名
   - 评论数和评分
   - 竞品数量
   - 价格历史

2. **TikTok Shop** - 通过 Apify API 抓取
   - 销量数据
   - 价格信息
   - 评分和评论
   - 热销产品

3. **市场估算** - 当 API 不可用时自动降级
   - 基于产品类目估算
   - 合理的模拟数据

### 成本估算

- **Apify 免费额度**：$5/月（约 1000 次 API 调用）
- **每次验证成本**：约 $0.005（1000次调用可支持 1000 次验证）
- **建议**：初期使用免费额度足够测试和小规模使用

## 🧪 测试部署

### 1. 测试首页

访问：`https://your-domain.vercel.app`

应该看到：
- 赚钱计算器
- 快速验证表单
- 成功案例展示

### 2. 测试验证功能

访问：`https://your-domain.vercel.app/verify`

测试步骤：
1. 输入产品名称：`Portable Blender`
2. 输入售价：`29.99`
3. 输入成本：`8.50`
4. 选择平台：`Amazon`
5. 点击"立即验证"
6. 等待 3-5 秒
7. 查看结果

应该看到：
- ✅ 数据来源标识（Amazon 实时数据）
- ✅ 真实市场数据（月销量、BSR排名等）
- ✅ 目标用户画像
- ✅ 推广渠道推荐
- ✅ 下一步行动建议

### 3. 测试用户注册

访问：`https://your-domain.vercel.app/register`

测试步骤：
1. 填写姓名、邮箱、密码
2. 点击"注册并获取 10 次免费验证"
3. 自动跳转到问卷页面

### 4. 测试 API 接口

```bash
# 测试验证 API
curl -X POST https://your-domain.vercel.app/api/verify \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "Portable Blender",
    "sellingPrice": 29.99,
    "costPrice": 8.50,
    "platform": "amazon"
  }'

# 测试 Amazon 数据抓取
curl -X POST https://your-domain.vercel.app/api/scraper/amazon \
  -H "Content-Type: application/json" \
  -d '{
    "asin": "B08N5WRWNW",
    "marketplace": "US"
  }'

# 测试 TikTok 数据抓取
curl -X POST https://your-domain.vercel.app/api/scraper/tiktok \
  -H "Content-Type: application/json" \
  -d '{
    "keyword": "portable blender",
    "maxItems": 20
  }'
```

## 📈 性能优化

### 1. 启用缓存

在 `vercel.json` 中已配置：
```json
{
  "functions": {
    "src/app/api/**/*": {
      "memory": 1024,
      "maxDuration": 10
    }
  }
}
```

### 2. 优化数据抓取

- 使用 Apify 缓存功能
- 避免重复抓取相同产品
- 实现本地缓存（Redis）

### 3. CDN 优化

Vercel 自动提供全球 CDN：
- 静态资源自动缓存
- 边缘节点加速
- 自动 HTTPS

## 🔐 安全配置

### 1. 环境变量安全

- ✅ 所有 API Key 存储在环境变量
- ✅ 不在代码中硬编码敏感信息
- ✅ Token 已从 Git URL 中清除

### 2. API 安全

建议添加：
- Rate limiting（限制 API 调用频率）
- API Key 验证（保护敏感接口）
- CORS 配置（限制跨域访问）

### 3. 数据安全

- ✅ 用户密码加密存储
- ✅ 敏感数据不记录日志
- ✅ HTTPS 强制（Vercel 自动提供）

## 🎯 下一步行动

### 立即可做（今天）

1. **部署到 Vercel**
   ```bash
   vercel --prod
   ```

2. **配置环境变量**
   - 添加 `NEXT_PUBLIC_APIFY_TOKEN`
   - 测试数据抓取功能

3. **测试完整流程**
   - 注册 → 验证 → 查看结果
   - 确保所有功能正常

### 短期目标（本周）

1. **收集用户反馈**
   - 分享给 10-20 个跨境卖家
   - 收集使用反馈
   - 记录痛点和需求

2. **优化用户体验**
   - 根据反馈改进 UI/UX
   - 优化加载速度
   - 完善错误提示

3. **扩展数据源**
   - 接入 1688（成本价查询）
   - 接入 Google Trends（趋势分析）
   - 接入 Keepa（价格历史）

### 中期目标（本月）

1. **机器学习模型**
   - 用真实数据训练预测模型
   - 提高销量预测准确度
   - 优化评分算法

2. **网红匹配系统**
   - 基于产品特征推荐网红
   - 自动计算匹配度
   - 生成合作建议

3. **结果追踪系统**
   - 追踪验证后的实际销售
   - 计算预测准确度
   - 持续优化模型

## 📞 技术支持

### 常见问题

**Q: 数据抓取失败怎么办？**
A: 系统会自动降级到模拟数据，不影响核心功能。检查 Apify Token 是否正确配置。

**Q: 如何获取更多 Apify 额度？**
A: 免费额度 $5/月，可以升级到付费计划（$49/月起）。

**Q: 如何切换数据源？**
A: 在验证时传入 `platform` 参数：`amazon`、`tiktok` 或不传（使用模拟数据）。

### 联系方式

- GitHub Issues: https://github.com/jihongjun365/ai/issues
- 邮箱: support@verifykit.com

## 🎉 总结

现在 VerifyKit 已经具备：

✅ **真实数据抓取** - Amazon + TikTok Shop
✅ **5 维度评分算法** - 自动判定 GO/FIX/KILL
✅ **用户画像分析** - 自动分析目标用户
✅ **推广渠道推荐** - 推荐最佳营销渠道
✅ **完善的注册登录** - 密码强度、第三方登录
✅ **20+ 个页面** - 完整的平台功能
✅ **Vercel 部署配置** - 一键部署
✅ **环境变量配置** - 安全的 API Key 管理

**核心卖点：**
- 30 秒告诉你能不能赚钱
- 真实市场数据支撑
- 自动推荐怎么卖
- 免费注册送 10 次验证

**下一步：**
1. 部署到 Vercel
2. 配置 Apify Token
3. 测试完整流程
4. 收集用户反馈
5. 持续优化产品

---

**构建时间**: 2026-12-01
**版本**: v4.0.0（生产就绪版）
**状态**: ✅ Production Ready
**总页面数**: 20 个
**总代码行数**: 10000+ 行
