# 架构概览

如果你关心 AeroTest 为什么能做到单文件轻量运行、长时间挂机不崩且兼容老旧机型，本页简明介绍底层设计原则。

---

## 1. 单文件零依赖架构

- **纯 Go 静态编译（`CGO_ENABLED=0`）**：产出统一单文件 `aerotest` 二进制（以及用于 `Team` 副节点与 `Enterprise` 多机房机柜的轻量 `aerotest-agent`），不依赖 Java、Node.js、Python、MySQL 或 `libimobiledevice`。内部直接嵌入三套开源 **Trident 底层硬件驱动引擎**（[`aero-android v0.3.2`、`aero-ios v0.3.3`、`aero-harmony v0.3.2`](/zh/guide/open-source-engines)）作为单一事实来源。
- **内嵌前端与纯 Go SQLite**：Web 工作台静态资源与嵌入式数据库直接打入服务端二进制，下载即用。
- **同进程零拷贝 vs 分布式节点**：`Personal` 本机模式通过内存通道零拷贝直连本机设备（最多 5 台）；`Team` 在本机直连基础上支持扩展 1 台远端 `aerotest-agent` 副节点（最多 2 个节点、总计最多 15 台在线真机）；`Enterprise` 多机房集群支持无限分布式 `aerotest-agent` 节点通过加密 WebSocket 主动回连。

---

## 2. 低延迟流媒体与多端通道（Trident 驱动三叉戟）

| 平台 / 层级 | 实现机制（`v1.5.13`） |
| :--- | :--- |
| **Android（`aero-android v0.3.2`）** | 纯 Go ADB 5037 Smart Socket（`localabstract` 直拨）+ 内嵌 **`scrcpy-server v2.7`** 硬件 **H.264 最高 60fps + 48kHz 音频**，经浏览器 **WebCodecs GPU** 硬解（支持 HTTP 环境 **MSE/JMuxer** 兜底与纯 Go **WebRTC P2P** 直连），搭配零装包 **14 KB `aero-u2.dex`**（`waitIdle=0` 毫秒控件树与 Toast 流）、内嵌中文 IME 及 **Chrome WebView CDP** |
| **iOS（`aero-ios v0.3.3`，`15–27+` 与模拟器）** | 纯 Go `usbmuxd`/`lockdownd` USB 复用通道；**macOS 宿主机**通过免签名 **CoreMediaIO 60fps H.264 + 48kHz 音频**写入多标签流池，**Linux/Windows 宿主机**自动回落至经 `usbmuxd`/RSD 传输的 **WDA MJPEG（约 20–30fps、无音频）**；触控与控件树按需协商托管 macOS `WebDriverAgent`、**iOS 27+ CoreDevice `UniversalHID` / RSD / `axAuditDaemon`**、**Xcode 模拟器**或开源零签名 **ESP32-S3 USB HID**（`hardware/esp32-s3-hid/`，`aerotest-hid/1`），并支持 Safari/WKWebView CDP 检视 |
| **纯血鸿蒙 NEXT（`aero-harmony v0.3.2`，`API 12+ / 5.x+`）** | 纯 Go `hdc` 自动发现与无线切换、原生 **H.264 约 30fps** 画面流（`startCaptureScreen` 流式推帧 + CLI 自动降级）、**`uitest start-daemon` TCP `8012` 常驻 RPC** 控件树与折叠屏几何自适应、**ArkWeb WebView CDP**、`.hap`/`.hsp`/`.app` 多模块安装及 `hilog` 实时日志 |
| **多标签流池与文件管理** | 同一真机支持多标签页与多观看者共享底层流池及平滑控权协调，内置**真机文件管理面板**（浏览、上传与下载） |
| **内存与延迟背压** | 有界帧队列在弱网拥塞时丢弃过期非关键帧，保证长时间远控内存平稳且不累积延迟 |

---

## 3. 4+1 级老旧机型与国产 ROM 兼容阶梯

面对老旧芯片或定制 ROM 权限限制时逐级平滑降级，尽量避免黑屏或无响应：

1. **一级**：60fps 硬件 H.264 + WebCodecs / WebRTC 硬解
2. **二级**：动态画质与码率降档（`1080p → 720p → 540p`）
3. **三级**：非 HTTPS 局域网环境自动切换 MSE/JMuxer 播放
4. **四级**：Android 4.4–6.0 老机型自动降级 `screencap` JPEG 流
5. **+1 触控自愈**：小米 / vivo / OPPO 未开安全调试权限时热切换为 ADB Shell 触控兜底

---

## 4. 开放扩展运行时：`ATDP v1` 设备驱动、`device-quirks` 与诊断寻插件闭环

- **`ATDP v1` 外部设备驱动（`<dataDir>/drivers/`）**：内置 Agent 与独立 `aerotest-agent --data-dir <dir>` 均支持通过双通道协议（Stdio NDJSON JSON-RPC 2.0 控制面 + 本机回环 TCP 12 字节帧头二进制流）拉起外部驱动子进程，按单个能力槽（`stream`/`ui-tree`/`control`/`discover`/`install`/`logs`）精准接管，并受显式 SHA-256 信任白名单（`trusted-drivers.json`）保护。
- **声明式 `device-quirks` 规则引擎（`<dataDir>/quirks/`）**：纯离线加载 8 份主流品牌/平台兼容规则包并支持本地热覆盖，直接联动**自动化回放失败前自动消弹窗重试**与**装包期弹窗守卫**。
- **故障诊断卡 + AI 联合寻插件闭环**：全站三层报错卡片自动联动 `GET /api/v1/plugins/recommend` 与 `POST /api/v1/ai/diagnose-error`，返回匹配插件/驱动（`recommendedPlugins`）与定制引导（`pluginCreationGuide`），暂无现成插件时支持一键复制 AI 写插件提示词并跳转 **扩展** 页预填草稿创建。
