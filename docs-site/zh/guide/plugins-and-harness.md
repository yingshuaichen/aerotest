# 插件市场、ATDP v1 设备驱动与系统无缝嵌入

AeroTest 遵循 **Core-Closed, Ecosystem-Open（核心引擎闭源统一交付，外围生态全面 MIT 开源）** 架构，通过 **5 大插件场景分类**、**三层信任安全链**、**`ATDP v1` 开放设备驱动协议**与**整站/无框双模系统嵌入**，让任何团队都能在 10–30 分钟内扩展专属面板、接入非标硬件或深度集成研发门户。

::: tip 准备动手开发自己的沙箱面板、机型规则包或 `ATDP v1` 设备驱动？
请直接阅读 **[《插件与驱动开发实战指南》](/zh/guide/plugin-authoring)**，内含完整清单字段说明、Go/Python/TS 三语言驱动 SDK 教程、离线 `.atplugin`/`.zip` 打包与 SHA-256 信任授权全流程。
:::

![第 3 栏沙箱插件扩展槽](/screenshots/05-plugin-sandbox.png)

---

## 1. 「扩展」页架构、五大插件分类与三层信任链

在 AeroTest 工作台 **扩展（`⌘6` / `Alt+6`）** 主导航中，生态能力与团队治理被清晰划分为两大功能分组：

- **生态核心（三大支柱）**：
  1. **插件中心**：覆盖 **5 大插件场景分类**、**开源市场实时搜索**（100% 离线内置目录 + 按需刷新）、**离线 `.atplugin`/`.zip` 拖拽导入**，以及 `ATDP v1` 外部设备驱动的 **SHA-256 信任授权与单机绑定**；
  2. **Skill 技能库**：内置 **12 套**官方双栖实战 `SKILL.md`，支持一键 `fork`、Markdown 无损导入导出与外部 AI IDE 安装；
  3. **MCP 网关**：出向三档安全门禁（默认 `standard` **35** 工具、`readonly` **14** 工具、`full` **37** 工具）与入向外部 MCP 连接器。
- **管理治理分组**：**告警通道**（飞书 / 钉钉 / 企业微信 / Slack / Webhook）、**团队成员**（不限人数 `admin`/`member` 无限账号、停用即时踢下线、支持 `aerotest auth reset-password` 应急重置）与 **企业治理**（5 级 RBAC、SSO、盲水印、审计与授权管理）。

在开源市场总索引 [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) 中，所有扩展统一归类为 **5 大业务场景** 并受 **3 层安全隔离模型（`trustTier`）** 保护：

| 场景分类（`category`） | 典型形态（`kind`） | 信任等级（`trustTier`） | 解决的核心痛点 |
| :--- | :--- | :--- | :--- |
| **`device-driver`**（设备驱动） | `device-driver` | Tier C · `native-process` | 基于 `ATDP v1` 双通道协议，以独立子进程按能力槽（`discover`/`stream`/`control`/`install`/`ui-tree`/`logs`）接管老旧/魔改机型、Unity 自绘引擎或车机/POS 等非标硬件 |
| **`rom-quirks`**（ROM 兼容规则） | `rom-quirks` | Tier A · `declarative` | 纯 JSON 声明式规则包，热加载放行国产 ROM 安装确认、权限监控、系统弹窗并下发推荐投屏参数（零代码执行） |
| **`studio-panel`**（工作台面板） | `ui-panel` | Tier B · `sandbox` | 零构建 HTML/TS 面板，挂载在工作台第 3 栏受限 `iframe` 沙箱内，做多语种走查、弹窗清理、折叠屏布局审计、接口雷达等 |
| **`automation-step`**（自动化步骤与预设） | `preset-skill` / `automation-step` | Tier A · `declarative` | 团队沉淀的可复用复合操作步骤与 AI 工作台场景预设，支持直接暴露给 MCP |
| **`integration`**（外部系统集成） | `webhook-tool` | Tier B · `sandbox` | 对接企业测试造数接口、缺陷单系统与 CI 通知 Webhook，受出站安全策略与权限白名单约束 |

### 三层信任链与 100% 离线优先市场

