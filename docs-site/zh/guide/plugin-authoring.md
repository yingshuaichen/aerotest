# 插件开发总手册

本手册是 AeroTest 开放插件生态的官方权威编写与安全指南，面向测试开发、移动端基础设施、硬件/车机/游戏引擎团队与社区贡献者。阅读本手册后，你可以在 **5–30 分钟**内判断最合适的扩展形态，并基于真实可运行的最小模板完成本地热加载验证、安全授权与开源市场提 PR。

> 如需先了解现成 18 项官方开源插件、ATDP v1 协议与系统嵌入方案，请参阅 [插件 SDK 与系统无缝嵌入](/zh/guide/plugins-and-harness) 与 [CLI、MCP 与双栖 Skill](/zh/guide/mcp-server)。

---

## 1. 先判断该不该写插件：4 步决策模型

在动手写代码之前，先用 **4 步决策模型** 判断问题归属——绝大多数真机适配与自动化需求，都可以用更轻的声明式规则或双栖 `SKILL.md` 在几分钟内解决，不必重度造轮子，更不必等待核心二进制发版：

1. **第 1 步（先查现成 + 判断是否纯 ROM/弹窗策略）**：先在工作台 **扩展 -> 插件市场** 搜索现成插件。若问题只是国产 ROM 装包二次确认、系统权限弹窗、安全输入法提醒或推荐投屏流参数，直接写一份 **`rom-quirks` 静态 JSON 规则**（零代码、热加载）。
2. **第 2 步（判断是否偏 AI 多步推理 / SOP 经验）**：若场景需要大模型结合页面上下文做多步决策、多形态巡检、崩溃日志与抓包联合定责，或希望同时在 Cursor / Claude Code / Codex / Trae / Antigravity 与 AeroTest 工作台双端复用，直接写一份**双栖 `SKILL.md`**（Markdown + YAML Frontmatter）。
3. **第 3 步（判断是否需要确定性能力插槽）**：若你需要接入非标硬件/自绘引擎控件树/兜底投屏流、在右侧第 3 栏挂载可视化工具面板、沉淀参数化复合动作宏或接入企业 IM / 工单 / CI Webhook，编写对应的 **5 类热插拔插件** 之一。
4. **第 4 步（判断是否触及引擎内核）**：仅当需求涉及跨主机集群调度内核、核心 WebCodecs/WebRTC/usbmuxd 传输重构或 RBAC/租户底层鉴权模型变更时，才属于**升级核心二进制**范畴。

### 决策流程图

```mermaid
flowchart TD
    Start["遇到真机兼容、调试或自动化扩展需求"] --> Q0{"插件市场是否已有现成插件？"}
    Q0 -->|是| Reuse["直接安装 / 离线导入并复用"]
    Q0 -->|否| Q1{"是否仅需处理 ROM 弹窗、安全提醒或推荐投屏参数？"}
    Q1 -->|是| Quirks["编写 rom-quirks 静态 JSON 规则 (Tier A · 零代码 · ~/.aerotest/quirks/)"]
    Q1 -->|否| Q2{"是否属于 AI 多步推理、巡检 SOP 或跨 IDE 复用提示词？"}
    Q2 -->|是| Skill["编写双栖 SKILL.md (aerotest skill install / 工作台执行)"]
    Q2 -->|否| Q3{"是否落在 5 类插件能力插槽内？(驱动 / 面板 / 复合步骤 / Webhook)"}
    Q3 -->|是| Plugin{"选择具体插件分类"}
    Plugin -->|底层采集 / 控件树 / 控机 / 非标硬件| DevDriver["device-driver (ATDP v1 · Tier C)"]
    Plugin -->|右侧第 3 栏交互调试与审计工具| Panel["studio-panel (单 HTML 沙盒 · Tier B)"]
    Plugin -->|可复用动作宏 / 自定义断言 / 场景预设| AutoStep["automation-step (JSON/YAML · Tier A)"]
    Plugin -->|造数 API / 告警与工单 Webhook 钩子| Integ["integration (Webhook/Hook · Tier B)"]
    Q3 -->|否| Core["涉及核心调度 / 编解码 / RBAC 内核 · 提交核心需求并升级核心二进制"]
```

### 四种扩展形态对比

| 对比维度 | `rom-quirks` 静态 JSON 规则 | 5 类热插拔插件 | 双栖 `SKILL.md` | 升级核心二进制 |
| :--- | :--- | :--- | :--- | :--- |
| **核心解决场景** | 厂商 ROM 装包确认、权限弹窗放行、推荐投屏参数 | 设备驱动接管、第 3 栏调试面板、复合步骤宏、Webhook/Hook 集成 | AI 探索巡检、跨端兼容走查、崩溃与接口联合定责、参数化登录流程 | 集群调度、内置编解码/传输引擎、底层存储与权限内核 |
| **开发载体** | 纯 JSON（符合 `device-quirks/schema.json`） | JSON/YAML 清单 + 单文件 HTML 或 Python/Go/TS 进程 | Markdown + YAML Frontmatter | 闭源核心 Go + React 源码发版 |
| **信任等级** | Tier A · `declarative`（零代码） | Tier A / Tier B / Tier C 分级隔离 | 声明式提示词与步骤编排（自带 `secret: true` 脱敏） | 官方签名发行版二进制 |
| **生效方式** | 放入 `~/.aerotest/quirks/` 热重载，无需重启 | 放入 `~/.aerotest/plugins/` 或 `drivers/`，或拖拽 `.atplugin` 离线导入 | `aerotest skill install` 或工作台直接导入/`fork` | 替换服务端/Agent 可执行文件并重启 |
| **典型交付耗时** | 2–5 分钟 | 10–30 分钟 | 5–15 分钟 | 依赖版本迭代周期 |
| **暴露给外部 MCP** | 否（自动作用于设备运行时） | 支持（`automation-step` / `integration` 开启 `exposeToMcp: true`） | 原生支持外部 AI 编程助手直接加载 | 内置标准 MCP 工具集 |

---

## 2. 五大插件场景分类与能力插槽全景

AeroTest 扩展中心与开源市场索引 [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) 将全部热插拔插件统一划分为 **5 大业务分类（`category`）**，各分类拥有明确的能力插槽与隔离等级：

