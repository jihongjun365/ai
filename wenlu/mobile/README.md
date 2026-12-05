# 问路移动客户端（实验性封装）

本目录和仓库根目录的 `android/`、`ios/` 是 Capacitor 原生工程。当前问路使用动态 Next.js 服务和 Python API，不能直接静态导出：此方案是加载已部署的 HTTPS 问路网站的 WebView 外壳，不是离线原生客户端。未配置地址时只显示本地提示页，不能作为可用的安装包发布。Capacitor 的 `server.url` 主要用于开发/实时加载，此远程加载方案应先评估安全和商店政策，尤其 iOS 对简单网页封装的审核要求；它不保证能上架。线上网页更新也会立即影响客户端，应做好部署控制和回滚。

## 配置及同步

1. 部署 Next.js 和 Python 后端，确保同一 HTTPS 域名下 `/wenlu`、API 转发及 WebSocket 都能正常访问。域名、TLS、备案、生产安全配置等需另行确认。客户端不能使用 `localhost`、沙箱临时预览地址或服务端密钥。
2. 安装 Node.js 20+，在仓库根目录执行 `npm ci`。
3. 通过环境变量指定实际部署地址（示例域名不是可用部署）：

   ```sh
   WENLU_APP_URL=https://example.com/wenlu npm run mobile:sync
   ```

   重新同步后检查 Android 的 `android/app/src/main/assets/capacitor.config.json` 和 iOS 的 `ios/App/App/capacitor.config.json` 中 `server.url` 是否正确，再构建。未设置该变量执行同步会覆盖配置并恢复提示页；这些生成文件不应提交。地址必须是 HTTPS、路径为 `/wenlu`，且不含账号、密码或查询参数。所有后端密钥只放在服务器上。
4. `com.mingboai.wenlu` 是临时包名/Bundle ID，不代表域名或商标权已验证。正式发布前，在 Capacitor 配置、Android 工程及 Xcode 工程中一致更改为自己拥有的唯一标识；更改后检查包名路径、同步并测试。

## Android

安装与工程匹配的 JDK、Android Studio 和 Android SDK，设置 `ANDROID_HOME`，然后同步并运行 `npm run mobile:android`，在 Android Studio 中构建、连接手机测试。调试包可在 `android/` 下执行 `./gradlew assembleDebug`；商店包需配置独立且安全保管的签名密钥并生成 release AAB。不要提交签名密钥或密码。

## iOS

需要 macOS、Xcode、CocoaPods、Apple 开发者账号和签名配置。同步时须安装 CocoaPods 使依赖完成安装；执行 `npm run mobile:ios`，在 Xcode 中选择团队、配置 Bundle ID，在真机测试后 Archive 并签名导出。Linux 不能生成或验证 iOS IPA。

## 发布前必须验证

- 原生真机的登录会话、返回导航、键盘及安全区、弱网与断网、WebSocket 重连。
- 微信分享、二维码图片保存、外部链接及权限；现有网页功能在 WebView 中不保证与浏览器一致。
- 内容安全、隐私政策、账号删除、服务可用性、上架合规与审核；添加有实际价值的原生能力并评估远程 WebView 方案是否合规。
- 图标、启动画面目前为 Capacitor 默认素材，尚未制作正式品牌资源。
