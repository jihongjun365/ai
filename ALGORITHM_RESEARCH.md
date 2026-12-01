# VerifyKit 后端算法调研报告

## 一、核心问题

**用户最关心的 3 个问题：**
1. 这个产品有没有销量？
2. 市场价值怎么样？
3. 卖给谁？怎么卖？

## 二、GitHub 调研结果

### 1. 数据抓取方案

#### Amazon 数据抓取
**项目**: `omkarcloud/amazon-scraper` (283 stars)
- ✅ 免费开源
- ✅ 支持 23 个站点
- ✅ 21 个 API 端点
- ✅ 返回结构化 JSON

**核心功能**:
```python
# 产品详情（价格、销量、评分、评论数）
GET /products/details?product=B07QSFHT27

# 畅销榜（BSR 排名）
GET /best-sellers?category=electronics&page=1

# 评论分析
GET /products/reviews?product=B07QSFHT27

# 竞品分析
GET /search?q=portable+blender&sort=best_sellers
```

**返回数据**:
- 价格（当前价、原价、折扣）
- BSR 排名（Best Sellers Rank）
- 评分（1-5 星）
- 评论数
- 销量估算（基于 BSR）
- 卖家信息

#### TikTok Shop 数据抓取
**项目**: `PRO100CHOK/tiktok-shop-product-scraper-python`
**项目**: `tianjiehu2-beep/tiktok-shop-analytics` (完整选品系统)

**核心功能**:
```python
# 关键词搜索产品
scrape(search="portable blender", sort="best_sellers")

# 获取产品详情
get_product_detail(product_id="xxx")

# 销量趋势
get_sales_trend(product_id="xxx", days=30)

# 达人带货数据
get_influencer_data(product_id="xxx")
```

**返回数据**:
- 销量（已销售件数）
- 价格（原价、折扣价）
- 评分
- 视频播放量
- 达人带货 GMV
- 佣金率

### 2. 市场分析算法

#### 产品评分模型（5 维度加权）
**项目**: `xswlhhh23-source/ecommerce-product-research`

```python
def calculate_product_score(product):
    """
    产品机会评分（0-100）
    """
    score = (
        contribution_margin_score * 0.30 +      # 利润率（30%权重）
        demand_score * 0.25 +                   # 需求量（25%权重）
        competition_score * 0.20 +              # 竞争度（20%权重）
        shipping_score * 0.15 +                 # 物流难度（15%权重）
        return_risk_score * 0.10                # 退货风险（10%权重）
    )
    return score
```

**各维度计算方法**:

**利润率评分**:
```python
def calc_margin_score(selling_price, cost_price, platform_fee=0.15, shipping_cost=5):
    """
    净利润率 = (售价 - 成本 - 平台费 - 运费) / 售价
    """
    net_profit = selling_price - cost_price - (selling_price * platform_fee) - shipping_cost
    margin_rate = net_profit / selling_price
    
    if margin_rate >= 0.40:
        return 100  # 优秀
    elif margin_rate >= 0.30:
        return 80   # 良好
    elif margin_rate >= 0.20:
        return 60   # 一般
    elif margin_rate >= 0.10:
        return 40   # 较差
    else:
        return 20   # 危险
```

**需求量评分**:
```python
def calc_demand_score(monthly_sales, review_count):
    """
    基于月销量和评论数估算需求
    """
    # 月销量 > 1000 件
    if monthly_sales >= 1000:
        sales_score = 100
    elif monthly_sales >= 500:
        sales_score = 80
    elif monthly_sales >= 200:
        sales_score = 60
    elif monthly_sales >= 50:
        sales_score = 40
    else:
        sales_score = 20
    
    # 评论数 > 500 条（约等于销量 5-10 倍）
    if review_count >= 500:
        review_score = 100
    elif review_count >= 200:
        review_score = 80
    elif review_count >= 50:
        review_score = 60
    else:
        review_score = 40
    
    return (sales_score + review_score) / 2
```