| 场景分类（`category`） | 清单 `kind` | 默认信任等级（`trustTier`） | 核心能力插槽 | 本地安装目录 |
| :--- | :--- | :--- | :--- | :--- |
| **`device-driver`** | `device-driver` | Tier C · `native-process` | `discover` / `stream` / `control` / `install` / `ui-tree` / `logs` | `~/.aerotest/drivers/<id>/` |
| **`rom-quirks`** | `rom-quirks` | Tier A · `declarative` | `popup-rules` / `stream-profile` / `screen-profile` | `~/.aerotest/quirks/<id>.json` |
| **`studio-panel`** | `ui-panel` / `hybrid` | Tier B · `sandbox` | 工作台右侧第 3 栏（`ui.position: "third-pane"`） | `~/.aerotest/plugins/<id>/` |
| **`automation-step`** | `preset-skill` / `automation-step` | Tier A · `declarative` | `custom-step`（`compositeSteps`）/ `custom-assert` / `presets` | `~/.aerotest/plugins/<id>/` 或工作区存储 |
| **`integration`** | `webhook-tool` | Tier B · `sandbox` | HTTP `tools[]` + 5 个生命周期 `hooks[]` | `~/.aerotest/plugins/<id>/` 或工作区存储 |

### 2.1 `device-driver`（ATDP v1 外部设备驱动）

通过独立子进程实现 **AeroTest Device Driver Protocol v1 (`atdp/1`)**，提供 6 个正交能力插槽：

- **`discover`**：枚举连接的物理、网络或虚拟设备（RPC：`discover`）。
- **`stream`**：向宿主回环 TCP 端口直推 H.264 或 JPEG/PNG 画面流（RPC：`session.start` / `session.stop` / `session.quality` / `session.keyframe`）。
- **`control`**：注入触控、滑动、按键、文本、剪贴板与硬件快捷命令（RPC：`control`）。
- **`install`**：安装应用安装包（RPC：`install_app`）。
- **`ui-tree`**：采集结构化页面控件树，输出带 `#E1..#En` 句柄与 `snapshotId` 的标准 `UIHierarchyResult`（RPC：`dump_ui`）。
- **`logs`**：设备或引擎运行日志流（保留/扩展插槽）。

**整机接管与单能力局部覆盖机制**：

1. **单能力局部覆盖（推荐）**：驱动在 `capabilities` 中只需声明要替换的能力，例如仅声明 `["stream"]`（如 `driver-android-mjpeg-fallback` 专治硬件编码黑屏）或仅声明 `["ui-tree"]`（如 `driver-unity-poco` 专治自绘游戏引擎控件树为空），其余能力继续复用 AeroTest 原生引擎。
2. **整机接管**：同时声明 `["discover", "stream", "control", "ui-tree"]`（按需追加 `install`/`logs`），可快速接入车机中控、金融 POS、工业终端或定制仿真器。
3. **三层路由优先级（`CapabilityResolver`）**：
   - **优先级 1（单设备显式绑定）**：通过工作台或 `PUT /api/v1/devices/{serial}/driver` 设置 `capabilityOverrides`（如 `{"stream": "driver-android-mjpeg-fallback"}` 或整机通配 `{"*": "driver-my-pos"}`；设为 `"builtin"` / `"core"` / `"default"` 可强制回退内置引擎）。
   - **优先级 2（自动 `deviceMatcher` 匹配）**：在所有已启用、已信任且未熔断的外部驱动中，按 `deviceMatcher`（`platforms`、`brands`、`models`、`osVersionPrefix`）匹配并取 `priority` 最高者。
   - **优先级 3（内置核心引擎兜底）**：无匹配驱动或外部驱动不可用/熔断时，自动无缝回退内置驱动。

### 2.2 `rom-quirks`（声明式 ROM 兼容规则包）

纯 JSON 声明式规则，零可执行代码，聚焦三大兼容插槽：

- **`popup-rules`（`popupMatchers`）**：通过 `titlePattern` 正则、`buttonTexts` 候选文案、`packageNames` 归属包名与 `action`（`tap_button` 自动点击 / `dismiss` 退出 / `warn_manual` 人工安全闸门）治理国产 ROM 装包与权限弹窗。
- **`stream-profile`（`recommendedStream`）**：按品牌/机型/系统版本下发推荐的 `maxSize`、`maxFps`、`bitRateKbps`、`codec`（`h264`/`h265`/`mjpeg`）、`audio` 与 `encoder`。
- **`screen-profile`（`models` / `rules` / `notes`）**：按子型号通配（如 `23116*`）或系统版本前缀拆分细分规则，记录折叠屏/异形屏/安全键盘防黑屏等实操注意事项。

本地 `~/.aerotest/quirks/*.json` 中与内置规则同 `id` 的规则包会**完整覆盖**内置规则；新 `id` 自动追加生效（自动忽略 `index.json` 与 `schema.json`）。

### 2.3 `studio-panel`（工作台右侧第 3 栏零构建面板）

- 挂载于 Precision Studio 三栏布局的右侧第 3 栏（`ui.position: "third-pane"`），只需 `plugin.json` + 单文件 `index.html`，**无需 Webpack/Vite 构建步骤**。
- 运行在浏览器隔离 `iframe` 沙箱内，通过 `aerotest-plugin-v1` 协议按需获取设备上下文、UI 控件树快照、屏幕截图、近期抓包，并支持鼠标悬停卡片实时在真机画面上高亮控件 `bounds`（`aerotest:plugin:highlight-bounds`）。

### 2.4 `automation-step`（自动化步骤、断言与预设）

- **`custom-step` 与 `custom-assert`**：在 `plugin.json` / `plugin.yaml` 的 `tools[]` 中通过 `compositeSteps` 组合可复用的参数化动作步骤或断言步骤（支持 `${paramName}` 占位符自动插值，以及 `waitMs` 步骤的 `durationMs` 参数覆盖；执行时接收目标设备 `serial`）。
- **`presets[]`**：向 AI 工作台注入一键开跑的场景预设（`id`、`title`、`description`、`prompt`、`suggestedMaxSteps`）。
- **MCP 自动暴露**：设置 `"exposeToMcp": true` 后，插件工具会自动以 `plugin_<pluginSlug>__<toolName>` 暴露给外部 AI 编程助手（`pluginSlug` 为将 `plugin.id` 中 `-` 转为 `_` 后的小写标识）。

### 2.5 `integration`（外部系统集成与生命周期 Webhook）

- **主动 Webhook 工具（`tools[]`）**：通过 `endpointUrl`、`method`（默认 `POST`）、`headers` 与标准 JSON Schema `inputSchema`，对接测试造数接口、环境切流服务或缺陷提单系统，默认单次请求超时 **`15s`**、响应截断上限 **`1 MiB`**。
- **5 个标准生命周期钩子（`hooks[]`）**：

