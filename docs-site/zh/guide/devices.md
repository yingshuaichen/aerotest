# 接入移动真机（Android · iOS · 纯血鸿蒙）

插上 USB 数据线即可在 **设备（`⌘1`）** 自动发现设备，无需手动配置繁琐的桥接服务。统一支持亚 40ms 流畅远控、**多标签无感流池与多观看者控制权协调**、**内置真机文件管理面板（浏览/上传/下载）**、**截图与录屏持久化保存及一键分享**、带**装包期弹窗守卫**的批量装包，以及 **2/3/4 列自由切换的任意多台真机自适应网格实时墙与 1 控 N 同步协同操作**。

![多平台真机矩阵](/screenshots/03-device-hub.png)

---

## Android（`4.4 ~ 16+` · `aero-android v0.3.2`）

内置纯 Go **`aero-android v0.3.2`** 引擎（ADB 5037 Smart Socket、`scrcpy-server v2.7` 硬件 **H.264 最高 60fps + 48kHz 音频**、零装包 14 KB 常驻 **`aero-u2.dex`** `waitIdle=0` 毫秒控件树与 Toast 捕获、内嵌中文 IME 及 **Chrome WebView CDP**）：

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

## iOS（`15 ~ 27+` · `aero-ios v0.3.3`、CoreMediaIO 60fps、ESP32-S3 HID 与 Xcode 模拟器）

基于内置 **`aero-ios v0.3.3`** 引擎，AeroTest 原生发现 USB 连接的 **iOS 15–27+** iPhone / iPad 真机以及 **macOS Xcode 模拟器**：

- **macOS 免签名 60fps H.264 + 48kHz 音画直采**：macOS 宿主机内置 **CoreMediaIO** 硬件采集引擎，插线即向多标签流池直出 **60fps H.264 画面 + 48kHz 音频**，实时观看、收听声音与高清截屏均无需任何 Apple 开发者签名或安装 WDA。
- **Linux/Windows 宿主机自动回落**：Linux 与 Windows 宿主机自动回落至经 `usbmuxd` / CoreDevice RSD 传输的 **WDA MJPEG 流（约 20–30fps、无音频）**。
- **多路线触控与自动化控制**：按实验室条件按需选择控制通道：
  1. **托管 WDA（macOS + Xcode / iOS 17–27+ `xcrun devicectl`）**：点击 **WDA 配置** → **使用本机 Xcode 一键托管启动 WDA** 自动构建签名，或对已签名 WDA 通过 iOS 17–27+ 原生 CoreDevice RSD/`devicectl` 通道免开 Xcode 拉起，也可对接远端 Mac WDA 服务。
  2. **iOS 27+ 原生 CoreDevice 通道**：在 iOS 27+ 设备上自动支持 **CoreDevice `UniversalHID` / RSD / `axAuditDaemon`** 原生输入与无障碍控件树能力。
  3. **开源零签名硬件 HID（`hardware/esp32-s3-hid/`）**：搭配低成本开源 **ESP32-S3 USB HID** 桥接固件（`aerotest-hid/1` NDJSON 协议，在 iPhone 中开启 **设置 → 辅助功能 → 触控 → 辅助触控 → 执行触控手势**），实现 100% 零 Apple ID 签名、零 7 天过期的系统级触控与物理按键自动化。

快速接入步骤：
1. 用数据线连接 iPhone/iPad 并在手机上点击「信任此电脑」（在 macOS 上启动 Xcode 模拟器后，也会自动出现在 **设备（`⌘1`）** 列表中）。
2. iOS 16 及以上系统若需启用托管 WDA 或 CoreDevice 调试通道，请在 **设置 → 隐私与安全性 → 开发者模式** 中打开开关并重启。
3. 在设备卡片上点击 **iOS 引擎 / WDA 配置**，按需选择 **自动自适应（auto）**、**托管 WDA**、**iOS 27+ CoreDevice** 或 **ESP32-S3 硬件 HID（`hid-hybrid`）**。

::: info 为什么默认不显示附近未插线的 Wi-Fi iPhone？
为了避免办公室附近通过 macOS 互通感知到的个人手机误入真机池，AeroTest 默认只展示真实 USB 插入的 iOS 设备。如确需纳管 Wi-Fi 配对设备，可设置环境变量 `AEROTEST_IOS_INCLUDE_WIFI_PAIRED=true`。
:::

---

## 纯血鸿蒙 HarmonyOS NEXT（`API 12+ / 5.x+` · `aero-harmony v0.3.2`，`hdc`）

1. 在鸿蒙手机上开启 **开发者选项 → USB 调试**。
2. 确保本机已安装 `hdc` 工具并在 `PATH` 中，插上 USB 线并授权调试。
3. AeroTest（`aero-harmony v0.3.2`）自动识别设备并提供完整能力：
   - 原生 **H.264 约 30fps** 实时画面远控（`startCaptureScreen` 流式推帧 + CLI 自动降级）与触控/物理按键输入
   - **`uitest start-daemon` TCP `8012` 常驻长连接 RPC** 控件树检视、语义录制与折叠屏/三折叠几何自适应
   - `.hap` / `.hsp` / `.app` 多模块应用安装与启动
   - **ArkWeb WebView CDP** 检视、浏览器级 F12 调试及 AI/MCP H5 自动化
   - 透明远程 HDC 端口隧道（`aerotest connect <udid> --target harmony_hdc`）
   - 实时 `hilog` 日志与 `hdc shell` 终端