1. **Tier A（`declarative`）**：纯 JSON/YAML 数据声明，无任何代码执行，放入 `<dataDir>/quirks/` 或 `<dataDir>/plugins/`（默认 `<dataDir>` = `~/.aerotest/data`）即刻热加载。
2. **Tier B（`sandbox`）**：工作台 UI 面板运行在受限 `iframe`（`sandbox="allow-scripts"`），仅能通过 `aerotest-plugin-v1` 协议调用 `plugin.json` 明确声明的最小权限 RPC（如 `device:read`、`ui-tree:read`、`device:act`）。
3. **Tier C（`native-process`）**：安装于 `<dataDir>/drivers/` 下的外部 `ATDP v1` 设备驱动作为独立子进程运行，仅通过 `stdin/stdout` 与本机 `127.0.0.1` 回环 TCP 与宿主通信，严格执行 **四态信任校验**：
   - `official_verified`（官方 Ed25519 签名 + SHA-256 校验通过）
   - `user_authorized`（管理员核对 SHA-256 后显式授权并写入 `<dataDir>/trusted-drivers.json`）
   - `untrusted`（未授权，严禁拉起执行）
   - `hash_mismatch`（磁盘文件 SHA-256 漂移/疑似篡改，立即熔断拦截）
4. **100% 离线内置目录 + 按需刷新 + 离线包拖拽导入**：工作台内置完整的开源市场离线目录，断网环境零外联即可浏览与推荐；仅当手动点击刷新时才会按需拉取 [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json)，且支持在 **扩展 → 插件中心** 离线拖拽导入 `.atplugin` / `.zip` 扩展包（`POST /api/v1/plugins/import-archive` 会自动把 `device-driver` 安装到 `<dataDir>/drivers/<id>/`，其余分类安装到 `<dataDir>/plugins/<id>/`）。

---

## 2. `ATDP v1` 开源设备驱动市场与三语言 SDK