| 钩子事件（`hooks[].event`） | 触发时机 | 典型集成场景 |
| :--- | :--- | :--- |
| **`onTaskStart`** | AI 巡检或自动化任务启动时 | 向测试群播报开始状态、锁定测试账号资源 |
| **`onStepError`** | 单步自动化或控件操作失败时 | 实时回传失败步骤上下文至缺陷追踪系统 |
| **`onCrashDetected`** | 捕获到 App 闪退 / ANR 堆栈时 | 携带崩溃摘要与设备型号自动创建 P1 缺陷单 |
| **`onThermalAlert`** | 真机温度过高或硬件异常告警时 | 触发机柜运维告警或暂停高负载并发任务 |
| **`afterTaskComplete`** | 任务执行结束并生成报告后 | 向飞书 / 钉钉 / 企业微信 / Slack / CI 门禁推送汇总结论 |

Hook 回调默认超时 **`10s`**，请求头自动携带 `X-AeroTest-Hook-Event: <event>`；若配置了 `hooks[].secret`，宿主自动使用 HMAC-SHA256 对请求体签名并写入请求头 **`X-AeroTest-Signature: sha256=<hex>`**，接收端应严格验签。

---

## 3. 编写规范与 3 套可直接复制运行的最小实战模板

### 3.1 模板 A：`rom-quirks` 声明式 JSON 规则包

