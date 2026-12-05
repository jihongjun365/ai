# 问路代码目录

- `web/`：网页界面、样式、页面布局及 Web manifest。
- `client/`：浏览器端会话处理。目前客户端是响应式网页，并非独立原生 App。
- `backend/`：问路 API 处理、数据库和业务服务。
- `shared/`：前后端共用的数据定义。
- `tests/`：问路的单元、API 和浏览器测试。
- `scripts/`：问路运维脚本。
- `docs/`：产品需求和部署说明。

Next.js 要求路由入口位于 `src/app`，因此 `src/app/wenlu/`、`src/app/api/wenlu/` 和 `src/app/manifest.ts` 仅保留连接上述实现的入口。网页版访问地址为 `/wenlu`；`/wenlu/web` 会跳转到 `/wenlu` 并保留查询参数。API 地址仍为 `/api/wenlu/*`。项目依赖、构建配置及运行时数据库仍使用仓库根目录的共享配置，不能单独复制本目录运行。

在仓库根目录执行 `npm run check`、`npm run build`；浏览器测试使用 `npx playwright test wenlu/tests/wenlu.spec.ts`（需要可用的浏览器及运行中的服务）。创建邀请码运行 `node wenlu/scripts/wenlu-invite.mjs`。

注册、登录、AI 对话、话题推荐辅助与已同意连接的测试文字消息已引入独立 FastAPI 服务；其余 API 暂由原 TypeScript 服务提供。启动、代理方式和迁移限制见 `backend/python/README.md`。
