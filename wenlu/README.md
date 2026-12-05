# 问路代码目录

- `web/`：响应式页面、样式及 manifest。
- `client/`：浏览器会话处理。
- `backend/python/`：问路业务 API、数据、模型调用与运营管理端（`admin/index.html`）。
- `backend/legacy/`：旧版问路实现，当前只供历史测试参考，不处理线上请求。
- `shared/`：共用标签等定义。
- `mobile/`：移动客户端实验封装说明。
- `tests/`、`scripts/`、`docs/`：测试、运维脚本和产品文档。

Next.js 页面入口位于根目录 `src/app/wenlu/`，所有 `/api/wenlu/*` 请求由 Next 转发给 FastAPI。安装、运行和限制见根目录 [README](../README.md) 与 [后端说明](backend/python/README.md)。