规范要求：
- 严格遵循 [`device-quirks/schema.json`](https://github.com/yingshuaichen/aerotest/blob/main/device-quirks/schema.json)（顶层与子对象均启用 `additionalProperties: false`，勿添加未定义字段）；
- 正则表达式（`titlePattern`）必须为合法 RE2/Go 正则且避免贪婪回溯；`buttonTexts` 覆盖中英文常见标签，避免误点「取消 / 拒绝 / 卸载」；
- 涉及**厂商账号密码、USB 安全调试二次确认、支付密码或实名认证**的高危系统弹窗，**必须**将 `action` 设为 **`warn_manual`** 安全闸门，提示人工处理，禁止自动点击。

保存为 `~/.aerotest/quirks/android-acme-os.json`：

```json
{
  "id": "android-acme-os",
  "name": "AcmeOS 定制 ROM 兼容规则包",
  "version": "1.0.0",
  "platform": "android",
  "brands": ["acme", "acme-sub"],
  "models": ["ACM-20*", "ACM-PRO*"],
  "osVersionPrefix": ["13", "14", "15"],
  "popupMatchers": [
    {
      "id": "acme-usb-install-confirm",
      "titlePattern": "(通过\\s*USB\\s*安装|继续安装|安全检测通过|Install via USB)",
      "buttonTexts": ["继续安装", "允许安装", "Continue installing", "Install"],
      "action": "tap_button",
      "packageNames": ["com.acme.securitycenter", "com.android.packageinstaller"],
      "notes": "通过 USB 安装测试包时自动点击确认按钮，避免安装超时。"
    },
    {
      "id": "acme-account-password-gate",
      "titlePattern": "(输入.*账号密码|开启\\s*USB\\s*调试安全设置|安全密码验证)",
      "buttonTexts": ["确定", "下一步", "OK"],
      "action": "warn_manual",
      "packageNames": ["com.acme.account", "com.android.settings"],
      "notes": "安全闸门：需要账号密码或倒计时手动确认的系统弹窗严禁自动放行，暂停并提醒人工介入。"
    },
    {
      "id": "acme-runtime-permission",
      "titlePattern": "(允许.*获取|允许.*访问|Allow.*to access)",
      "buttonTexts": ["仅在使用中允许", "始终允许", "允许", "While using the app", "Allow"],
      "action": "tap_button",
      "packageNames": ["com.android.permissioncontroller"]
    }
  ],
  "recommendedStream": {
    "maxSize": 1080,
    "maxFps": 60,
    "bitRateKbps": 6000,
    "codec": "h264",
    "audio": false,
    "notes": "若该机型硬编异常黑屏，可将 codec 调整为 mjpeg 或搭配 driver-android-mjpeg-fallback。"
  },
  "notes": [
    "请在开发者选项中同时开启「USB 调试」与「禁止权限监控」，否则模拟触控事件可能被拦截。",
    "金融与密码页启用 FLAG_SECURE 导致的短暂黑屏属系统安全保护行为。"
  ]
}
```

本地热加载与命中验证：

```bash
# 1. 热重载本地 <dataDir>/quirks/（默认 ~/.aerotest/data/quirks/）规则库（零重启）
curl -s -X POST http://127.0.0.1:8080/api/v1/quirks/reload

# 2. 验证指定品牌与型号是否精准命中规则
curl -s "http://127.0.0.1:8080/api/v1/quirks/match?platform=android&brand=acme&model=ACM-2026&os=15"
```

---

### 3.2 模板 B：`studio-panel` 零构建 `plugin.json` + 单文件 `index.html`

规范要求：
- **零构建单文件、零外部 CDN**：禁止引用任何外网 JS/CSS/字体 CDN，确保完全断网的内网机房也能秒开；
- **Precision Studio 视觉一致性**：监听 `aerotest:plugin:init` 与 `aerotest:plugin:theme-changed` 同步切换浅色（`#FAFAFA` / `#FFFFFF`）与深色（`#0C0C0D` / `#111113`）双主题，使用单色内联 SVG 图标，**严禁装饰性 Emoji**，`ui.title` 控制在 **`<= 14` 字符**；
- **`hostOrigin` 安全锁定**：仅处理 `event.source === window.parent` 的 `aerotest-plugin-v1` 消息；在收到首个合法 `aerotest:plugin:init` 后立即锁定非 `"null"` 的 `hostOrigin`，后续收发严格校验与定向发送；
- **防 XSS**：渲染来自真机 UI 树的文本（`text`、`resourceId` 等）一律使用 `textContent`，严禁拼接进 `innerHTML`。

目录结构：

```text
~/.aerotest/plugins/locator-quick-audit/
├── plugin.json
└── index.html
```

`plugin.json`：

```json
{
  "id": "locator-quick-audit",
  "name": "控件定位健壮性快检面板",
  "version": "1.0.0",
  "author": "QA Team",
  "kind": "ui-panel",
  "category": "studio-panel",
  "trustTier": "sandbox",
  "description": "抓取当前真机 UI 树，快速筛出缺少稳定 resourceId/accessibilityId 的可点击控件并支持画布高亮。",
  "enabled": true,
  "exposeToMcp": false,
  "permissions": [
    "device:read",
    "ui-tree:read",
    "clipboard:write"
  ],
  "diagnosticTriggers": [
    "ELEMENT_NOT_FOUND",
    "CROSS_PLATFORM_LOCATOR"
  ],
  "ui": {
    "position": "third-pane",
    "title": "定位快检",
    "entry": "index.html",
    "defaultFlex": 1
  }
}
```

`index.html`（可直接保存运行，离线预览时自动展示示例数据）：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AeroTest Plugin — 控件定位健壮性快检</title>
  <style>
    :root {
      --bg-canvas: #FAFAFA; --bg-surface: #FFFFFF; --bg-elevated: #F4F4F5;
      --border-subtle: #E4E4E7; --border-strong: #D4D4D8;
      --text-primary: #18181B; --text-secondary: #52525B; --text-muted: #71717A;
      --action-ink: #18181B; --action-ink-text: #FFFFFF;
      --status-ok: #16A34A; --status-warn: #D97706;
      color-scheme: light;
    }
    html.dark {
      --bg-canvas: #0C0C0D; --bg-surface: #111113; --bg-elevated: #18181B;
      --border-subtle: #222226; --border-strong: #323238;
      --text-primary: #F4F4F5; --text-secondary: #A1A1AA; --text-muted: #8E8E98;
      --action-ink: #F4F4F5; --action-ink-text: #09090B;
      --status-ok: #22C55E; --status-warn: #F59E0B;
      color-scheme: dark;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg-canvas); color: var(--text-primary);
      font-family: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      font-size: 12px; line-height: 1.5; padding: 12px;
    }
    .mono { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid var(--border-subtle); }
    .title { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
    .sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
    .actions { display: flex; gap: 6px; }
    button {
      height: 28px; padding: 0 10px; border-radius: 6px; font-size: 11px; font-weight: 500;
      border: 1px solid var(--border-subtle); background: var(--bg-surface); color: var(--text-secondary);
      display: inline-flex; align-items: center; gap: 5px; cursor: pointer;
    }
    button:hover { border-color: var(--border-strong); color: var(--text-primary); }
    button.primary { background: var(--action-ink); color: var(--action-ink-text); border-color: transparent; }
    .list { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
    .card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 10px; }
    .card:hover { border-color: var(--border-strong); }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--border-subtle); }
    .badge.ok { color: var(--status-ok); }
    .badge.warn { color: var(--status-warn); }
    .meta { margin-top: 4px; font-size: 11px; color: var(--text-muted); word-break: break-all; }
    svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>控件定位健壮性快检</span>
      </div>
      <div id="deviceLabel" class="sub mono">等待宿主握手...</div>
    </div>
    <div class="actions">
      <button id="scanBtn" class="primary" type="button">扫描控件树</button>
      <button id="copyBtn" type="button">复制报告</button>
    </div>
  </div>
  <div id="list" class="list"></div>

  <script>
    (function () {
      const CHANNEL = "aerotest-plugin-v1";
      const PLUGIN_ID = "locator-quick-audit";
      let hostOrigin = null; // 收到首个合法 init 后锁定宿主 Origin
      let reqSeq = 0;
      const pending = new Map();
      let items = [
        { refId: "#E1", text: "立即支付", resourceId: "com.demo:id/btn_pay", accessibilityId: "pay_submit", bounds: { x: 80, y: 1800, width: 920, height: 120 } },
        { refId: "#E4", text: "优惠明细", resourceId: "", accessibilityId: "", bounds: { x: 640, y: 520, width: 280, height: 64 } }
      ];

      function postToHost(payload) {
        if (window.parent === window) return;
        const target = hostOrigin && hostOrigin !== "null" ? hostOrigin : "*";
        window.parent.postMessage(payload, target);
      }

      function callHostRpc(method, params) {
        return new Promise(function (resolve, reject) {
          if (window.parent === window) return reject(new Error("standalone"));
          const requestId = PLUGIN_ID + "_" + (++reqSeq);
          const timer = setTimeout(function () {
            pending.delete(requestId);
            reject(new Error("rpc-timeout"));
          }, 5000);
          pending.set(requestId, { resolve: resolve, reject: reject, timer: timer });
          postToHost({ channel: CHANNEL, type: "aerotest:plugin:rpc-request", requestId: requestId, method: method, params: params || {} });
        });
      }

      function collectClickable(node, acc) {
        if (!node || typeof node !== "object") return acc;
        if (node.clickable) {
          acc.push({
            refId: node.refId || "#E?",
            text: String(node.text || node.contentDesc || node.className || "").trim(),
            resourceId: String(node.resourceId || "").trim(),
            accessibilityId: String(node.accessibilityId || "").trim(),
            bounds: node.bounds || { x: 0, y: 0, width: 0, height: 0 }
          });
        }
        if (Array.isArray(node.children)) node.children.forEach(function (c) { collectClickable(c, acc); });
        return acc;
      }

      function render() {
        const box = document.getElementById("list");
        box.textContent = "";
        items.forEach(function (it) {
          const stable = Boolean(it.resourceId || it.accessibilityId);
          const card = document.createElement("div");
          card.className = "card";
          card.addEventListener("mouseenter", function () {
            postToHost({ channel: CHANNEL, type: "aerotest:plugin:highlight-bounds", payload: { bounds: it.bounds } });
          });
          card.addEventListener("mouseleave", function () {
            postToHost({ channel: CHANNEL, type: "aerotest:plugin:highlight-bounds", payload: { bounds: null } });
          });

          const top = document.createElement("div");
          top.className = "row";
          const title = document.createElement("span");
          title.className = "mono";
          title.textContent = it.refId + " · " + (it.text || "(无文本)");
          const badge = document.createElement("span");
          badge.className = "badge " + (stable ? "ok" : "warn");
          badge.textContent = stable ? "具备稳定 ID" : "缺少稳定定位属性";
          top.appendChild(title);
          top.appendChild(badge);

          const meta = document.createElement("div");
          meta.className = "meta mono";
          meta.textContent = "id=" + (it.resourceId || "-") + " · a11y=" + (it.accessibilityId || "-");

          card.appendChild(top);
          card.appendChild(meta);
          box.appendChild(card);
        });
      }

      window.addEventListener("message", function (event) {
        if (event.source !== window.parent) return;
        if (hostOrigin && event.origin !== hostOrigin) return;
        const msg = event.data;
        if (!msg || msg.channel !== CHANNEL) return;

        if (msg.type === "aerotest:plugin:init") {
          if (!hostOrigin && typeof event.origin === "string" && event.origin && event.origin !== "null") {
            hostOrigin = event.origin;
          }
          document.documentElement.classList.toggle("dark", msg.payload && msg.payload.theme === "dark");
          const dev = msg.payload && msg.payload.activeDevice;
          document.getElementById("deviceLabel").textContent = dev ? (dev.alias || dev.model || dev.serial) + " (" + dev.platform + ")" : "未选择在线设备";
        } else if (msg.type === "aerotest:plugin:theme-changed") {
          document.documentElement.classList.toggle("dark", msg.payload && msg.payload.theme === "dark");
        } else if (msg.type === "aerotest:plugin:device-changed") {
          const dev = msg.payload && msg.payload.device;
          document.getElementById("deviceLabel").textContent = dev ? (dev.alias || dev.model || dev.serial) + " (" + dev.platform + ")" : "未选择在线设备";
        } else if (msg.type === "aerotest:plugin:rpc-response") {
          const entry = pending.get(msg.requestId);
          if (!entry) return;
          clearTimeout(entry.timer);
          pending.delete(msg.requestId);
          if (msg.ok) entry.resolve(msg.result);
          else entry.reject(new Error((msg.error && msg.error.message) || "rpc-failed"));
        }
      });

      document.getElementById("scanBtn").addEventListener("click", function () {
        callHostRpc("uiTree.capture", { includeInvisible: false })
          .then(function (snap) {
            const found = collectClickable(snap && snap.root, []);
            if (found.length > 0) items = found;
            render();
          })
          .catch(render);
      });

      document.getElementById("copyBtn").addEventListener("click", function () {
        const btn = document.getElementById("copyBtn");
        callHostRpc("clipboard.writeText", { text: JSON.stringify(items, null, 2) })
          .then(function () {
            btn.textContent = "已复制";
            setTimeout(function () { btn.textContent = "复制报告"; }, 1800);
          })
          .catch(function () {});
      });

      postToHost({ channel: CHANNEL, type: "aerotest:plugin:ready", payload: { pluginId: PLUGIN_ID, sdkVersion: "1.0" } });
      render();
    })();
  </script>