公开仓 [`drivers/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers) 正式开源 **AeroTest Device Driver Protocol v1（`ATDP v1`）** 协议规范、**首批 3 款真实可运行的官方示范驱动**与 **Python / TypeScript / Go 三语言零依赖 Driver SDK**：

- **协议完整规范**：[`drivers/ATDP-v1-SPEC.md`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/ATDP-v1-SPEC.md)
  - **控制通道（Channel A）**：`stdin/stdout` NDJSON JSON-RPC 2.0，涵盖 `handshake`、`discover`、`session.start`、`session.stop`、`session.quality`、`session.keyframe`、`control`、`install_app`、`dump_ui`、`health` 共 10 个标准方法（调试日志统一写 `stderr`）。
  - **媒体通道（Channel B）**：本机回环 TCP Socket（`127.0.0.1:<port>`）直传 `4 字节大端长度前缀 + AeroTest 12 字节大端二进制帧头（Version=0x01 / FrameType / Flags / TimestampUs） + 裸载荷`，零 Base64、零转码。
  - **按能力粒度接管**：驱动只需声明要接管的能力（例如仅接管 `["stream"]` 或仅接管 `["ui-tree"]`），其余能力继续复用 AeroTest 原生高性能引擎；连续异常自动触发熔断与回退。

### 首批 3 款官方开源示范驱动（MIT）

| 驱动 ID | 接管能力（`capabilities`） | 核心解决场景 | 自动诊断触发码（`diagnosticTriggers`） |
| :--- | :--- | :--- | :--- |
| **[`driver-android-mjpeg-fallback`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-android-mjpeg-fallback)** | `["stream"]` | 专治禁用硬件 H.264 编码或投屏黑屏的老旧/魔改 Android 机型：通过 `adb exec-out screencap -p` 封装标准 `ATDP v1` 画面流推送，保留其余原生 Android 控制与诊断能力 | `H264_ENCODER_FAILED`、`BLACK_SCREEN`、`H264_DECODE_ERROR`、`FLAG_SECURE`、`STREAM_DISCONNECTED` |
| **[`driver-python-starter`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-python-starter)** | `["discover", "stream", "control", "ui-tree"]` | 约 130 行结构清晰的纯 Python 零依赖全能力示范驱动，帮助车机厂、金融终端/POS 厂、物联网团队与社区开发者在 30 分钟内接入任意非标硬件或虚拟设备 | `DRIVER_NOT_FOUND`、`UNSUPPORTED_DEVICE`、`CUSTOM_PROTOCOL` |
| **[`driver-unity-poco`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-unity-poco)** | `["ui-tree"]` | 专治 Unity / 游戏引擎 App 原生控件树仅返回单个 `SurfaceView` 的痛点：直连设备转发的引擎 UI 检查端口（默认 `5001`），将节点树实时转换为带 `#E1..#En` 编号与 `snapshotId` 的标准 `UIHierarchyResult` | `EMPTY_UI_TREE`、`UI_TREE_EMPTY`、`GAME_CANVAS_ONLY`、`SURFACEVIEW_NO_NODES`、`UNITY_POCO` |

### 三语言极简 Driver SDK（[`drivers/sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/sdk)）

- **Python（标准库零依赖）**：[`drivers/sdk/atdp_sdk.py`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.py)
- **TypeScript / Node.js（零依赖）**：[`drivers/sdk/atdp_sdk.ts`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.ts)
- **Go（标准库单文件示例）**：[`drivers/sdk/atdp_sdk.go`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.go)

### 故障诊断卡自动寻插件 + AI 联合诊断与创建闭环

当物理真机或脚本出现异常时，AeroTest 将全站三层报错卡片与开源市场、AI 诊断打通（`GET /api/v1/plugins/recommend` & `POST /api/v1/ai/diagnose-error`）：

1. **Android 投屏黑屏 / 硬件编码失败**（`BLACK_SCREEN` / `H264_ENCODER_FAILED`）→ 诊断卡片自动推荐安装 **`driver-android-mjpeg-fallback`** 接管 `stream` 能力；
2. **Unity / 游戏界面控件树为空**（`EMPTY_UI_TREE` / `SURFACEVIEW_NO_NODES`）→ 自动推荐安装 **`driver-unity-poco`** 接管 `ui-tree` 能力；
3. **小米 / 华为 / OPPO / vivo 安装或弹窗拦截**（`INSTALL_CONFIRM_POPUP` / `TOUCH_INJECT_DENIED`）→ 设备卡片与诊断卡片主动引导启用对应 **`quirks-*`** 规则包或 **`rom-compat-doctor`**；
4. **iOS 17–26 隧道 / WDA 或鸿蒙 `hdc` 异常**（`WDA_LAUNCH_FAILED` / `HDC_CONNECT_FAILED`）→ 主动引导打开 **`ios-harmony-bridge-helper`** 面板一键复制修复命令；
5. **市场暂无现成插件时**：诊断卡片与 AI 自动诊断同步返回定制 **`pluginCreationGuide`**——支持**一键复制 AI 写插件提示词**交给任意 AI 编程助手生成代码，或一键跳转 **扩展 → 插件中心** 打开**预填草稿创建插件**，配合 [《插件与驱动开发实战指南》](/zh/guide/plugin-authoring) 快速补齐能力。

---

## 3. TypeScript 插件 SDK 与 21 项官方开源总索引

开源市场总索引 [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) 收录全部 **21 个官方开源项目**（**3 款 `device-driver`** + **8 份 `rom-quirks`** + **10 款 `studio-panel`**），均附带真实 `SHA-256` 校验值与元数据。

### TypeScript 面板插件 SDK（`plugin-runtime.d.ts` 与 `plugin-client.ts`）

公开仓 [`sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/sdk) 提供零外部依赖的 MIT 开源 TypeScript SDK，专用于构建第 3 栏隔离沙箱面板：

- [`sdk/plugin-runtime.d.ts`](https://github.com/yingshuaichen/aerotest/blob/main/sdk/plugin-runtime.d.ts) — 完整的 `aerotest-plugin-v1` 宿主通信协议类型定义，涵盖实时控件快照（按钮编号与页面状态快照）、设备上下文与安全 RPC 方法。
- [`sdk/plugin-client.ts`](https://github.com/yingshuaichen/aerotest/blob/main/sdk/plugin-client.ts) — 零依赖的 `createAeroTestPluginClient(pluginId, options)` 封装，基于 `window.parent.postMessage` 通信。

```ts
import { createAeroTestPluginClient } from "./sdk/plugin-client";
import type { AeroTestUINode } from "./sdk/plugin-runtime";

const client = createAeroTestPluginClient("i18n-inspector");

// 1. 与 AeroTest 宿主完成握手并获取初始化上下文
const init = await client.ready();
console.log("当前设备:", init.activeDevice?.serial, "主题模式:", init.theme);

// 2. 订阅真机切换与控件拾取事件
client.onDeviceChanged((device) => {
  console.log("活跃设备切换:", device?.serial);
});

client.onNodeSelected(({ snapshotId, node }) => {
  if (node) {
    console.log("选中控件:", node.refId, node.text, "快照:", snapshotId);
  }
});

// 3. 通过宿主 RPC 获取实时控件快照并递归统计节点数
const countNodes = (node: AeroTestUINode): number =>
  1 + (node.children?.reduce((sum, child) => sum + countNodes(child), 0) ?? 0);

const snapshot = await client.captureUITree();
console.log("当前控件总数:", countNodes(snapshot.root));
```

### 官方开源工作台面板矩阵（10 款 `studio-panel` · Tier B `sandbox` · MIT）

公开仓 [`plugins/`](https://github.com/yingshuaichen/aerotest/tree/main/plugins) 提供 **10 款**零构建、双主题、开箱即用的官方实战兼容与质量面板（均标注 `category: "studio-panel"`、`trustTier: "sandbox"`，保持 `kind: "ui-panel"` 100% 兼容）：

#### 兼容性修复与走查（6 款）

| 插件目录 | 名称 | 核心能力与适用场景 |
| :--- | :--- | :--- |
| **[`rom-compat-doctor`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/rom-compat-doctor)** | 国产 ROM 兼容自检与一键修复台 | 按真机 `brand`/`platform`/`osVersion` 自动匹配小米 HyperOS/MIUI、华为 EMUI、荣耀 MagicOS、OPPO ColorOS、vivo OriginOS、HarmonyOS NEXT 与 iOS 17–26 兼容档案，扫描并一键放行阻塞弹窗 |
| **[`popup-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/popup-guard)** | 首屏与系统弹窗清理助手 | 抓取真机 UI 树并自动识别系统权限、应用安装、隐私协议与开屏广告弹窗按钮，支持单项/一键清理及复制规则草稿 JSON |
| **[`foldable-dpi-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/foldable-dpi-guard)** | 折叠屏 / 异形屏 / 大字号布局走查器 | 基于屏幕分辨率与实时 UI 树坐标，检出越界裁切、刘海/灵动岛安全区侵入、底部手势导航条遮挡及大字号/窄容器文本挤压，支持画布高亮定位与一键复制 Markdown |
| **[`ios-harmony-bridge-helper`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/ios-harmony-bridge-helper)** | iOS / 鸿蒙三端兼容与定位适配助手 | 自动识别 Android / iOS / HarmonyOS NEXT，审计可交互元素定位稳定性（推荐 `accessibilityId`/`resourceId`、标出脆弱 XPath），内置 iOS 17–26 与 HarmonyOS `hdc` 一键排障命令 |
| **[`deeplink-scheme-runner`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/deeplink-scheme-runner)** | 三端 DeepLink / 路由兼容验证器 | 通过 `storage:plugin` 持久化保存团队常用 DeepLink / Universal Link 路由清单，按三端生成标准唤起命令，对比跳转前后前台包名与页面快照并一键导出验证表 |
| **[`perf-thermal-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/perf-thermal-guard)** | 真机状态与长跑兼容性预警台 | 展示真机平台、系统版本、分辨率形态与健康状态，提供供电温控、防休眠、DPI 档位与安全输入法关闭等长跑/并发自检清单并一键导出基线 Markdown |

#### 质量与网络诊断（3 款）

| 插件目录 | 名称 | 核心能力与适用场景 |
| :--- | :--- | :--- |
| **[`i18n-inspector`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/i18n-inspector)** | 多语种文案与截断走查 | 审计当前真机 UI 树文本节点，识别未翻译裸露 Key、多语种膨胀溢出与窄容器截断风险，支持一键复制走查报告 |
| **[`a11y-touch-auditor`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/a11y-touch-auditor)** | 无障碍与触控热区走查 | 审计可点击控件热区过小（`< 44px` 逻辑像素）、缺失无障碍标签、热区重叠与视图层级过深问题，支持按级别筛选并导出 Markdown/JSON 报告 |
| **[`api-error-radar`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/api-error-radar)** | 接口异常与慢请求雷达 | 实时读取真机抓包记录，高亮筛选 `4xx/5xx` 错误与超阈值慢请求（默认 `1500ms` 可调），一键复制单条 cURL 或 Markdown 异常汇总缺陷单 |

#### 生态与规则共建（1 款）

| 插件目录 | 名称 | 核心能力与适用场景 |
| :--- | :--- | :--- |
| **[`device-quirk-collector`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/device-quirk-collector)** | 机型兼容信息与规则草稿采集器 | 一键采集真机 `platform`/`brand`/`model`/`osVersion`/分辨率、前台包名与控件特征，拼装标准 `device-quirks` JSON 规则模板便于提交社区 PR |

- **典型团队自定义插件场景**：测试账号一键造数、研发/预发/生产环境切流、客户端埋点事件实时校验、内部缺陷一键提单。
- **免编译热加载与 MCP 暴露**：纯 JSON/YAML 清单插件同样支持热加载，可向 AI 总控台注入场景预设与内部 HTTP 工具；设置 `"exposeToMcp": true` 即可自动以 `plugin_<pluginId>__<toolName>` 暴露给外部 AI IDE。

---

## 4. 12 套官方双栖实战 `SKILL.md` 与 8 份 `rom-quirks` 规则包

### 12 套官方双栖实战 `SKILL.md`（[`skills/`](https://github.com/yingshuaichen/aerotest/tree/main/skills)）

公开仓 [`skills/`](https://github.com/yingshuaichen/aerotest/tree/main/skills) 提供 **12 套**开箱即用的双栖实战 `SKILL.md`，既可通过 `aerotest skill install <slug>` 安装到 Cursor、Claude Code、Codex、Trae、Antigravity，也可在 AeroTest 工作台内一键 `fork` 定制与导入导出：

| 分类 | Skill 清单（Slug） | 核心解决场景 |
| :--- | :--- | :--- |
| **外部总控（1 套）** | `aerotest-cli-mcp` | 教导外部 AI 编程助手使用 `#E1/@e1` + `snapshotId` 防误触守卫、CLI/MCP 与三态门禁操控全平台真机 |
| **真机兼容性与系统适配（5 套）** | `rom-install-permission-compat`、`harmonyos-next-compat-audit`、`ios-17-26-compat-checklist`、`foldable-and-font-scale-compat`、`secure-screen-payment-fallback` | 覆盖国产 ROM 安装二次确认与多层权限弹窗、纯血鸿蒙迁移验收、iOS 17–26 安全区/权限/键盘走查、折叠屏展开/折叠态与大字号缩放巡检、`FLAG_SECURE` 支付黑屏安全控件树验收 |
| **发版巡检、容错与通用流程（4 套）** | `pre-release-multi-persona-patrol`、`first-screen-popup-cleaner`、`weak-net-502-fault-walkthrough`、`universal-login-env-switch` | 覆盖多真机多人设发版巡检、首屏广告与权限弹窗清理、弱网与 502/超时容错体验走查、参数化测试环境切换与 `secret: true` 脱敏登录模板 |
| **崩溃取证与 1 控 N 回归定界（2 套）** | `crash-network-root-cause-triage`、`ci-smoke-regression-triage` | 覆盖崩溃堆栈与异常网络报文毫秒级联合定责、1 控 N CI 回归失败三合一自动定界（区分 App 缺陷 / 后端异常 / ROM 兼容） |

### 8 份开源机型兼容规则包（[`device-quirks/`](https://github.com/yingshuaichen/aerotest/tree/main/device-quirks) · Tier A `declarative`）

移动端碎片化的核心痛点在于各厂商定制 ROM（系统权限弹窗、安装确认框、特殊分辨率与系统行为差异）。公开仓 [`device-quirks/`](https://github.com/yingshuaichen/aerotest/tree/main/device-quirks) 提供 **8 份**主流平台与品牌声明式兼容规则包（对应 `registry.json` 中的 `quirks-xiaomi-hyperos`、`quirks-huawei-honor`、`quirks-oppo-vivo`、`quirks-samsung-oneui`、`quirks-google-pixel-aosp`、`quirks-transsion-hios`、`quirks-harmonyos-next`、`quirks-ios-17-26`），全面 MIT 开源：

- **本地热加载（`<dataDir>/quirks/`）**：将自定义或社区最新规则放入本机 `<dataDir>/quirks/`（默认 `~/.aerotest/data/quirks/`）目录即可**热加载生效**，无需重新编译主程序或等待发版，并立即赋能自动化回放失败前自动消弹窗重试与装包期弹窗守卫。
- **采集 → 验证 → PR 共建闭环**：遇到新机型或新系统弹窗时，可在工作台第 3 栏启用 **`device-quirk-collector`** 插件一键导出脱敏规则草稿，本地调用 `POST /api/v1/quirks/reload` 验证通过后，直接向 `yingshuaichen/aerotest` 提交 Pull Request 与社区共享。完整开发与投稿步骤见 [《插件与驱动开发实战指南》](/zh/guide/plugin-authoring)。

---

## 5. 系统无缝嵌入（整站与单页无框模式）

支持将 AeroTest 安全嵌入企业研发效能平台、CI 流水线详情页或缺陷工单系统，按需选择整站门户模式或极简无框单视图模式。完整交互示例见 [`examples/iframe-dual-mode-embed.html`](https://github.com/yingshuaichen/aerotest/blob/main/examples/iframe-dual-mode-embed.html)。

### 两种嵌入布局模式

| 布局模式 | 布局选项 | 典型场景 |
| :--- | :--- | :--- |
| **整站门户模式（Full）** | `layout=full` | 将完整 AeroTest 工作台（**设备 / AI / 远控 / 工程 / 诊断 / 扩展**）作为一级菜单嵌入企业研发门户。 |
| **无框组件模式（Chromeless）** | `layout=chromeless` | 去除顶部与侧边导航栏，仅嵌入单台真机实时画面（`scope=device`）或单份执行报告（`scope=run`），适合放进 Bug 工单或 CI 抽屉。 |

### 核心参数与安全控制一览

| 参数 | 可选值 | 说明 |
| :--- | :--- | :--- |
| **`embed`** | `1` | 开启 `iframe` 嵌入模式并激活作用域安全校验。 |
| **`layout`** | `full` \| `chromeless` | 选择整站导航布局或极简无框单视图布局。 |
| **`scope`** | `workspace` \| `device` \| `run` | 锁定嵌入视图的访问范围：全工作区、单台真机或单份测试报告。 |
| **`targetId`** | `<serial>` \| `<runId>` | 当 `scope=device` 或 `scope=run` 时必填，用于绑定目标设备序列号或报告 ID。 |
| **`readonly`** | `1` \| `0` | `1` 为只读观摩（禁止触控操作）；`0` 允许交互控机（需令牌权限匹配）。 |
| **`embedToken`** | `at_emb_...` | 由后端签发的短期作用域令牌，避免在 `iframe` URL 中暴露管理员 Cookie 或主密钥。 |
| **`hideBranding`** | `1` *（Enterprise）* | 企业白标去角标参数，隐藏 AeroTest 品牌标识用于 OEM 或内网门户集成。 |

```html
<!-- 示例：以无框只读模式嵌入指定序列号真机的实时画面 -->
<iframe
  src="https://aerotest.internal/?embed=1&layout=chromeless&scope=device&targetId=R5CT123456&readonly=1&embedToken=at_emb_xxx"
  title="AeroTest 嵌入式真机视图"
  allow="clipboard-write"
  referrerpolicy="no-referrer"
  loading="lazy"
  style="width: 100%; height: 680px; border: 0;"
></iframe>
```

### 版本支持与安全加固

- **`Personal`**：仅限本机（`127.0.0.1`）个人使用；局域网多人协同与内网嵌入能力需 `Team` 及以上（可在工作台一键开启 14 天 Team 免费试用）。
- **`Team`**：支持局域网一人部署无限团队账号直连、内网整站与单页无框双模嵌入、短效作用域 `at_emb_...` 令牌以及 `Content-Security-Policy: frame-ancestors` 域名白名单。
- **`Enterprise`**：支持 `hideBranding=1` 企业白标无痕嵌入、SSO 身份透传、防泄密盲水印与 5 级 RBAC 审计留痕。
