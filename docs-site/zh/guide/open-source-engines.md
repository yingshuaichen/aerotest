# 开源移动底层驱动引擎矩阵

AeroTest 将三端底层真机控制引擎剥离并以 **AGPLv3 + 商业双授权** 独立开源，全部采用 **纯 Go 零 CGO 单文件架构**——无需 Python、无需 Node.js、无需 Java 运行时，让开发者、CI 流水线与 AI 编程助手可以极低门槛直连 **Android**、**iOS** 与 **HarmonyOS NEXT（纯血鸿蒙）** 真机。

## Aero 开源底层三叉戟

| 开源引擎 | 目标平台 | 核心能力亮点 | 单文件体积 | 内置 MCP |
| :--- | :--- | :--- | :---: | :---: |
| **[aero-android](https://github.com/yingshuaichen/aero-android)** | **Android 5–16+** | 纯 Go ADB 5037 Smart Socket（`localabstract` 直拨零端口转发）、内嵌 `scrcpy-server v2.7` 60fps H.264 + 48kHz 音频多标签流池、**零装包常驻 `aero-u2.dex`（14 KB）** `waitIdle=0` 毫秒抓树与 Toast 捕获、内嵌中文 IME、WebView/Chrome CDP | ~7.7 MB | **24 工具** |
| **[aero-harmony](https://github.com/yingshuaichen/aero-harmony)** | **HarmonyOS NEXT (API 12+)** | 纯 Go `hdc` 自动寻址与一键无线切换、`uitest start-daemon` TCP `8012` 长连接 RPC + 流式推帧 + 自动降级 CLI、**独家 ArkWeb CDP H5 调试**、折叠屏/三折叠自适应、`.hap`/`.hsp`/`.app` 多模块安装 | ~7.4 MB | **23 工具** |
| **[aero-ios](https://github.com/yingshuaichen/aero-ios)** | **iOS 15–27+ 与模拟器** | 纯 Go `usbmuxd`/`lockdownd`、免签名 macOS CoreMediaIO 60fps H.264 + 48kHz 音频多标签流池、iOS 27+ CoreDevice `UniversalHID`/RSD/`axAuditDaemon`、托管 WDA、`.ips` 崩溃拉取、Safari/WKWebView 检视、ESP32-S3 硬件 HID 固件 | ~8.3 MB | **23 工具** |

## 三端统一体验设计

学会一个引擎，零成本上手另外两个平台：

- **一行启动多标签远控台（`up`）**：内置暗色/浅色零构建远控工作台，多标签共享同一条硬件流、支持多机 **Grid Wall 监控墙**、WebM 录屏、右侧 `#E1` 控件树高亮与混合 H5 CDP 控制台。
- **智能共享通道 MCP（`mcp` & `mcp install`）**：自动感知本机运行中的 `up` 服务并共享真机流池（零 USB 争抢），未启动远控台时无头 `stdio` 直连真机；一行注册至 **Codex、Claude Code、Claude Desktop、Cursor、Trae、Antigravity**。
- **`#E1..#En` 极简索引 + `STALE_SNAPSHOT` 防弹窗误触**：避免 AI 盲目截图烧 Token，操作前核对页面指纹，遇突发系统权限弹窗立即阻断误点。
- **反哺 AeroTest 主引擎**：AeroTest 自身的真机接入层直接消费这三套开源引擎包作为单一事实来源，社区提交的每一条机型/ROM 修复都会同步赋能 AeroTest 全线产品。

## 一键安装体验

```bash
# Android
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-android/main/scripts/install.sh | sh
aero-android doctor && aero-android up

# HarmonyOS NEXT（纯血鸿蒙）
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-harmony/main/scripts/install.sh | sh
aero-harmony doctor && aero-harmony up

# iOS
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-ios/main/scripts/install.sh | sh
aero-ios doctor && aero-ios up
```

## 何时升级到完整版 AeroTest

| 核心诉求 | 单平台 `aero-*` 开源引擎 | 完整版 **AeroTest** 平台 |
| :--- | :---: | :---: |
| 单平台命令行、Go SDK、轻量 Web 远控与 MCP | 包含（AGPLv3） | 包含 |
| Android + iOS + HarmonyOS NEXT 三端统一 1:1:1 AI 工作台 | — | 包含 |
| 验证码、生物识别与金融安全黑屏页 4 态互斥人工接管 | — | 包含 |
| 零代码自然录制与项目 → 页面库 → 多模元素库 | — | 包含 |
| 纯 Go 多尺度控件快照图像模板匹配兜底 | — | 包含 |
| 零 Root 性能示波器、USB 零配抓包与自然语言接口 Mock | — | 包含 |
| 1 控 N 多机并发套件、定时巡检、CI 三态门禁与团队协作 RBAC | — | 包含 |