</body>
</html>
```

---

### 3.3 模板 C：`device-driver`（`ATDP v1` 清单 + Python / Go / TypeScript SDK 入口）

规范要求（完整协议见 [`drivers/ATDP-v1-SPEC.md`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/ATDP-v1-SPEC.md)）：
- **Channel A（控制面）**：`stdin`/`stdout` 每行一条 UTF-8 JSON-RPC 2.0（NDJSON），每次写完必须 flush；**所有调试日志必须写入 `stderr`**，严禁污染 `stdout`。
- **Channel B（媒体面）**：收到 `session.start` 后，校验 `streamAddr` 必须为本机回环地址（`127.0.0.1` / `localhost` / `::1`），直连 TCP 后立即连续发送 **`4B 大端 FrameLength + 12B 大端 AeroTest 帧头 + 裸载荷`**（先发一帧 `FrameScreenMeta (0x04)`，再持续发送 `FrameVideoJPEG (0x07)` 或 H.264 帧 `0x01`/`0x02`/`0x03`，单帧上限 `16 MiB`），且 RPC 返回 `{"accepted": true}`。

目录结构：

```text
~/.aerotest/drivers/driver-custom-stream/
├── plugin.json
└── driver.py          # 或编译后的二进制 / Node.js 入口
```

`plugin.json`（单能力接管 `stream` 示例）：

```json
{
  "id": "driver-custom-stream",
  "name": "Custom MJPEG Fallback Stream Driver",
  "version": "1.0.0",
  "author": "Device Team",
  "kind": "device-driver",
  "category": "device-driver",
  "trustTier": "native-process",
  "description": "仅接管 stream 能力插槽：当目标机型硬编受限时通过 ATDP v1 回环 TCP 推送兼容 JPEG/PNG 画面流。",
  "enabled": true,
  "exposeToMcp": false,
  "capabilities": ["stream"],
  "deviceMatcher": {
    "platforms": ["android"],
    "brands": ["acme"],
    "models": ["*"],
    "priority": 60
  },
  "diagnosticTriggers": [
    "H264_ENCODER_FAILED",
    "BLACK_SCREEN",
    "STREAM_DISCONNECTED"
  ],
  "driver": {
    "protocol": "atdp/1",
    "runtime": "python3",
    "entry": {
      "default": "driver.py",
      "darwin-arm64": "driver.py",
      "darwin-amd64": "driver.py",
      "linux-amd64": "driver.py",
      "windows-amd64": "driver.py"
    },
    "args": ["-u"],
    "sha256": {
      "default": "<执行 shasum -a 256 driver.py 后填入 64 位小写十六进制哈希>"
    }
  }
}
```

#### Python 3 零依赖入口（`driver.py`，基于标准库 / `drivers/sdk/atdp_sdk.py` 模式）

```python
#!/usr/bin/env python3
"""ATDP v1 最小可运行流媒体驱动（仅接管 stream 能力，零第三方依赖）。"""

from __future__ import annotations
import json, os, socket, struct, subprocess, sys, threading, time
from typing import Any, Dict

DRIVER_ID, DRIVER_NAME, DRIVER_VERSION = "driver-custom-stream", "Custom MJPEG Stream Driver", "1.0.0"
CAPABILITIES = ["stream"]
PROTOCOL_VERSION, FRAME_SCREEN_META, FRAME_VIDEO_JPEG = 1, 0x04, 0x07
_LEN = struct.Struct(">I")       # 4B BE FrameLength
_HDR = struct.Struct(">BBHQ")    # 12B BE AeroTest Header: Version(1) Type(1) Flags(2) TimestampUs(8)
_META = struct.Struct(">HHHH")   # 8B BE ScreenMeta: CodedW CodedH PhysW PhysH


def log_err(msg: str) -> None:
    sys.stderr.write(f"[{DRIVER_ID}] {msg}\n")
    sys.stderr.flush()