**竞争度评分**:
```python
def calc_competition_score(competitor_count, avg_rating, review_count):
    """
    竞争越少、评分越低，机会越大
    """
    # 竞品数量（越少越好）
    if competitor_count < 10:
        count_score = 100
    elif competitor_count < 50:
        count_score = 80
    elif competitor_count < 200:
        count_score = 60
    else:
        count_score = 20
    
    # 平均评分（越低越好，说明有机会改进）
    if avg_rating < 3.5:
        rating_score = 100  # 大量改进空间
    elif avg_rating < 4.0:
        rating_score = 80
    elif avg_rating < 4.5:
        rating_score = 60
    else:
        rating_score = 20   # 市场成熟，难以突破
    
    return (count_score + rating_score) / 2
```

### 3. 销量预测模型

**基于 BSR（Best Sellers Rank）的销量估算**:

```python
def estimate_daily_sales(bsr, category):
    """
    根据 BSR 排名估算日销量
    数据来源：Amazon 历史数据分析
    """
    # 不同类目的 BSR-销量映射表
    sales_map = {
        'electronics': {
            (1, 10): 500,      # BSR 1-10: 日销 500+
            (11, 50): 200,
            (51, 100): 100,
            (101, 500): 50,
            (501, 1000): 20,
            (1001, 5000): 10,
            (5001, 10000): 5,
            (10001, 50000): 2,
            (50001, float('inf')): 1
        },
        'home_kitchen': {
            (1, 10): 300,
            (11, 50): 150,
            (51, 100): 80,
            (101, 500): 40,
            (501, 1000): 15,
            (1001, 5000): 8,
            (5001, 10000): 3,
            (10001, 50000): 1,
            (50001, float('inf')): 0.5
        },
        # ... 其他类目
    }
    
    category_map = sales_map.get(category, sales_map['electronics'])
    
    for (min_bsr, max_bsr), daily_sales in category_map.items():
        if min_bsr <= bsr <= max_bsr:
            return daily_sales
    
    return 1  # 默认最低销量
```

### 4. 目标用户匹配

**用户画像分析**:
```python
def analyze_target_audience(product_data):
    """
    分析产品适合卖给谁
    """
    audience = {
        'age_range': '',
        'gender': '',
        'interests': [],
        'income_level': '',
        'location': []
    }
    
    # 基于评论分析用户画像
    reviews = product_data.get('reviews', [])
    
    # 年龄分布
    age_keywords = {
        '20-30': ['student', 'college', 'young', '20s'],
        '30-40': ['mom', 'parent', 'family', '30s'],
        '40-50': ['middle-aged', '40s', 'professional'],
        '50+': ['senior', 'retired', '50s', '60s']
    }
    
    # 性别偏好
    male_keywords = ['man', 'male', 'he', 'him']
    female_keywords = ['woman', 'female', 'she', 'her', 'mom']
    
    # 兴趣标签
    interest_keywords = {
        'fitness': ['gym', 'workout', 'exercise', 'fitness'],
        'cooking': ['kitchen', 'cooking', 'chef', 'recipe'],
        'tech': ['gadget', 'tech', 'electronic', 'smart'],
        'travel': ['travel', 'trip', 'portable', 'outdoor']
    }
    
    # 分析评论文本
    for review in reviews:
        text = review.get('text', '').lower()
        
        # 年龄
        for age, keywords in age_keywords.items():
            if any(kw in text for kw in keywords):
                audience['age_range'] = age
                break
        
        # 性别
        if any(kw in text for kw in male_keywords):
            audience['gender'] = 'male'
        elif any(kw in text for kw in female_keywords):
            audience['gender'] = 'female'
        
        # 兴趣
        for interest, keywords in interest_keywords.items():
            if any(kw in text for kw in keywords):
                audience['interests'].append(interest)
    
    # 收入水平（基于价格）
    price = product_data.get('price', 0)
    if price > 100:
        audience['income_level'] = 'high'
    elif price > 50:
        audience['income_level'] = 'medium'
    else:
        audience['income_level'] = 'low'
    
    return audience
```

