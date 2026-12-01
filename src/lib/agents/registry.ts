// Public capability metadata. No model SDK, credentials or validation runtime in the client bundle.
export const AGENTS = [
  { id:'planner', name:'任务规划', purpose:'明确目标、研究边界和停止条件', model:true },
  { id:'market', name:'市场研究', purpose:'调用市场搜索工具，提取带来源的竞争与需求证据', model:true },
  { id:'audience', name:'用户洞察', purpose:'区分真实评论证据与待验证的用户痛点假设', model:true },
  { id:'economics', name:'商业测算', purpose:'按整数美分计算单件利润、盈亏平衡广告成本', model:false },
  { id:'creator', name:'创作者策略', purpose:'从真实注册账号中制定选择标准；不编造粉丝数', model:true },
  { id:'brief', name:'内容实验', purpose:'生成可人工编辑的内容测试和验收建议', model:true },
  { id:'retrospective', name:'合作复盘', purpose:'读取当前卖家的真实合作数据，区分交付与销售验证', model:false },
  { id:'review', name:'证据审核', purpose:'检查引用、证据覆盖与来源边界，不伪装成事实核验', model:false },
] as const;
