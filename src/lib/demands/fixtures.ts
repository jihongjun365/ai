// ============================================================
// 演示模式夹具：全部为明确的模拟数据（example.com 占位），
// 不是真实市场需求证据。live 模式才调用 agent-reach 渠道。
// ============================================================

import type { DemandItemData, DemandReport, ResearchAngles, WorkerNotes } from './types';

export function demoItems(topic: string): DemandItemData[] {
  const base = [
    {
      channel: 'v2ex' as const,
      title: `【求推荐】有没有把「${topic}」做成小工具的接单渠道？`,
      excerpt: `想业余时间接点与${topic}相关的外包单，主流平台抽成太高，有没有独立开发者常用的接单途径？预算敏感，愿意为能稳定派单的工具付费。`,
      author: 'demo_user',
    },
    {
      channel: 'web' as const,
      title: `中小企业求购：${topic}一站式管理工具（预算 ¥3000/月）`,
      excerpt: `我们在找一个覆盖${topic}全流程的工具，现有竞品功能割裂且按席位收费太贵。只要有基础功能 + 数据导出就愿意签约，希望本周内看到演示。`,
      author: 'demo_buyer',
    },
    {
      channel: 'github' as const,
      title: `awesome-${topic.toLowerCase().replace(/\s+/g, '-')}: 收录了 120+ 现有方案`,
      excerpt: `社区维护的${topic}相关项目清单，包含开源实现、商业产品与教程。最近一个月新增 18 个条目，说明该方向供给增长很快，新进入者需要差异化。`,
      author: 'demo-maintainer',
    },
    {
      channel: 'bilibili' as const,
      title: `【副业实测】用${topic}做自动化接单，第 30 天收入复盘`,
      excerpt: `分享我用${topic}工具接单的一个月过程：前两周几乎没有单，找到细分场景后才稳定。评论区多人询问教程与工具地址，存在付费意愿信号。`,
      author: 'UP主演示',
    },
    {
      channel: 'youtube' as const,
      title: `How I'd start a ${topic} side business in 2026 (realistic budget)`,
      excerpt: `Breakdown of startup costs, first clients and pricing for a ${topic}-based service business. Viewers ask for a template and a client-facing dashboard in the comments.`,
      author: 'demo-channel',
    },
    {
      channel: 'web' as const,
      title: `急求：能按次计费的${topic} API，现有服务不稳定`,
      excerpt: `目前每月在不稳定的服务上浪费大量时间，急寻按调用次数计费、有 SLA 的替代方案。预算 ¥5000 起，可先签年费。`,
      author: 'demo_ops',
    },
    {
      channel: 'v2ex' as const,
      title: `讨论：${topic}方向还有红利吗？（附竞品清单）`,
      excerpt: `列出我观察到的 9 个同类产品，多数已开源或打价格战。想听真实从业者判断：现在入场是红海还是仍有细分机会？`,
      author: 'demo_dev',
    },
    {
      channel: 'github' as const,
      title: `issue #427: Feature request — ${topic} client portal`,
      excerpt: `Multiple paying users asked for a white-label client portal with usage-based billing. Maintainer replied that it needs funding before implementation.`,
      author: 'demo-reporter',
    },
  ];
  return base.map((b, i) => ({
    ...b,
    url: `https://example.com/demo/${i + 1}`,
    published_at: new Date(Date.now() - (i + 1) * 6 * 86400000).toISOString().slice(0, 10),
    kind: 'demo' as const,
  }));
}

export function demoAngles(topic: string, demandTitle: string): ResearchAngles {
  return {
    angles: [
      { title: '需求真伪与付费信号', question: `「${demandTitle}」背后的真实付费信号有哪些？谁在付钱、愿意付多少？` },
      { title: '现有供给与竞争格局', question: `围绕「${topic}」已有哪些竞品/开源方案？价格与差距如何？` },
      { title: '最小可行产品范围', question: `验证这个需求的 MVP 应该包含什么、明确不包含什么？` },
      { title: '变现路径与风险', question: `可行的定价与变现模式是什么？主要合规、执行与竞争风险有哪些？` },
    ],
  };
}

export function demoWorkerNotes(angle: string): WorkerNotes {
  return {
    summary: `演示模式研究笔记（未调用真实模型或搜索）：针对「${angle}」展示了研究员的输出结构——先给结论，再列证据要点，最后标注缺口。`,
    key_points: [
      '演示要点一：需求存在付费表述，但样本量不足，需要真实渠道数据复核',
      '演示要点二：竞品信息为占位内容，不能作为市场证据',
      '演示要点三：MVP 建议先覆盖单一场景，人工交付验证后再自动化',
      '演示要点四：变现与风险条目需人工补充真实数据',
    ],
  };
}

export function demoReport(topic: string, demandTitle: string, hasRealEvidence: boolean): DemandReport {
  return {
    headline: `【演示】关于「${demandTitle}」的项目方案（模拟研究，未调用模型）`,
    summary: `演示模式的 Agent Researcher 研究报告：围绕主题「${topic}」展示了 planner → 并行 workers → synthesizer 的完整输出结构。${hasRealEvidence ? '' : '当前没有真实搜索证据，以下全部结论均为演示占位，不能作为投资或投入依据。'}真实模式需配置服务端模型，并通过 agent-reach 渠道采集证据。`,
    claims: [
      { statement: '演示声明：该需求在多个渠道出现付费表述（占位数据，非真实采集）。', source_ids: [] },
      { statement: '演示声明：竞品密度需要以真实搜索结果复核后才能下结论。', source_ids: [] },
    ],
    plan: {
      mvp: '演示 MVP 范围：单场景工具 + 人工后台 + 一次性收费落地页；明确不做多租户、不做移动端。真实方案需按评分最高的需求信号裁剪。',
      milestones: [
        '第 1 周：用 5 个真实访谈验证付费意愿，确认痛点表述',
        '第 2–3 周：交付可演示的 MVP（核心流程 ≤3 步）',
        '第 4 周：小流量落地页 + 定价 A/B，观察注册与付费转化',
        '第 5–8 周：根据反馈决定加码、转型或停止',
      ],
      monetization: [
        '演示建议：先买断制/月费二选一做付费实验，不同时上架过多套餐',
        '演示建议：以按次计费 API 或订阅看板两种形态验证客单价',
      ],
      risks: [
        '演示风险：证据全部为占位内容，真实竞争格局未知',
        '演示风险：需求强度依赖单一渠道样本，存在幸存者偏差',
        '人工未复核前，不应据此投入预算或对外承诺收益',
      ],
    },
    gaps: [
      '演示模式：没有真实搜索证据，市场结论不成立',
      '未做用户访谈与付费转化验证',
      '未核验竞品定价与条款',
    ],
  };
}