class CustomStreamDriver:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self.sessions: Dict[str, threading.Event] = {}

    def _stream_loop(self, serial: str, addr: str, w: int, h: int, stop: threading.Event) -> None:
        host, _, port_s = addr.rpartition(":")
        if host.strip("[]").lower() not in ("127.0.0.1", "localhost", "::1"):
            log_err(f"rejected non-loopback streamAddr: {addr}")
            return
        try:
            with socket.create_connection((host.strip("[]"), int(port_s)), timeout=5.0) as sock:
                sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                meta = _HDR.pack(PROTOCOL_VERSION, FRAME_SCREEN_META, 0, time.time_ns() // 1_000) + _META.pack(w, h, w, h)
                sock.sendall(_LEN.pack(len(meta)) + meta)
                while not stop.is_set():
                    proc = subprocess.run(["adb", "-s", serial, "exec-out", "screencap", "-p"], capture_output=True, timeout=4.0)
                    if proc.returncode == 0 and proc.stdout:
                        pkt = _HDR.pack(PROTOCOL_VERSION, FRAME_VIDEO_JPEG, 0, time.time_ns() // 1_000) + proc.stdout
                        sock.sendall(_LEN.pack(len(pkt)) + pkt)
                    stop.wait(0.2)
        except OSError as exc:
            log_err(f"stream loop ended ({serial}): {exc}")

    def dispatch(self, method: str, p: Dict[str, Any]) -> Any:
        if method == "handshake":
            return {"protocol": "atdp/1", "driverId": DRIVER_ID, "driverName": DRIVER_NAME, "version": DRIVER_VERSION, "capabilities": CAPABILITIES, "pid": os.getpid()}
        if method == "health":
            return {"ok": True, "status": "healthy", "timestamp": int(time.time() * 1000), "activeSessions": len(self.sessions), "uptimeSec": int(time.monotonic() - self.started_at)}
        if method == "session.start":
            sid = str(p["sessionId"])
            serial = str(p["serial"])
            addr = str(p.get("streamAddr") or f"{p.get('streamHost', '')}:{p.get('streamPort', '')}")
            w, h = int(p.get("physicalWidth") or 720), int(p.get("physicalHeight") or 1280)
            stop = threading.Event()
            self.sessions[sid] = stop
            threading.Thread(target=self._stream_loop, args=(serial, addr, w, h, stop), daemon=True).start()
            return {"accepted": True, "sessionId": sid, "codec": "png", "width": w, "height": h}
        if method == "session.stop":
            ev = self.sessions.pop(str(p.get("sessionId") or ""), None)
            if ev:
                ev.set()
            return {"ok": True}
        if method in ("session.quality", "session.keyframe"):
            return {"ok": True}
        raise NotImplementedError(f"unsupported method: {method}")


def main() -> None:
    drv = CustomStreamDriver()
    for line in sys.stdin:
        if not line.strip():
            continue
        req = json.loads(line)
        rid = req.get("id")
        try:
            res = drv.dispatch(str(req.get("method") or ""), req.get("params") or {})
            if rid is not None:
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "result": res}) + "\n")
        except Exception as exc:  # noqa: BLE001
            if rid is not None:
                code = -32601 if isinstance(exc, NotImplementedError) else -32603
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "error": {"code": code, "message": str(exc)}}) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
```

#### Go / TypeScript SDK 极简入口参考

如果你更偏好静态编译二进制或 Node.js，可直接复用公开仓 [`drivers/sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/sdk) 中的零依赖 SDK：

::: code-group
```go [Go (drivers/sdk/atdp_sdk.go)]
srv := NewATDPServer("driver-custom-go", "Custom Go Driver", "1.0.0", []string{"stream"})
srv.Handle("session.start", func(raw json.RawMessage) (any, error) {
    var p struct {
        SessionID  string `json:"sessionId"`
        StreamAddr string `json:"streamAddr"`
    }
    _ = json.Unmarshal(raw, &p)
    go func() {
        cli, err := DialLoopbackStream(p.StreamAddr, 5*time.Second)
        if err != nil { return }
        defer cli.Close()
        _ = cli.SendFrame(EncodeScreenMetaFrame(uint64(time.Now().UnixMicro()), ScreenMeta{CodedWidth: 720, CodedHeight: 1280, PhysicalWidth: 720, PhysicalHeight: 1280}))
        // 持续调用 cli.SendFrame(EncodeJPEGFrame(uint64(time.Now().UnixMicro()), jpegBytes))
    }()
    return map[string]any{"accepted": true, "sessionId": p.SessionID, "codec": "jpeg"}, nil
})
_ = srv.ServeStdio()
```

```ts [TypeScript / Node.js (drivers/sdk/atdp_sdk.ts)]
import { ATDPDriverHost, ATDPStreamClient } from "./atdp_sdk";

const host = new ATDPDriverHost({
  driverId: "driver-custom-ts",
  name: "Custom TS Driver",
  version: "1.0.0",
  capabilities: ["stream"],
});

host.register("session.start", async (params) => {
  const client = await ATDPStreamClient.connect(String(params.streamAddr));
  client.sendScreenMeta(720, 1280, 0);
  // 持续调用 client.sendJpeg(jpegBytes) 推送画面帧
  return { accepted: true, sessionId: params.sessionId, codec: "jpeg" };
});

host.serve();
```
:::

#### 本地独立冒烟测试与 SHA-256 计算

```bash
# 1. 无需启动 AeroTest 服务端，直接测试 Channel A 握手与心跳
printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n{"jsonrpc":"2.0","id":2,"method":"health","params":{}}\n' \
  | python3 -u ~/.aerotest/drivers/driver-custom-stream/driver.py

# 2. 计算入口文件真实 SHA-256 并填入 plugin.json -> driver.sha256.default
shasum -a 256 ~/.aerotest/drivers/driver-custom-stream/driver.py
```

---

## 4. 硬性限制与三层安全红线

所有插件、规则包与外部驱动在解析、导入、网络拉取与运行时均受 AeroTest 硬性边界约束，任何违规会在加载阶段被直接拒绝。

### 4.1 标识符、清单与视觉硬约束