---

## 真机文件管理、多标签流池与外部驱动覆盖

- **真机文件管理面板（远控 · `⌘3`）**：在远控台内直接浏览真机目录（`GET /api/v1/devices/{serial}/files/list`）、上传测试物料/证书（`POST /api/v1/devices/{serial}/files`）以及下载设备日志与导出文件（`GET /api/v1/devices/{serial}/files/pull`）。
- **多标签无感流池与多观看者控制权协调**：多浏览器标签页或 `Team` 团队多成员同时查看同一台真机时，共享底层低延迟视频流池、不重复抢占编码器，并平滑协调当前活跃控权归属。
- **单机 `ATDP v1` 驱动按能力槽覆盖**：遇到禁用硬件 H.264 编码的老旧/魔改 Android 机型或 `SurfaceView` 空树的 Unity 游戏，可在 **扩展（`⌘6`）** 或 `PUT /api/v1/devices/{serial}/driver` 为指定设备仅接管 `stream`（`driver-android-mjpeg-fallback`）或 `ui-tree`（`driver-unity-poco`）能力。

---

## 三端技术能力与前置依赖矩阵

底层由 **`v1.5.14` 随包发布的开源三叉戟引擎**（[开源移动底层驱动引擎矩阵](/zh/guide/open-source-engines)）提供单一事实来源驱动：**`aero-android v0.3.2`**、**`aero-ios v0.3.3`**、**`aero-harmony v0.3.2`**。

| 对比维度 | Android（`4.4 ~ 16+`） | iOS（`15 ~ 27+` 与模拟器） | 纯血鸿蒙 HarmonyOS NEXT（`API 12+ / 5.x+`） |
| :--- | :--- | :--- | :--- |
| **内置驱动引擎（`v1.5.14`）** | `aero-android v0.3.2` | `aero-ios v0.3.3` | `aero-harmony v0.3.2` |
| **音视频流与典型帧率** | 硬件 **H.264 最高 60fps + 48kHz 音频**（`scrcpy-server v2.7`，亚 40ms；老旧/受限 ROM 自动降级 JPEG 或启用 `driver-android-mjpeg-fallback`） | **macOS 宿主机**：免签名 **CoreMediaIO 60fps H.264 + 48kHz 音频**多标签流池（Xcode 模拟器原生直出）；**Linux/Windows 宿主机回落**：经 `usbmuxd` / RSD 传输的 **WDA MJPEG 约 20–30fps**（无音频） | 原生 **H.264 约 30fps**（通过 `hdc` 走 `startCaptureScreen` 流式推帧并支持 CLI 自动降级） |
| **控制通道与外部系统工具前置依赖** | macOS/Linux 零配置（纯 Go ADB 5037 Smart Socket / `adb`）；Windows 需安装厂商或 Google USB 驱动 | **macOS 观看/音频**：CoreMediaIO 零签名直出；**触控/控制**：支持托管 WDA（macOS + Xcode 一键签名或 iOS 17–27+ `xcrun devicectl` RSD）、**iOS 27+ CoreDevice `UniversalHID` / RSD / `axAuditDaemon`**，或开源零签名 **ESP32-S3 USB HID**（`hardware/esp32-s3-hid/`）；Linux/Windows 宿主机可对接 WDA / 远端 Mac WDA 或 ESP32-S3 HID | 宿主机 `PATH` 中需具备华为 Command Line Tools / DevEco Studio 提供的 **`hdc`** |
| **控件树与 WebView CDP** | 零装包 14 KB **`aero-u2.dex`**（`waitIdle=0` 毫秒控件树 + Toast 捕获）/ UIAutomator2 + **Chrome WebView CDP** | WDA XCTest 控件树与 iOS 27+ `axAuditDaemon` + **Safari / WKWebView CDP 检视** | **`uitest start-daemon` TCP `8012` 常驻 RPC** 控件树 + **ArkWeb WebView CDP** |
| **Flutter / Unity / 自绘引擎兜底** | Flutter 开启 `Semantics` 后可直接进入原生控件树；Unity / 游戏等不透明 `SurfaceView` 画布支持按槽接入 **`driver-unity-poco`**（`ATDP v1` 接管 `ui-tree`，TCP `5001` 端口），或结合纯 Go **元素快照图像匹配**（`locator_first` / `image_only`）与 **`assertVisual`** | 同样支持上述多模态兜底链（`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`） | 同样支持上述多模态兜底链（`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`） |
| **装包与抓包能力** | `.apk`（含装包期 `device-quirks` 弹窗守卫）· USB 零配反向代理 | `.ipa` / `.app`（真机需合法签名）· 局域网 Wi-Fi 代理 | `.hap` / `.hsp` / `.app` · 局域网 Wi-Fi 代理 |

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
