<div align="center">

<img src="https://yingshuaichen.github.io/aerotest/logo.svg" width="48" height="48" alt="AeroTest Logo" />

# AeroTest

**AI 时代的移动真机测试与验证基础设施** · 单文件零依赖覆盖 **Android · iOS · HarmonyOS NEXT** · 30 秒本地启动 · 60 秒接入 AI 编程助手 · 100% 纯离线零遥测

[![Release](https://img.shields.io/github/v/release/yingshuaichen/aerotest?color=18181b&label=Release)](https://github.com/yingshuaichen/aerotest/releases/latest)
[![Docs](https://img.shields.io/badge/Docs-%E5%AE%98%E6%96%B9%E6%96%87%E6%A1%A3-2563eb.svg)](https://yingshuaichen.github.io/aerotest/zh/)
[![Platforms](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS%20%7C%20HarmonyOS-0ea5e9.svg)](#aerotest-是什么与核心设计哲学)
[![MCP & CLI](https://img.shields.io/badge/AI-Native%20MCP%20%26%20CLI-16a34a.svg)](#60-秒接入-ai-编程助手mobile-mcp-与双栖-skill)
[![Offline & Zero Telemetry](https://img.shields.io/badge/100%25%20Offline-Zero%20Telemetry-0f172a.svg)](#隐私与安全承诺100-纯离线零遥测可抓包自证)
[![License](https://img.shields.io/badge/Ecosystem-MIT%20Open-6366f1.svg)](./LICENSE)

[**`English`**](./README.md) | **`简体中文`** · [**官方文档**](https://yingshuaichen.github.io/aerotest/zh/) · [**30 秒启动**](#30-秒安装与启动) · [**60 秒接入 MCP**](#60-秒接入-ai-编程助手mobile-mcp-与双栖-skill) · [**隐私与安全**](#隐私与安全承诺100-纯离线零遥测可抓包自证) · [**产品预览**](#产品预览) · [**版本与下载**](#版本与下载) · [**开放生态**](#开放生态共建)

<p align="center">
  <img src="https://yingshuaichen.github.io/aerotest/screenshots/01-ai-workbench.png" alt="AeroTest 1:1:1 三联屏 AI 真机协同与控件树控制工作台" width="100%" />
  <br />
  <sub>1:1:1 三联屏 AI 真机控制工作台：左侧自然语言总控与执行流 · 中间 60fps 实时真机操控与人工接管 · 右侧实时控件树（#E1/#E2）与插件沙箱</sub>
</p>

</div>

---

## AeroTest 是什么与核心设计哲学

**AeroTest** 是为 AI 时代重新设计的单文件零依赖移动真机测试与诊断基础设施，建立在四项核心工程判断之上：

- **瓶颈在真机执行层，而非脚本生成** —— 大模型几秒就能写完移动端代码，真正的缺口是让 AI 与工程师安全、稳定、可审计地操控 Android、iOS 与 HarmonyOS NEXT 真实手机，并在登录/验证码断点间通过 4 态互斥锁完成 60fps 人工接管。
- **真实控件树优先，拒绝盲目截图烧 Token** —— **自动为屏幕上的每个按钮编上极简数字编号（如 `#E1`、`#E2`）**，AI 报编号即可精准点击；操作前自动核对画面是否发生变化，弹窗突然跳出时立刻拦截误点；密码与支付黑屏保护页自动生成 1:1 可交互模拟盖板，实现安全模拟点击。
- **一次探索，沉淀为确定性工程资产** —— AI 探索跑通或真机自然录制一次后，即可固化为声明式 YAML 用例与多机套件，纳入四阶测试工程中心与严格三态发版门禁（`通过 / 失败 / 未测`）。
- **极致轻量单二进制 × 生态开放共建** —— 零外部运行环境与数据库依赖，单文件 30 秒即起；核心引擎稳定演进，外围 **5 大插件场景分类**、`ATDP v1` 开源设备驱动与三语言 SDK、10 款官方沙箱面板、12 套双栖 `SKILL.md`、8 份机型兼容规则包与 21 项市场总索引（`registry.json`）全面 MIT 开源。

> 深入阅读完整架构思考：[《什么是 AeroTest》](https://yingshuaichen.github.io/aerotest/zh/guide/why-aerotest)。

---

## 30 秒安装与启动

> 以下三种安装方式**任选其一即可**。个人版（`Personal` / `Pro`）与团队版（`Team`）主控节点内置零配置单文件 SQLite 数据库，所有用例、套件、运行记录、截图录屏与配置均保存在本机 `~/.aerotest/` 目录下，无需额外部署数据库。

### 方式一：下载原生桌面客户端（推荐，双击即用）

直接从下方 [桌面客户端安装包（v1.5.13）](#桌面客户端安装包v152)（或 [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases)）下载对应系统安装包，安装后双击即可启动，无需命令行操作。

### 方式二：一行命令安装并启动（`curl` / `irm`，启动后自动打开浏览器）

执行 `aerotest up` 后服务就绪将**自动打开默认浏览器**（无头服务器或 CI 可附加 `--no-open` 禁用自动弹窗）：

```bash
# macOS & Linux (arm64 / amd64)
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.sh | sh
aerotest up
```

```powershell
# Windows (PowerShell · amd64 / arm64)
irm https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.ps1 | iex
aerotest up
```

### 方式三：`npx` 免安装直启（内置 6 平台预编译二进制）

无需手工下载二进制，直接通过 `npx` 启动（国内镜像直拉二进制秒启，启动后同样自动打开浏览器，支持 `--no-open`）：

```bash
# 国内高速镜像推荐
npx --registry=https://registry.npmmirror.com aerotest@latest up

# 官方 npm 源
npx aerotest@latest up
```

### 插上手机即连，随时体检与自更新

- `aerotest up` 启动后会自动打开 **`http://localhost:8080`**（本机默认免密直进；也可直接使用桌面客户端）。界面**默认自动跟随系统语言**（中文环境自动显示简体中文，非中文环境自动显示英文），并可在**顶栏随时一键切换中/英文**。
- 通过 USB 插入 Android、iOS 或 HarmonyOS NEXT 真机即可立即 60fps 远控；遇到连接异常时，画布内置的**远控异常引导**会给出分步修复提示。
- 日常运维与升级命令：

```bash
# 一键体检本机 USB 驱动、ADB / iOS / HDC 工具链与端口状态
aerotest doctor

# 一键自更新（内置 SHA-256 校验与国内镜像加速）
aerotest upgrade
```

> **局域网一人部署，无限团队成员账号浏览器直连**：开启工作台内置 **14 天 Team 免费试用**或 `Team` 授权后，只需在 1 台插好真机的主机运行 `aerotest up --listen 0.0.0.0:8080`，即可创建**不限人数的 `admin` / `member` 团队账号**；同局域网同事无需安装客户端，浏览器打开 `http://<主机IP>:8080` 登录即可共用真机矩阵。详见 [30 秒快速上手文档](https://yingshuaichen.github.io/aerotest/zh/guide/getting-started)。

---

## 60 秒接入 AI 编程助手（Mobile MCP 与双栖 Skill）

> **前置条件**：请先通过上方 [30 秒安装与启动](#30-秒安装与启动) 安装并启动 AeroTest（保持桌面客户端打开，或在独立终端保持 `aerotest up` 运行），并通过 USB 插入真机。

无需切换工具，让 **Cursor、Claude Code、Antigravity、Trae、OpenAI Codex** 直接操控插在你电脑上的 Android、iOS 与 HarmonyOS NEXT 真机：

### 第 1 步：一键写入 MCP 配置并安装双栖 Skill（推荐）

```bash
# 1. 自动定位配置文件、安全备份并写入 AeroTest MCP（支持 cursor / claude-code / antigravity / trae）
aerotest mcp install --client cursor
aerotest mcp install --client claude-code
aerotest mcp install --client antigravity

# 2. 安装官方双栖 Skill，让 AI 自动掌握 #E1/#E2 编号控机与防弹窗误触（支持 cursor / claude-code / codex / trae / antigravity）
aerotest skill install --target cursor

# 3. 确认服务已运行且真机已被识别（需保持桌面端或 aerotest up 运行中）
aerotest devices --json
```

### 或手动配置：直接复制标准 MCP JSON

**Streamable HTTP 模式（推荐，零代理，适用于 Cursor / Antigravity / 通用 HTTP MCP 客户端）**：

```json
{
  "mcpServers": {
    "aerotest": {
      "url": "http://127.0.0.1:8080/api/v1/mcp"
    }
  }
}
```

> 默认开启 `standard` 权限档位（**35** 个常用控机、Skill 与诊断工具）；可按需追加 `?profile=readonly`（**14** 个只读取证工具）或 `?profile=full`（**37** 个完整工具，额外开放 `run_device_shell` 与 `webview_cdp_command`）。

**本地 `stdio` 模式（适用于 Claude Code / 通用 stdio MCP 客户端）**：

```json
{
  "mcpServers": {
    "aerotest": {
      "command": "aerotest",
      "args": ["mcp"]
    }
  }
}
```

### 3 步典型闭环：写完代码 → 真机点测 → 修完即验

1. **装包并拉起**：AI 调用 `install_app` + `launch_app` 将刚编译出的 `.apk` / `.ipa` / `.hap` 安装并启动到物理真机；
2. **读真实控件树 / 截图**：调用 `dump_ui_hierarchy` 获取带极简按钮编号（`#E1`、`#E2`）与 `snapshotId` 防弹窗误触校验的实时控件树（仅在需要视觉校验时按需调用 `capture_screenshot`）；
3. **点测复现与修 Bug**：通过 `tap` / `input_text` / `batch_actions` 自动走完业务路径，遇到异常调用 `read_device_logs` 与 `capture_bug_triage_pack` 拉回日志和抓包取证包，修复代码后一键重跑验证。

> 查看 37 个内置 MCP 工具全表（默认 `standard` 35 个）、三档安全门禁与 12 套双栖 `SKILL.md` 指南：[《CLI、MCP 与双栖 Skill 接入指南》](https://yingshuaichen.github.io/aerotest/zh/guide/mcp-server)。

---

## 隐私与安全承诺：100% 纯离线、零遥测、可抓包自证

> **把真机数据、业务代码与测试资产 100% 留在你自己的机器和内网。**

- **默认 100% 纯离线断网可用（`offline` 模式）**：`Personal` 免费版、14 天本地试用及离线签名的 Ed25519 `AERO1` 许可证默认工作在纯离线模式——单文件二进制内置 SQLite 数据库，全部设备连接、60fps 投屏远控、录制回放、控件树解析与测试报告均在本机或局域网闭环完成；拔掉外网（Air-Gapped 气隙内网）依然完整可用，离线 AI 可直接对接内网 `Ollama` / `vLLM`。
- **可选在线订阅模式（`subscription`）同样坚持零遥测**：仅当管理员显式输入订阅激活码（`AERO-SUB-...`）并确认隐私告知后才会启用在线续租——签发绑定匿名实例指纹（`fp_...`）的 **35 天离线 Ed25519 租约令牌**（断网可连续运行 **35 天 + 14 天宽限期**；联网时每 **7 天**静默刷新，请求体仅发送激活码与匿名实例指纹，零遥测）。
- **零静默上报、支持抓包自证**：不采集设备序列号、应用包名、屏幕截图、控件树、抓包明文或使用行为数据，无后台统计打点或强制云端账号登录。欢迎在 Wireshark、`tcpdump` 或企业出口防火墙下直接抓包核验——除非你主动配置外部大模型 API、手动启用在线订阅激活码或主动执行 `aerotest upgrade`，AeroTest 运行期间**零外网出站请求**。
- **永不锁死用户数据**：授权或订阅过期并经过 14 天宽限期后，系统平滑降级为 `Personal` 免费版，所有历史项目、用例、页面/元素库、运行记录、媒体文件、巡检配置与告警配置均 **100% 保留读取、导出与删除权限**。

---

## 产品预览

### 1. AI 三联总控台与高自由度工作台
左侧自然语言指挥与运行中随时口头纠偏，中间 60fps 实时真机画布与 4 态互斥一键人工接管，右侧实时控件树与沙箱插件槽。支持渐进式 `1:1:1` 分屏展开、居中抓手无级拖拽、双击复位、侧栏贴边折叠、真机画面副屏飞出，以及 AI 工作台与经典模式一键切换（完整三联屏控制界面见[顶部首屏预览](#aerotest)）。

### 2. 脚本自动化录制、双模回放与四阶测试工程中心
**单机录制一次 → 优先复用页面与元素库 → 确定性双模回放 → 驱动 1 控 N 与批量自动化。**
- **自然操作自动录制 15+ 类事件与断言**：在 60fps 实时真机画面上自然点击即可生成语义化 YAML（桌面点击自动升级 `launchApp`、连续输入与退格聚合、步骤拖拽排序、一键可见性/文本断言），亦支持手工编排或从 AI 探索一键固化；
- **页面库与多模元素库优先复用**：录制时自动匹配项目已有元素并标注复用徽标，新控件自动裁切快照缩略图，保存用例时一键批量入库；
- **三级容错双模回放（零 CGo/OpenCV）与 `device-quirks` 自动消弹窗重试**：单机或跨 **1 控 N 多机矩阵 / 批量套件**并发执行，依次走通**结构化定位 → 纯 Go 元素快照图像兜底 → AI 自愈**；步骤失败前自动联动 **`device-quirks`** 消除阻塞系统/ROM 弹窗并重试，装包期同步启用**弹窗守卫**；
- **一份录制资产赋能全流程**：直接驱动多机并发回归、24/7 Cron 定时巡检、严格三态发版门禁（`通过 / 失败 / 未测`）、纯 Go 视觉基线比对与飞书/钉钉/企业微信/Slack 告警。

![四阶测试工程中心](https://yingshuaichen.github.io/aerotest/screenshots/02-engineering-studio.png)

### 3. 多平台真机矩阵与任意多机实时墙
在一个工作台中统一纳管 Android（4.4–15+）、iOS（含 **iOS 17–26 原生会话与 Xcode 模拟器**）与 HarmonyOS NEXT 物理真机，提供亚 40ms H.264 流畅远控、**多标签无感流池与多观看者控制权协调**、**截图与录屏持久化保存及分享**、**真机文件管理面板**（直观浏览/上传/下载真机文件）、带**装包期弹窗守卫**的多机并发装包、**2/3/4 列自由切换的自适应多机实时墙与 1 控 N 语义同步**，以及 6 态断连自愈看门狗。

![多平台真机矩阵](https://yingshuaichen.github.io/aerotest/screenshots/03-device-hub.png)

### 4. 深度诊断实验室
无需 Root 手机，实时联动 CPU、PSS 内存、渲染 FPS/Jank 与电池温度示波曲线、USB 零配抓包、自然语言接口 Mock、6 档出海弱网预设与一键脱敏 AI 故障取证包。

![深度诊断实验室](https://yingshuaichen.github.io/aerotest/screenshots/04-diagnostics-lab.png)

---

## 版本与下载

AeroTest 采用 **Core-Closed, Ecosystem-Open（核心引擎闭源统一分发，插件/技能/生态 MIT 开源）** 架构：全四档版本共享**同一个单文件二进制**，通过纯离线 `AERO1` Ed25519 许可证或可选在线订阅码（`AERO-SUB-...`）原地升级解锁能力，无需重装或迁移数据；到期经 14 天宽限期后平滑降级至 `Personal`，**永不锁死任何历史数据**。

| 能力域 | `Personal` 免费个人版 | `Pro` 个人专业版 | `Team` 敏捷团队版 | `Enterprise` 企业旗舰版 |
| :--- | :--- | :--- | :--- | :--- |
| **定价与激活方式** | **¥0 / $0 永久免费** + 内置一键 **14 天 Team 免费试用** · 默认纯离线 | **国内 ¥49/月 或 ¥499/年**<br />**海外 $19/月 或 $180/年**<br />纯离线密钥或可选在线订阅（可绑 **2 台**个人电脑） | **国内 ¥399/月 或 ¥3,999/年**（扩容包 `+¥1,500/年` 得 `+1 节点 / +10 台真机`）<br />**海外 $79/月 或 $790/年**（扩容包 `+$39/月` 得 `+1 节点 / +10 台真机`） | **国内 ¥29,800/年起**（5 节点/50 台标准集群；旗舰 HA ¥68,000–¥150,000+/年；OEM 一体机固资交付 ¥98,000–¥280,000）<br />**海外 $499/月起 或 $4,990/年起** · 100% 气隙离线交付 |
| **访问与设备配额** | 本机（`127.0.0.1`）· **1 节点** · 最多 **5 台**本地 USB 真机 | 本机 · **1 节点** · 最多 **10 台**真机 · 订阅可绑 **2 台**个人电脑 | 局域网 `0.0.0.0` 协作 · **不限团队成员账号（Unlimited Seats）**（停用即时踢下线 · `aerotest auth reset-password` 应急重置）· 基础 **2 节点 / 15 台在线真机**（可按包扩容） | 无限分布式 `aerotest-agent` 集群 · **PostgreSQL + Redis HA** · **Kubernetes Helm** |
| **AI、CLI 与 MCP** | 完整 AI 工作台（免费兜底 + BYOK）· 本机 CLI / MCP | AI 测试运行分析与自愈 Diff · 一键 AI 故障取证定责包 · 自然语言接口 Mock 生成 | 团队共享模型与 Skill 库 · 局域网远程 CLI / MCP | 私有大模型网关 · **外部 MCP/CLI 治理总开关与角色权限封顶** |
| **测试工程与自动化** | **完整免费保留**：录制、页面与多模元素库、单机/多机并发回放与测试套件执行 | 个人定时巡检（最多 **5 条** Cron）· 个人告警通道（最多 **2 条**）· **CSV/JSON 参数化数据驱动**、**离线三合一 HTML 排障报告**、**AI 视觉语义断言（`assertAI`）**与自愈一键回写资产库 | 不限数量定时巡检与告警通道 · 严格三态发版门禁 · 媒体与报告分享链接 | 多工作区隔离 · 跨机矩阵分片 · 纯 Go **W3C WebDriver `/wd/hub`** 兼容网关 |
| **诊断、嵌入与安全护机** | 手动诊断、抓包、Mock、性能示波器与手动导出 · 密码页安全模拟点击 · 100% 离线零外联 | 包含 `Personal` 全部本地诊断能力 + AI 故障取证与自然语言 Mock 加速 | 内网整站与单页双模 iframe 嵌入 · 电池超温自动暂停巡检 | **5 级 RBAC / OIDC & LDAP SSO / 借机审批 / 动态盲水印 / 不可篡改审计日志** · 白标无痕嵌入（`hideBranding`）· **智能 PDU 物理断电护机** |

> 深入了解双模式授权原理（`offline` 零外联 vs 可选 `subscription` 35 天离线租约）、实例指纹绑定（`fp_...`）、K8s 高可用架构与独立开源驱动 AGPL-3.0 商业豁免，请阅读 **[《版本体系与企业高可用》](https://yingshuaichen.github.io/aerotest/zh/guide/enterprise-ha)**。

### 桌面客户端安装包（`v1.5.13`）

| 平台架构 | 推荐安装包 | 便携包 / Linux 安装包 | 校验文件 |
| :--- | :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [AeroTest-Desktop-1.5.13-mac-arm64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-arm64.dmg) | [AeroTest-Desktop-1.5.13-mac-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **macOS Intel (`x64`)** | [AeroTest-Desktop-1.5.13-mac-x64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-x64.dmg) | [AeroTest-Desktop-1.5.13-mac-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows (`x64`)** | [AeroTest-Desktop-1.5.13-win-x64.exe](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-win-x64.exe) | [AeroTest-Desktop-1.5.13-win-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-win-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`x86_64` / `amd64`)** | [AeroTest-Desktop-1.5.13-linux-x86_64.AppImage](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-linux-x86_64.AppImage) | [AeroTest-Desktop-1.5.13-linux-amd64.deb](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-linux-amd64.deb) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |

> 说明：`.zip` 为免安装便携压缩包，解压即用；`AppImage` 为 Linux 通用单文件免安装格式（赋予执行权限后双击即可运行）；`.deb` 为 Debian/Ubuntu 系统安装包。

### 6 平台单文件二进制（`v1.5.13`）

| 平台架构 | 下载包 | 校验文件 |
| :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [aerotest-v1.5.13-darwin-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-darwin-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **macOS Intel (`amd64`)** | [aerotest-v1.5.13-darwin-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-darwin-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`amd64`)** | [aerotest-v1.5.13-linux-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-linux-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`arm64`)** | [aerotest-v1.5.13-linux-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-linux-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows x64 (`amd64`)** | [aerotest-v1.5.13-windows-amd64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-windows-amd64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows ARM64 (`arm64`)** | [aerotest-v1.5.13-windows-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-windows-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |

### Docker 单容器（`linux/amd64` & `linux/arm64`）

```bash
docker run -d --name aerotest -p 8080:8080 -v aerotest-data:/data ghcr.io/yingshuaichen/aerotest:v1.5.13
```

---

## 开放生态共建

### 独立开源的三端纯 Go 底层驱动引擎（AGPLv3 商业双授权）

除本仓库的 MIT 插件/Skill/规则生态外，AeroTest 还将三大操作系统的底层真机控制引擎剥离为独立开源的零 CGO 单文件工具（内置 CLI、多标签 Web 远控流池、Go SDK 与原生 MCP Server），详见 **[《开源移动底层驱动矩阵》](https://yingshuaichen.github.io/aerotest/zh/guide/open-source-engines)**：

| 开源驱动引擎 | 目标平台 | 核心能力亮点 |
| :--- | :--- | :--- |
| **[`aero-android`](https://github.com/yingshuaichen/aero-android)** | **Android 5–16+** | 纯 Go ADB Smart Socket + 60fps Scrcpy + 零装包常驻 `aero-u2.dex`（14KB）+ 内嵌中文 IME + WebView CDP + 24 工具 MCP |
| **[`aero-harmony`](https://github.com/yingshuaichen/aero-harmony)** | **HarmonyOS NEXT (API 12+)** | 纯 Go `hdc` + `uitest` 长连接 RPC + 流式画面 + ArkWeb CDP + 折叠屏自适应 + `.hap/.app` 安装 + 23 工具 MCP |
| **[`aero-ios`](https://github.com/yingshuaichen/aero-ios)** | **iOS 15–27+ 与模拟器** | 纯 Go `usbmuxd` + CoreMediaIO 60fps H.264/48kHz 音频流池 + RSD/DTX + WDA + WebKit + ESP32-S3 HID + 24 工具 MCP |

### 插件、驱动、双栖 Skill 与机型规则生态

本公开仓（`yingshuaichen/aerotest`）托管 AeroTest 周边全部 MIT 开源生态资源，统一通过根索引 **[`registry.json`](./registry.json)** 收录 **21 项官方开源扩展**（3 款 `ATDP v1` 开源设备驱动 + 8 份 `device-quirks` ROM 兼容规则包 + 10 款零构建沙箱面板），覆盖 **5 大插件场景分类**（`device-driver` / `rom-quirks` / `studio-panel` / `automation-step` / `integration`）与 **三层安全信任链**（`declarative` / `sandbox` / `native-process`），并配套 **12 套双栖实战 `SKILL.md`** 与 **Go / Python / TypeScript 三语言驱动 SDK**：

> **想快速定制专属沙箱面板、机型规则包或 `ATDP v1` 设备驱动？** 请阅读 **[《插件与驱动开发实战指南》](https://yingshuaichen.github.io/aerotest/zh/guide/plugin-authoring)**（当故障诊断卡暂未匹配现成插件时，还可一键复制 AI 写插件提示词或预填草稿直接创建）。

- **`ATDP v1` 开源设备驱动市场与三语言 SDK**（[`drivers/`](./drivers/) · [`ATDP-v1-SPEC.md`](./drivers/ATDP-v1-SPEC.md)）：双通道架构（Stdio NDJSON JSON-RPC 2.0 控制面 + 本机 Loopback TCP 12 字节帧头二进制流），支持按能力粒度接管（`discover` / `stream` / `control` / `install` / `ui-tree` / `logs`），提供 **Python / TypeScript / Go 三语言零依赖 SDK**（[`drivers/sdk/`](./drivers/sdk/)），并在问题机型触发 `BLACK_SCREEN`、`EMPTY_UI_TREE` 等诊断码时主动引导安装：

| 驱动目录 | 接管能力 | 解决的核心场景 |
| :--- | :--- | :--- |
| **[`driver-android-mjpeg-fallback`](./drivers/driver-android-mjpeg-fallback/)** | `["stream"]` | 专治禁用硬件 H.264 编码或投屏黑屏的老旧/魔改 Android 机型，无缝兜底为 `adb screencap` 画面流 |
| **[`driver-python-starter`](./drivers/driver-python-starter/)** | `["discover", "stream", "control", "ui-tree"]` | 约 130 行纯 Python 全能力参考模板，30 分钟接入车机、金融 POS、物联网或虚拟设备 |
| **[`driver-unity-poco`](./drivers/driver-unity-poco/)** | `["ui-tree"]` | 直连 Unity / 游戏引擎 UI 检查端口（默认 `5001`），输出带 `#E1..#En` 与 `snapshotId` 的标准控件树 |

- **UI 扩展面板 SDK**（[`sdk/`](./sdk/) & [`plugins/`](./plugins/)）：轻量零依赖 TypeScript 插件 SDK（`plugin-runtime.d.ts` 与 `plugin-client.ts`），10 分钟即可开发并热加载第 3 栏专属沙箱面板（Tier B `sandbox`）。
- **10 款官方开源实战兼容与质量面板（[`plugins/`](./plugins/) · `studio-panel`）**：

| 分类 | 插件目录 | 核心能力与典型场景 |
| :--- | :--- | :--- |
| **兼容性修复与走查（6 款）** | **`rom-compat-doctor`** | 按品牌/系统自动匹配国产 ROM、HarmonyOS NEXT 与 iOS 17–26 兼容档案，扫描并一键放行阻塞弹窗 |
| | **`popup-guard`** | 识别并一键清理开屏广告、隐私协议、应用安装与系统权限弹窗，复制规则草稿 JSON |
| | **`foldable-dpi-guard`** | 检出折叠屏/异形屏越界裁切、刘海/灵动岛侵入、底部导航遮挡及大字号文本挤压 |
| | **`ios-harmony-bridge-helper`** | 三端交互控件定位稳定性审计，内置 iOS 17–26 与 HarmonyOS `hdc` 一键排障命令 |
| | **`deeplink-scheme-runner`** | 持久化管理团队 DeepLink / Universal Link 清单，三端唤起对比跳转前后快照并导出报告 |
| | **`perf-thermal-guard`** | 展示真机状态并提供供电温控、防休眠、DPI 与安全输入法等长跑/并发环境自检清单 |
| **质量与网络诊断（3 款）** | **`i18n-inspector`** | 实时检测未翻译裸露 Key、多语种膨胀溢出与窄容器截断风险，一键复制走查报告 |
| | **`a11y-touch-auditor`** | 审计 `< 44px` 逻辑像素过小触控热区、缺失无障碍标签、热区重叠与层级过深 |
| | **`api-error-radar`** | 联动抓包记录高亮筛选 `4xx/5xx` 错误与超阈值慢请求，一键复制 cURL 或缺陷汇总 |
| **生态与规则共建（1 款）** | **`device-quirk-collector`** | 一键采集脱敏机型/ROM 特征与控件特征，生成标准 `device-quirks` 规则草稿便于提交 PR |

- **12 套官方双栖实战 `SKILL.md`（[`skills/`](./skills/)）**：对内沉淀团队业务测试流程与兼容性验收标准，对外无缝赋能 Cursor、Claude Code、Codex、Trae、Antigravity 等 AI 编程工具直接操控真机验证代码：
  - **外部总控（1 套）**：`aerotest-cli-mcp`（AI 编程助手操控全平台真机的 CLI/MCP 总控指南）
  - **真机兼容性与系统适配（5 套）**：`rom-install-permission-compat`、`harmonyos-next-compat-audit`、`ios-17-26-compat-checklist`、`foldable-and-font-scale-compat`、`secure-screen-payment-fallback`
  - **发版巡检、容错与通用流程（4 套）**：`pre-release-multi-persona-patrol`、`first-screen-popup-cleaner`、`weak-net-502-fault-walkthrough`、`universal-login-env-switch`
  - **崩溃取证与 1 控 N 回归定界（2 套）**：`crash-network-root-cause-triage`、`ci-smoke-regression-triage`
- **8 份开源机型兼容规则包（[`device-quirks/`](./device-quirks/)）**：声明式覆盖小米 HyperOS/MIUI、华为 EMUI/荣耀 MagicOS、OPPO ColorOS/vivo OriginOS、三星 One UI、Google Pixel / Stock AOSP 模拟器、传音 HiOS/XOS、HarmonyOS NEXT 与 iOS 17–26 的系统权限弹窗与机型适配规则；支持本机 **`<dataDir>/quirks/`（默认 `~/.aerotest/data/quirks/`）热加载**（免重启即时生效），并自动联动回放消弹窗重试与装包期弹窗守卫，欢迎社区提交 PR 共建机型覆盖。
- **CI 与系统无缝嵌入示例**（[`examples/`](./examples/)）：GitHub Actions 真机回归流水线、整站与单页无框嵌入对比演示页及声明式 YAML 用例模板。
- **可复现性能基准与架构评测套件**（[`benchmarks/`](./benchmarks/) · [官方文档](https://yingshuaichen.github.io/aerotest/zh/guide/benchmarks)）：零依赖 `#E1` 控件树 vs. 原始 XML vs. 纯视觉 Token 效率评测脚本、真机长稳压测与 MTBF 基准，以及透明的技术范式架构与 TCO 评测矩阵。

---

## 联系我们、问题反馈与社区

- **官方文档站**：[https://yingshuaichen.github.io/aerotest/zh/](https://yingshuaichen.github.io/aerotest/zh/)（[English Docs](https://yingshuaichen.github.io/aerotest/)）
- **联系邮箱**：[yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com)
- **缺陷与机型兼容反馈**：点击界面报错卡片上的 **`[复制异常信息]`** 或运行 `aerotest doctor --json`，前往 [GitHub Issues](https://github.com/yingshuaichen/aerotest/issues) 提交。
- **参与共建**：欢迎通过 Pull Request 提交 `ATDP v1` 设备驱动（`drivers/`）、通用面板插件（`plugins/`）、高质量 `SKILL.md`（`skills/`）、机型规则（`device-quirks/`）或 CI 流水线示例（`examples/`），并同步登记到 [`registry.json`](./registry.json)。

### 社区交流群与作者微信

扫描下方二维码，直接加入 **Aerotest 飞书外部交流群（永久有效）**，或添加作者微信（备注 `AeroTest` 拉进微信交流群 / 技术与商业咨询）：

<table>
  <tr>
    <td align="center">
      <img src="https://yingshuaichen.github.io/aerotest/feishu-group-qr.png" alt="Aerotest 飞书交流群二维码" width="210" /><br />
      <strong>飞书交流群（扫码直接进群 · 永久有效）</strong>
    </td>
    <td align="center">
      <img src="https://yingshuaichen.github.io/aerotest/wechat-contact-qr.jpg" alt="AeroTest 作者微信二维码" width="210" /><br />
      <strong>微信联系（备注 AeroTest）</strong>
    </td>
  </tr>
</table>