| 约束对象 | 硬性规则 | 说明 |
| :--- | :--- | :--- |
| 插件 `id` | 正则 `^[a-z0-9][a-z0-9_-]{1,62}$` | 长度 2–63 字符，小写字母/数字开头，仅允许小写字母、数字、`_`、`-`；离线导入目录名与市场条目 `id` 均强制校验 |
| 工具 `tools[].name` | 正则 `^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$` | 长度 1–64 字符；暴露至 MCP 时自动格式化为 `plugin_<pluginSlug>__<toolName>` |
| 规则包 `rom-quirks` 独立 `id` | 正则 `^[a-z0-9][a-z0-9._-]{1,63}$`（禁 `..`） | 与 `~/.aerotest/quirks/<id>.json` 文件名保持一致；入驻 `registry.json` 时市场条目 `id` 须满足上方插件 `id` 正则 |
| 面板标签 `ui.title` | **`<= 14` 字符，严禁装饰性 Emoji** | 防止窄栏 Tab 截断并遵循 Precision Studio 工业风，图标统一使用单色内联 SVG |
| 清单文件体积 | **`<= 1 MiB`** | `plugin.json` / `plugin.yaml` / `plugin.yml` 单文件上限 |

### 4.2 路径安全、离线包与远程拉取硬上限

1. **相对路径安全（零例外）**：`ui.entry`、`driver.entry[*]`、`tools[].scriptPath`、`hooks[].scriptPath` 以及离线包内所有文件路径均执行严格校验：
   - **禁止**绝对路径（`/` 或 `\` 开头）；
   - **禁止** Windows 盘符前缀（如 `C:\...`）；
   - **禁止** `..` 父目录穿越段与解析后逃逸出插件根目录；
   - **禁止** `NUL`（`\x00`）字节；
   - **禁止**符号链接（symlink）与非普通文件（解压时拒收软链，运行时经 `EvalSymlinks` 二次复验）。
2. **离线 `.atplugin` / `.zip` 导入硬上限**：
   - 压缩包体积上限：**`<= 50 MiB`**；
   - 总解压字节上限：**`<= 50 MiB`**（声明值前置检查 + 流式解压实时硬截断双重防 Zip Bomb）；
   - 文件条目总数上限：**`<= 500`**；
   - 必须包含根目录（或单层包裹目录）下的唯一 `plugin.json` / `plugin.yaml` / `plugin.yml`；先在隔离临时目录解压校验通过后再**原子替换**，失败自动回滚。
3. **远程拉取与出站 SSRF 防护**：
   - 远程市场索引（`registry.json`）与远程规则包（`syncUrl`）拉取体积上限：**`<= 2 MiB`**，且**默认 100% 离线零外联**（仅手动触发刷新/同步时发起请求）；
   - 强制 **SSRF 阻断**：仅允许 `http://` / `https://`（禁 URL 凭据 `user:pass@`）、禁用环境变量代理绕过、拨号前实时解析校验目标 IP（防 DNS 重绑定）：
     - **无条件永久阻断**：云元数据与链路本地地址（`169.254.0.0/16`、`fe80::/10`、`100.100.100.200` 及 `metadata.google.internal`、`metadata.goog`、`metadata`、`instance-data`）、未指定地址（`0.0.0.0` / `::`）与多播地址；
     - **默认阻断内网/回环/CGNAT**：`127.0.0.0/8`、`::1`、`localhost` / `*.local`、RFC1918 私有网段、IPv6 ULA、CGNAT（`100.64.0.0/10`）；仅 Webhook 集成插件支持由服务端管理员通过 `AEROTEST_WEBHOOK_ALLOW_PRIVATE_CIDRS` 显式放行指定企业内网 CIDR；
     - HTTP 重定向最多 **`<= 3` 跳**，禁止 `HTTPS -> HTTP` 协议降级，跨域重定向自动剥离敏感请求头。

### 4.3 三层安全隔离与运行时红线（Tier A / Tier B / Tier C）

#### Tier A · `declarative`（纯 JSON/YAML 零代码）
- 适用于 `rom-quirks` 与 `automation-step`（`preset-skill`）。
- 仅作为结构化数据解析，**零代码执行**，通过严格 Schema 校验后热加载生效。

#### Tier B · `sandbox`（受限沙盒 + 7 项最小权限白名单 + 存储隔离）
- 适用于 `studio-panel`（`ui-panel`）与 `integration`（`webhook-tool`）。
- 工作台面板强制渲染在 **`<iframe sandbox="allow-scripts">`** 中（不赋予 `allow-same-origin`，完全隔绝宿主 Cookie、DOM 与存储）。
- 仅开放 `plugin.json` 明确声明的 **7 项标准最小权限白名单**（未声明的 RPC 一律返回 `PERMISSION_DENIED`）：

| 权限标识 | 允许调用的 RPC 方法 | 安全约束 |
| :--- | :--- | :--- |
| `device:read` | `device.getActive` | 仅返回当前选中设备元数据 |
| `ui-tree:read` | `uiTree.capture` | 只读抓取当前页面结构化控件树 |
| `screenshot:read` | `screenshot.capture` | 只读获取当前屏幕预览图 |
| `device:act` | `device.act` | 推荐携带 `refId` + `snapshotId` 防误触；只读嵌入或锁屏态自动拒绝 |
| `network:read` | `network.listRecent` | 只读查询近期抓包摘要（最多 100 条） |
| `clipboard:write` | `clipboard.writeText` | 经宿主安全桥写入剪贴板（兼容内网非 HTTPS 环境） |
| `storage:plugin` | `storage.get` / `storage.set` | 插件独立隔离 KV 存储，按 `workspaceId + pluginId` 分区隔离 |

- **插件 KV 存储配额硬上限**：单 Key `<= 128` 字符、单 Value `<= 64 KiB`、单插件最多 **`64`** 个 Key、总占用 **`<= 256 KiB`**。

#### Tier C · `native-process`（ATDP v1 外部原生驱动进程）
- 适用于 `device-driver`，以独立操作系统子进程运行，仅限 `stdin/stdout` 与本机回环 `127.0.0.1` TCP 通信（单帧 `12 B .. 16 MiB`）。
- **四态信任与验签机制**：
  1. **`official_verified`**：入口文件实算 SHA-256 与清单一致，且通过内置 **Ed25519 官方公钥** 验签；
  2. **`user_authorized`**：管理员核对实算 SHA-256 后在扩展中心显式二次授权（或调用 `POST /api/v1/drivers/{id}/trust`），以 `0600` 权限原子持久化至 `<dataDir>/trusted-drivers.json`（`{"<driver-id>": "<64位小写sha256>"}`）；
  3. **`untrusted`**：磁盘发现但未签名且未授权，**禁止启动**；
  4. **`hash_mismatch`**：磁盘文件哈希与清单或已授权哈希不一致（文件被修改/篡改），**立即阻断启动与设备绑定**。
