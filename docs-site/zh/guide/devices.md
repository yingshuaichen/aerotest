# 接入移动真机（Android · iOS · 纯血鸿蒙）

插上 USB 数据线即可在 **设备（`⌘1`）** 自动发现设备，无需手动配置繁琐的桥接服务。统一支持亚 40ms 流畅远控、**多标签无感流池与多观看者控制权协调**、**内置真机文件管理面板（浏览/上传/下载）**、**截图与录屏持久化保存及一键分享**、带**装包期弹窗守卫**的批量装包，以及 **2/3/4 列自由切换的任意多台真机自适应网格实时墙与 1 控 N 同步协同操作**。

![多平台真机矩阵](/screenshots/03-device-hub.png)

---

## Android（4.4 ~ 15+）

1. 在手机中开启 **开发者选项 → USB 调试**。
2. 插上 USB 数据线，在手机弹窗中勾选「一律允许使用这台计算机进行调试」。
3. 回到 AeroTest **设备（`⌘1`）** 视图，设备自动上线并展示实时画面。

::: tip 国产 ROM 触控权限提示与装包期弹窗守卫（小米 / 华为 / vivo / OPPO）
如果画面流畅但点击屏幕无响应，请额外打开以下系统开关：
- **小米 / 澎湃 OS**：开启「USB 调试（安全设置）」。
- **vivo / iQOO / OPPO / 一加**：开启「禁止权限监控」或允许模拟点击。
- 即使未开启，AeroTest 也会自动切换为兜底触控模式，并在装包期自动启用 **`device-quirks` 弹窗守卫**放行厂商安装确认框，同时在报错卡片上主动推荐 `rom-compat-doctor` / `popup-guard` 插件。
:::

---

## iOS（iOS 17–26 原生会话、真机与 Xcode 模拟器）

AeroTest 原生发现 USB 连接的 iPhone / iPad 真机，全面支持主流老机型至 **iOS 17–26 原生会话**（`xcrun devicectl` 免开 Xcode 拉起 WDA），同时原生支持 **macOS Xcode iOS 模拟器**，并在 macOS 上内置 **WDA 一键托管启动器**。

1. 用数据线连接 iPhone/iPad 并在手机上点击「信任此电脑」（在 macOS 上启动 Xcode 模拟器后，也会自动出现在 **设备（`⌘1`）** 列表中）。
2. iOS 16 及以上系统需在 **设置 → 隐私与安全性 → 开发者模式** 中打开开关并重启。
3. 在设备卡片上点击 **WDA 配置**：
   - **推荐（macOS 已装 Xcode）**：直接点击「使用本机 Xcode 一键托管启动 WDA」，自动构建签名并就绪。
   - **iOS 17–26 免 Xcode 原生会话 / 远端 Mac**：对已签名安装 WDA 的设备可通过 iOS 17–26 原生通道直接拉起，或在高级设置中填写远端 Mac WDA 地址。

::: info 为什么默认不显示附近未插线的 Wi-Fi iPhone？
为了避免办公室附近通过 macOS 互通感知到的个人手机误入真机池，AeroTest 默认只展示真实 USB 插入的 iOS 设备。如确需纳管 Wi-Fi 配对设备，可设置环境变量 `AEROTEST_IOS_INCLUDE_WIFI_PAIRED=true`。
:::

---

## 纯血鸿蒙 HarmonyOS NEXT（`hdc`）

1. 在鸿蒙手机上开启 **开发者选项 → USB 调试**。
2. 确保本机已安装 `hdc` 工具并在 `PATH` 中，插上 USB 线并授权调试。
3. AeroTest 自动识别设备并提供完整能力：
   - 实时画面远控与触控/物理按键输入
   - `.hap` / `.hsp` 应用安装与启动
   - 控件树检视（`uitest`）与语义录制
   - ArkWeb WebView CDP 检视、浏览器级 F12 调试及 AI/MCP H5 自动化
   - 透明远程 HDC 端口隧道（`aerotest connect <udid> --target harmony_hdc`）
   - 实时 `hilog` 日志与 `hdc shell` 终端

---

## 真机文件管理、多标签流池与外部驱动覆盖