### 5. 推广渠道推荐

```python
def recommend_marketing_channels(product_data, audience):
    """
    根据产品和用户画像推荐推广渠道
    """
    channels = []
    score = {}
    
    price = product_data.get('price', 0)
    category = product_data.get('category', '')
    visual_appeal = product_data.get('visual_appeal', False)  # 是否有视觉吸引力
    
    # TikTok（适合视觉化、低价、年轻用户）
    if price < 50 and visual_appeal:
        score['tiktok'] = 90
    elif audience.get('age_range') in ['20-30', '30-40']:
        score['tiktok'] = 70
    
    # Facebook/Instagram（适合 30-50 岁、中等价格）
    if audience.get('age_range') in ['30-40', '40-50']:
        score['facebook'] = 85
        score['instagram'] = 80
    
    # Google Ads（适合高客单价、搜索型产品）
    if price > 100:
        score['google'] = 90
    elif 'tech' in product_data.get('interests', []):
        score['google'] = 75
    
    # 网红带货（适合时尚、美妆、生活方式）
    if category in ['fashion', 'beauty', 'lifestyle']:
        score['influencer'] = 95
    
    # Amazon PPC（如果已经在 Amazon 销售）
    if product_data.get('platform') == 'amazon':
        score['amazon_ppc'] = 85
    
    # 排序推荐
    sorted_channels = sorted(score.items(), key=lambda x: x[1], reverse=True)
    return sorted_channels[:3]  # 返回前 3 个推荐渠道
```

## 三、VerifyKit 算法架构设计

### 数据流架构

```
用户输入产品信息
    ↓
1. 数据抓取层（Scraper Layer）
   - Amazon Scraper API
   - TikTok Shop Scraper API
   - 1688/阿里 Scraper（成本价）
    ↓
2. 数据分析层（Analysis Layer）
   - 销量估算（BSR → 销量）
   - 利润率计算
   - 竞争度分析
   - 趋势分析
    ↓
3. AI 评分层（Scoring Layer）
   - 5 维度加权评分
   - GO/FIX/KILL 判定
   - 风险预警
    ↓
4. 用户匹配层（Matching Layer）
   - 目标用户画像
   - 推广渠道推荐
   - 网红匹配
    ↓
5. 报告生成层（Report Layer）
   - 完整分析报告
   - 行动建议
   - ROI 预测
```

### 技术栈选择

**数据抓取**:
- Amazon: `omkarcloud/amazon-scraper` (Python)
- TikTok: `PRO100CHOK/tiktok-shop-product-scraper-python`
- 封装为 REST API 供前端调用

**AI 评分**:
- 使用 OpenAI GPT-4 分析评论文本
- 自定义评分算法（基于上面调研的模型）
- 机器学习预测销量趋势

**数据库**:
- PostgreSQL（存储产品数据、评分结果）
- Redis（缓存抓取结果，减少 API 调用）

## 四、实施计划

### Phase 1: 基础数据抓取（1-2 周）
- [ ] 部署 Amazon Scraper API
- [ ] 部署 TikTok Shop Scraper API
- [ ] 封装为统一的数据接口
- [ ] 实现中英文切换

### Phase 2: 评分算法实现（1 周）
- [ ] 实现 5 维度评分模型
- [ ] 实现销量预测算法
- [ ] 实现竞争度分析
- [ ] 实现利润率计算

### Phase 3: AI 分析增强（1 周）
- [ ] 接入 GPT-4 分析评论
- [ ] 生成产品优缺点总结
- [ ] 预测市场趋势
- [ ] 风险预警系统