- **启动前 TOCTOU 复验防篡改**：每次拉起驱动进程前，宿主都会重新计算磁盘入口文件 SHA-256 并复验信任状态，彻底杜绝「授权后偷换文件」的 TOCTOU 攻击。
- **看门狗心跳与 3 次连续失败自动熔断**：
  - 启动握手超时 **`5s`**；运行期看门狗定时探测 `health`（默认每 `15s`，超时 `3s`，稳定运行 `30s` 后清空失败计数）；
  - 当驱动**连续启动失败、异常崩溃或心跳失败达到 3 次**，自动触发熔断置为 **`degraded: true`**，AeroTest 立即自动回退至内置核心驱动，保障真机远控与测试任务不中断。

---

## 5. 故障驱动 30 秒创建与开源市场提 PR 流程

AeroTest 将「排障 -> 找插件 -> AI 写插件 -> 热加载验证 -> 开源反哺」打通为完整闭环：

### 第 1 步：故障卡片自动寻插件 + AI 联合寻插件

当真机连接、投屏、装包、控件树或接口诊断报错时，三层故障诊断卡片会立即执行三路联合推荐：

1. **0ms 本地规则即时推荐**：根据错误码（如 `BLACK_SCREEN`、`UI_TREE_EMPTY`、`INSTALL_CONFIRM_POPUP`）即时给出对应官方插件；
2. **后台静默市场匹配**：自动请求 `GET /api/v1/plugins/recommend` 结合 `errorCode`、报错摘要与设备 `platform` / `brand` / `model` 检索匹配扩展，并标注「已安装 / 可安装」状态；
3. **AI 自动诊断联合推荐**：点击 **「AI 自动诊断」** 后，规则引擎或 LLM 会进一步结合完整堆栈与日志给出「AI 推荐」插件与定制化的插件创建方案。

### 第 2 步：30 秒生成专属插件草稿

若市场尚无现成插件，展开故障卡片中的 **「找插件指南 / 创建专属兼容插件」**，系统已自动完成分类判断、建议 ID、能力槽与敏感信息脱敏：

1. 先点 **「去插件市场按关键词查找」** 二次确认无重复插件；
2. 点击 **「复制 AI 写插件提示词」**，粘贴到 Cursor / Claude Code / Codex / Trae / Antigravity 或 AeroTest AI 工作台，30 秒生成完整目录与可运行源码；
3. 或点击 **「预填草稿去创建插件」**，一键跳转至扩展中心并自动预填合法的清单草稿。

### 第 3 步：本地放置热加载或拖拽 `.atplugin` 离线导入

根据插件类型选择最快捷的本地生效方式：

- **直接放入本地目录热加载**：
  - `rom-quirks` -> `~/.aerotest/quirks/<id>.json`，调用 `POST /api/v1/quirks/reload`；
  - `studio-panel` / `automation-step` / `integration` -> `~/.aerotest/plugins/<plugin-id>/`，在 **扩展（`Cmd+6` / `Alt+6`）** 点击 **「重新加载本地插件」**；
  - `device-driver` -> `~/.aerotest/drivers/<driver-id>/`，在 **扩展 -> 外部设备驱动** 核对入口文件 SHA-256 并完成二次授权，随后为目标真机绑定对应能力槽。
- **拖拽 `.atplugin` / `.zip` 离线导入**：将插件目录打包为 `.atplugin` 或 `.zip`（`<= 50 MiB`、`<= 500` 文件），直接拖拽进扩展中心导入区，系统自动校验安全红线并按分类自动落入 `drivers/` 或 `plugins/` 且触发热重载。

### 第 4 步：向 `aerotest-public` 提 PR 注册进 `registry.json`

本地真机验证稳定后，欢迎将通用插件贡献到开源生态仓 [`yingshuaichen/aerotest`](https://github.com/yingshuaichen/aerotest)，让全球遇到同类故障的团队都能在报错卡片里**自动被推荐安装你的插件**：

1. Fork 并克隆 `https://github.com/yingshuaichen/aerotest`；
2. 将脱敏后的插件放入对应目录：
   - 设备驱动：`drivers/<id>/`（含 `plugin.json`、入口脚本/源码与 `README.md`）
   - ROM 规则包：`device-quirks/<platform>-<vendor>.json`（同步更新 `device-quirks/index.json`）
   - 调试面板/其他插件：`plugins/<id>/`（含 `plugin.json` 与 `index.html`）
3. 计算清单或入口文件的真实 SHA-256：`shasum -a 256 <file>`；
4. 在仓库根目录 **`registry.json`** 的 `plugins` 数组中新增条目，**务必准确填写 `diagnosticTriggers` 与 `deviceMatcher`**，这样故障卡片和 `/api/v1/plugins/recommend` 才能自动匹配推荐：

```json
{
  "id": "driver-acme-stream-fallback",
  "name": "AcmeOS Compatible Stream Fallback Driver",
  "version": "1.0.0",
  "author": "Your Name or Team",
  "category": "device-driver",
  "kind": "device-driver",
  "trustTier": "native-process",
  "description": "Overrides the stream slot for AcmeOS Android devices when hardware H.264 encoding outputs black frames.",
  "platforms": ["android"],
  "capabilities": ["stream"],
  "diagnosticTriggers": [
    "H264_ENCODER_FAILED",
    "BLACK_SCREEN",
    "STREAM_DISCONNECTED"
  ],
  "deviceMatcher": {
    "platforms": ["android"],
    "brands": ["acme"],
    "models": ["*"],
    "priority": 60
  },
  "downloadUrl": "https://raw.githubusercontent.com/yingshuaichen/aerotest/main/drivers/driver-acme-stream-fallback/plugin.json",
  "repoPath": "drivers/driver-acme-stream-fallback",
  "sha256": "<64-char-lowercase-hex-sha256>",
  "official": false
}
```

### PR 提交前自检清单

- [ ] `id`、`tool.name`、`ui.title` 全部符合正则与长度约束，无装饰性 Emoji；
- [ ] 无硬编码内网域名、Token、密钥、真实手机号或私有业务敏感数据；
- [ ] `studio-panel` 零外链 CDN、支持浅色/深色双主题且已实现 `hostOrigin` 锁定；
- [ ] `device-driver` 调试日志全部写 `stderr`，已通过独立 `handshake` / `health` CLI 冒烟测试，且已更新真实 `sha256`；
- [ ] `registry.json` 已补充准确的 `diagnosticTriggers` 与 `deviceMatcher`，并在 PR 描述中注明已验证的真机型号、系统版本与复现步骤。