- **真机文件管理面板（远控 · `⌘3`）**：在远控台内直接浏览真机目录（`GET /api/v1/devices/{serial}/files/list`）、上传测试物料/证书（`POST /api/v1/devices/{serial}/files`）以及下载设备日志与导出文件（`GET /api/v1/devices/{serial}/files/pull`）。
- **多标签无感流池与多观看者控制权协调**：多浏览器标签页或 `Team` 团队多成员同时查看同一台真机时，共享底层低延迟视频流池、不重复抢占编码器，并平滑协调当前活跃控权归属。
- **单机 `ATDP v1` 驱动按能力槽覆盖**：遇到禁用硬件 H.264 编码的老旧/魔改 Android 机型或 `SurfaceView` 空树的 Unity 游戏，可在 **扩展（`⌘6`）** 或 `PUT /api/v1/devices/{serial}/driver` 为指定设备仅接管 `stream`（`driver-android-mjpeg-fallback`）或 `ui-tree`（`driver-unity-poco`）能力。

---

## 三端技术能力与前置依赖矩阵

| 对比维度 | Android（`4.4 ~ 15+`） | iOS（`15 ~ 26` 与模拟器） | 纯血鸿蒙 HarmonyOS NEXT（`5.x+`） |
| :--- | :--- | :--- | :--- |
| **视频流与典型帧率** | 硬件 **H.264 最高 60fps**（亚 40ms 延迟；老旧/受限 ROM 自动降级 JPEG 或启用 `driver-android-mjpeg-fallback`） | **WDA MJPEG 约 20–30fps**（经 USB `usbmuxd` / iOS 17–26 RSD 隧道传输；macOS 上 Xcode 模拟器原生直出） | **H.264 约 30fps**（通过 `hdc` 对接鸿蒙原生录屏通道） |
| **外部系统工具前置依赖** | macOS/Linux 零配置（内置 ADB 协议 / `adb`）；Windows 需安装厂商或 Google USB 驱动 | macOS + Xcode 用于一键构建签名并托管启动 WDA；iOS 17–26 支持 `xcrun devicectl` 免开 Xcode 原生会话（Linux/Windows 节点可对接远端 Mac WDA 副节点） | 宿主机 `PATH` 中需具备华为 Command Line Tools / DevEco Studio 提供的 **`hdc`** |
| **控件树与 WebView CDP** | 无障碍 / UIAutomator2 + Chrome WebView CDP | WDA XCTest 控件树 + Safari / WKWebView 检视 | `uitest` 控件树 + ArkWeb WebView CDP |
| **Flutter / Unity / 自绘引擎兜底** | Flutter 开启 `Semantics` 后可直接进入原生控件树；Unity / 游戏等不透明 `SurfaceView` 画布支持按槽接入 **`driver-unity-poco`**（`ATDP v1` 接管 `ui-tree`，TCP `5001` 端口），或结合纯 Go **元素快照图像匹配**（`locator_first` / `image_only`）与 **`assertVisual`** | 同样支持上述多模态兜底链（`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`） | 同样支持上述多模态兜底链（`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`） |
| **装包与抓包能力** | `.apk`（含装包期 `device-quirks` 弹窗守卫）· USB 零配反向代理 | `.ipa` / `.app`（真机需合法签名）· 局域网 Wi-Fi 代理 | `.hap` / `.hsp` · 局域网 Wi-Fi 代理 |

::: tip 多机实时墙：硬件解码预算与带供电 USB Hub 建议
- **浏览器硬件解码上限**：2/3/4 列多机实时墙依赖客户端浏览器 WebCodecs / GPU 硬件解码通道。常规办公主机 GPU 单窗口可流畅承载 **8–16 路高码率 60fps H.264 并发流**；监控更多设备时建议调低实时墙分辨率/帧率档位并善用多标签无感流池。
- **独立供电工业级 USB 3.0 Hub**：无外接供电的普通分线器极易因供电不足导致设备频繁 `offline` 闪断。多机实验室请选用带独立电源的工业级 USB 3.0 Hub（建议单口 ≥ 2.4A），单台宿主机 xHCI USB 控制器超过约 10–15 台手机时建议按多节点水平扩展（详见 [真机机柜 BOM 指南](/zh/guide/hardware-lab-bom)）。
:::

---

## 常见问题速查

| 现象 | 排查方式 |
| :--- | :--- |
| 插线后列表未出现设备 | 确认数据线支持数据传输，重新插拔并在手机端点击「信任/允许调试」 |
| 金融或密码页黑屏 | 应用启用了防截屏保护（`FLAG_SECURE`），详见 [金融与高安全测试](/zh/guide/financial-security) |
| 老旧或魔改 Android 无法流畅投屏 | 系统自动降级兼容截屏流，也可直接按报错卡片推荐安装 **`driver-android-mjpeg-fallback`** 驱动 |
| 遇到陌生机型或 ROM 异常 | 点击三层报错卡片的 **一键 AI 自动诊断** 获取联合插件推荐；暂无现成插件时可一键复制 **AI 写插件提示词** 或预填草稿快速定制 |