### Phase 4: 用户匹配系统（1 周）
- [ ] 目标用户画像分析
- [ ] 推广渠道推荐
- [ ] 网红匹配算法
- [ ] 个性化营销建议

### Phase 5: 完整报告生成（3 天）
- [ ] 可视化报告模板
- [ ] 数据图表生成
- [ ] PDF 导出功能
- [ ] 邮件通知

## 五、核心指标

### 用户最关心的 5 个数据

1. **月销量估算** - 这个产品一个月能卖多少件？
2. **净利润率** - 扣除所有成本后能赚多少钱？
3. **竞争度评分** - 有多少竞品？好不好做？
4. **目标用户** - 卖给谁？什么年龄、性别、兴趣？
5. **推广渠道** - 怎么卖？用 TikTok、Facebook 还是网红？

### GO/FIX/KILL 判定标准

**GO（可以卖）**:
- 评分 >= 70
- 月销量 > 300 件
- 净利润率 > 25%
- 竞品数量 < 100
- BSR < 1000

**FIX（需要改进）**:
- 评分 50-70
- 月销量 100-300 件
- 净利润率 15-25%
- 竞品数量 100-300
- 有改进空间

**KILL（不要卖）**:
- 评分 < 50
- 月销量 < 100 件
- 净利润率 < 15%
- 竞品数量 > 300
- 市场饱和

## 六、API 接口设计

### 1. 产品分析接口

```typescript
POST /api/analyze
{
  "product_name": "Portable Blender",
  "amazon_url": "https://www.amazon.com/dp/B07QSFHT27",
  "selling_price": 29.99,
  "cost_price": 8.50,
  "platform": "amazon"
}

Response:
{
  "verdict": "GO",
  "score": 78,
  "metrics": {
    "estimated_monthly_sales": 450,
    "net_margin": 32.5,
    "competition_level": "medium",
    "bsr_rank": 850
  },
  "audience": {
    "age_range": "25-40",
    "gender": "female",
    "interests": ["cooking", "fitness"]
  },
  "recommendations": [
    "在 TikTok 上做视频推广",
    "联系厨房类网红带货",
    "强调便携性和易用性"
  ],
  "risks": [
    "竞品数量较多（87个）",
    "退货率可能较高（15%）"
  ]
}
```

### 2. 市场趋势接口

```typescript
GET /api/trends?category=kitchen&page=1

Response:
{
  "trending_products": [
    {
      "name": "Portable Blender",
      "trend_score": 85,
      "sales_growth": "+120%",
      "market_size": "$2.3M/month"
    }
  ]
}
```

## 七、成本估算

### API 调用成本

- **Amazon Scraper**: $0.001/请求（自建）或 $0.01/请求（第三方 API）
- **TikTok Scraper**: $0.002/请求（Apify）
- **OpenAI GPT-4**: $0.03/1K tokens（评论分析）
- **数据库**: $50/月（PostgreSQL）
- **缓存**: $20/月（Redis）

### 单次分析成本

```
数据抓取: $0.05（5 个 API 调用）
AI 分析: $0.02（2K tokens）
总计: $0.07/次分析
```

### 定价策略

- **免费用户**: 3 次分析/月（成本 $0.21）
- **付费用户**: $29/月，50 次分析（成本 $3.50，毛利 88%）
- **Pro 用户**: $99/月，200 次分析（成本 $14，毛利 86%）

## 八、下一步行动

### 立即实施（本周）
1. ✅ 实现中英文切换
2. ✅ 部署 Amazon Scraper API
3. ✅ 封装统一数据接口
4. ✅ 实现基础评分算法

### 短期目标（1 个月）
1. ✅ 接入 TikTok Shop 数据
2. ✅ 实现完整评分系统
3. ✅ 用户画像分析
4. ✅ 推广渠道推荐

### 中期目标（3 个月）
1. ✅ 机器学习预测模型
2. ✅ 趋势分析系统
3. ✅ 网红匹配算法
4. ✅ 自动化报告生成
