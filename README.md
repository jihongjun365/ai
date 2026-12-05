# 问路 Wenlu

问路是围绕真实问题、话题和双方自愿交流设计的创业者社交产品。当前为测试版本：问题免费发布，推荐由规则与运营协助，付费、返佣和退款未接入。

## 目录

- `wenlu/web`、`src/app/wenlu`：Next.js 网页及入口；根路径跳转至 `/wenlu`。
- `wenlu/backend/python`：FastAPI 问路业务、数据库、模型接口和独立运营后台（页面文件在 `admin/`）；`/admin` 经 Next 转发；嵌入式预览可打开 `/admin-access`，点击按钮在新窗口进入后台。
- `wenlu/backend/legacy/`：旧问路业务实现及其历史测试依赖，不再承接网页 API。
- `wenlu/shared`、`wenlu/tests`、`wenlu/docs`：共享标签、测试和产品文档。
- `android`、`ios`、`wenlu/mobile`：实验性 Capacitor 客户端工程，不是已发布安装包。
- `docker-compose.backend.yml`：FastAPI 的 SQLite 过渡部署配置。

## 开发与测试

```sh
npm ci
python3 -m venv .venv
.venv/bin/pip install -r wenlu/backend/python/requirements.txt
# 将测试路径替换成自己的隔离数据库；不要覆盖现有数据库。
WENLU_DB_PATH=/absolute/path/wenlu.sqlite .venv/bin/python -m wenlu.backend.python.init_db
WENLU_DB_PATH=/absolute/path/wenlu.sqlite .venv/bin/uvicorn wenlu.backend.python.app:app --host 127.0.0.1 --port 8000 --ws-max-size 16384 --no-access-log
# 另开终端：
npm run dev -- --hostname 0.0.0.0 --port 3000
```

访问 `/wenlu`；后台为独立 `/admin`，需要配置管理员邮箱及模型密钥加密密钥。详细配置、安全要求、模拟模式及部署限制见 [后端说明](wenlu/backend/python/README.md)。模型在后台配置，保存不等于真实服务已连通。只有测试环境才可启用模拟模式；它不调用真实 AI。

执行 `npm run check`、`npm run build`、`.venv/bin/python -m pytest -q wenlu/backend/python/tests`。浏览器测试需要运行隔离服务和本地 Chromium，双账号测试必须使用全新测试数据库及模拟模型，见 [验收说明](wenlu/docs/PRD实现与双账号验收.md)。

## 当前限制

数据库仍为 SQLite，PostgreSQL、版本化数据库迁移、生产部署、安全审计和真机验收未完成。运营规则、群聊和消息均为测试实现，不保证精准匹配或可靠投递；禁止将测试系统和模拟数据表述为生产服务。移动打包和 Docker 在目标构建环境中尚需验证。请勿提交数据库、会话、API Key、消息加密密钥或备份。
