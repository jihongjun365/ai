# VerifyKit Demand Lab — 赚钱需求采集 → 评分 → 项目方案

日期：2026-12-21 · 入口 `/agents`（“💰 需求采集 → 评分 → 项目方案”标签）

## 这是什么

一条从“找需求”到“看项目怎么做”的受控工作流：

1. **采集需求**：通过 vendored 的 [Agent-Reach](third_party/Agent-Reach) CLI（MIT）并行搜索默认渠道——网页搜索、GitHub、V2EX 热门、B站、YouTube——把与主题相关的赚钱/需求信号归一化为需求条目。
2. **评分**：确定性规则引擎对每条需求按 7 个加权维度打分（0–100），给出 verdict（强推 / 可行 / 需改造 / 放弃）。
3. **项目方案**：Agent Researcher（按 asloth/agent-researcher 的 planner → 并行 workers → synthesizer 架构独立实现）对选中的需求做三阶段研究，产出带引用的结论和 MVP / 里程碑 / 变现 / 风险方案。

入口页的原有八步研究工作流不受影响，两个标签页并列。

## 体验方法

1. 打开 `/collaborate` 注册/登录服务端**卖家**账号。
2. 打开 `/agents`，切到“💰 需求采集 → 评分 → 项目方案”标签。
3. 填写主题、勾选渠道、选择模式（演示 / 真实采集），点“创建并采集”。
4. 点“② 一键评分”，查看排序后的分数、verdict 和可展开的评分明细。
5. 选中一条需求，选择研究模式（演示 / 真实模型），点“开始研究”。
6. 依次执行三个阶段：规划研究角度 → 并行研究员 → 综合报告；每阶段结果落库，刷新或切换需求后**自动恢复**继续，也可手动取消后重新开始。
7. 完成后阅读项目方案：带引用的结论、研究员笔记、MVP 范围、里程碑、变现路径、风险与证据缺口。

任务级取消：采集结果右上角“取消任务”会终止采集任务并释放正在执行的研究阶段；研究卡片上的“取消研究”把任务置为已取消，可“重新开始研究”。已完成的研究不可取消。

## 模式与诚实边界

- **演示模式**：不调用任何渠道、模型或搜索服务。条目、证据（example.com 占位）、研究笔记和报告都明确标记为演示，不能作为市场结论。
- **真实采集模式**：子进程调用 `agent-reach`，单渠道超时 15 秒；渠道级失败被逐条记录（例如沙箱网络拦截导致 `UPSTREAM_BROKEN`），不会伪装成功，也不会中断其它渠道。
- **真实研究模式**：需要服务端 `AGENT_API_KEY` / `AGENT_BASE_URL` / `AGENT_MODEL`（与既有 Agent Lab 相同）。研究检索走降级链：`agent-reach web search` → `github search`（完整查询）→ `github search`（宽泛主题查询）；一次搜索预算覆盖整条降级链。全部失败时错误写入 gaps，不编造证据。未配置模型时返回 503，不静默降级。
- **本地连通性验证**：没有模型凭据时可用 `node scripts/mock-model-server.mjs` 启动 OpenAI 兼容 mock 端点，把 `AGENT_BASE_URL` 指向它打通全链路；mock 输出的 headline/summary 明确标注“本地 mock”，不冒充真实研究结论。真实部署必须指向真实模型服务。
- **评分是启发式**：基于文本信号（需求/付费/变现/拥挤表述）、发布时间与渠道先验的加权规则，每个维度的依据都写在 notes 里，供人工复核与调权；不是市场真相，也不代表收益。
- **引用校验**：报告里的每个证据 ID 必须来自本任务实际采集的证据，捏造的 ID 会被拒绝保存；搜索失败会写进 gaps。

## 配置

```dotenv
# 可选：agent-reach 可执行文件路径（默认在 PATH 中找 agent-reach）
AGENT_REACH_BIN=
```

本地运行 vendored CLI：

```bash
python3 -m venv .venv-reach
.venv-reach/bin/pip install third_party/Agent-Reach
export AGENT_REACH_BIN=$PWD/.venv-reach/bin/agent-reach
```

Agent Researcher 真实模式复用 AGENT_LAB.md 中的模型环境变量。

## 代码位置

| 模块 | 文件 |
|---|---|
| 渠道采集 / CLI 桥 | `src/lib/demands/collector.ts`（spawn、JSON envelope 归一化、并行采集、web search） |
| 需求服务 | `src/lib/demands/service.ts`（配额、租约、三阶段推进、预算、引用校验） |
| 演示夹具 | `src/lib/demands/fixtures.ts` |
| 评分引擎 | `src/lib/scoring/demand.ts`（7 维加权 + verdict） |
| Agent Researcher | `src/lib/research/researcher.ts`（planner → workers → synthesizer，demo/live） |
| API | `/api/platform/demands*`（复用 HttpOnly 会话、角色、Origin 校验） |
| UI | `src/components/agents/DemandLab.tsx`，`/agents` 标签页 |
| 迁移 | `src/lib/demands/database.ts`（demand_runs / demand_items / demand_reports / demand_evidence，附加幂等） |

## 调用预算

- 每卖家每天最多 10 个采集任务（配额在采集前检查）。
- 每个研究任务最多 6 次模型调用（plan 1 + workers ≤4 + synthesize 1）、4 次搜索。
- 每阶段最长 55 秒、租约 90 秒、最多 3 次人工尝试；失败尝试也计入预算。
- 这是次数/时长上限，不是精确美元预算；模型供应商计费仍由部署者管理。

## 测试

`tests/demands.test.ts` 覆盖：评分确定性与 verdict 阈值、采集器归一化与渠道级错误聚合、检索降级链（web → github → 宽泛查询）、演示全链路（0 模型调用）、**真实模型链路**（进程内 OpenAI 兼容端点 + `SDKResearchModel`，校验调用预算与引用）、取消与重开、伪造引用拒绝、模型预算墙、归属隔离与日配额、路由契约（401 / Origin 403 / 演示创建 201）。

```bash
npm run check   # ESLint + TypeScript + 全部单元/接口测试（59 项）
```

## 后续优先级

渠道级去重与跨任务需求画像 → 评分维度人工调权界面 → 研究阶段的流式进度 → 真实渠道（需登录的小红书/Reddit/X）按需开启 → 真实供应商沙箱验收。不要把渠道数量当作竞争力指标。
