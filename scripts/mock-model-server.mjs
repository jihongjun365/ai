// 本地 OpenAI 兼容 mock 端点：用于在没有真实模型供应商凭据的环境里
// 打通 Agent Researcher 的 live 链路（planner → workers → synthesizer）。
// 输出的 headline/summary 会明确标注“本地 mock”，不冒充真实研究结论。
//
// 用法：
//   node scripts/mock-model-server.mjs [port]        # 默认 8787
//   AGENT_API_KEY=mock AGENT_BASE_URL=http://127.0.0.1:8787/v1 AGENT_MODEL=mock-model npm run start
//
// 真实部署请把 AGENT_BASE_URL 指向你自己的模型服务，不要使用本脚本。

import { createServer } from 'node:http';

const port = Number(process.argv[2] || process.env.MOCK_MODEL_PORT || 8787);

function buildResponse(messages) {
  const prompt = messages.map((m) => m.content || '').join('\n');
  let obj;
  if (prompt.includes('生成 1–4 个研究角度')) {
    obj = { angles: [{ title: '付费信号', question: '谁在付钱、愿意付多少？' }, { title: '竞争格局', question: '已有哪些方案，差距在哪？' }, { title: 'MVP 与变现', question: '最小可行范围与定价如何验证？' }] };
  } else if (prompt.includes('只负责角度')) {
    obj = { summary: '本地 mock 研究笔记（非真实模型输出）：展示了 worker 的结论—要点—缺口结构。', key_points: ['演示要点：存在付费表述，样本量待复核', '演示要点：竞品信息需要真实检索确认', '演示要点：MVP 应先覆盖单一场景', '演示要点：变现与风险需人工补充数据'] };
  } else {
    const ids = [...new Set([...prompt.matchAll(/\[(e\d+)\]/g)].map((m) => m[1]))];
    obj = {
      headline: '【本地 mock 模型】连通性验证报告（非真实研究结论）',
      summary: '此报告由本地 mock OpenAI 兼容端点生成，用于打通 Agent Researcher 的 planner → 并行 workers → synthesizer 全链路与引用校验。要获得真实研究结论，请把 AGENT_BASE_URL 指向真实模型服务。',
      claims: ids.length
        ? [
            { statement: `检索链路可用：引用首条证据 ${ids[0]}（来自 agent-reach 渠道）。`, source_ids: [ids[0]] },
            ...(ids[1] ? [{ statement: `第二条证据 ${ids[1]} 同样可被引用。`, source_ids: [ids[1]] }] : []),
          ]
        : [{ statement: '本轮没有可用证据，以下方案均为结构演示，不能作为投入依据。', source_ids: [] }],
      plan: {
        mvp: '【mock】单场景工具 + 人工后台 + 一次性收费落地页；明确不做多租户与移动端。',
        milestones: ['第 1 周：5 个真实访谈验证付费意愿', '第 2–3 周：交付核心流程 ≤3 步的 MVP', '第 4 周：小流量落地页与定价实验', '第 5–8 周：按反馈加码、转型或停止'],
        monetization: ['【mock】先做买断制 vs 订阅制二选一实验', '【mock】可选按次计费 API 形态验证客单价'],
        risks: ['【mock】本报告为连通性验证，不是市场研究', '样本可能有渠道偏差，需人工复核来源', '未核验竞品定价与条款'],
      },
      gaps: ['本地 mock 模型输出：结论不构成任何市场或投资建议', '未做真实模型推理与全文核验'],
    };
  }
  return {
    id: `chatcmpl-mock-${Date.now()}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: 'mock-model',
    choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(obj) }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  };
}

createServer((req, res) => {
  if (req.method !== 'POST' || !req.url?.includes('/chat/completions')) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: { message: 'mock model server only serves POST /v1/chat/completions' } }));
    return;
  }
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    try {
      const parsed = JSON.parse(body || '{}');
      const payload = buildResponse(parsed.messages || []);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(payload));
      console.log(`[mock-model] ${new Date().toISOString()} ${req.url} -> ${payload.choices[0].message.content.slice(0, 80)}...`);
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: { message: String(e) } }));
    }
  });
}).listen(port, '0.0.0.0', () => {
  console.log(`mock model server listening on http://0.0.0.0:${port}/v1 (OpenAI compatible)`);
});
