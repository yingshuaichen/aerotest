# API、CLI 与二进制通信协议参考

面向自动化脚本、CI 集成与内部平台对接的 `v1.5.13` 精简技术速查手册。

---

## 1. 认证方式

- **本机回环（`127.0.0.1`）**：默认免密本地管理员直连。
- **局域网 / Server 模式**：调用 `POST /api/v1/auth/login` 获取 JWT，并在请求头携带 `Authorization: Bearer <jwt>`（可选 `X-AeroTest-Workspace: <wsId>`）。
- **WebSocket 连接**：先通过 `POST /api/v1/auth/ws-ticket` 换取一次性短期票据，再以 `?ticket=` 参数建立 WS。
- **CI Webhook**：调用 `POST /api/v1/webhooks/suites/{id}/trigger` 时传入 `X-AeroTest-Webhook-Token`。

---

## 2. 核心 REST 与 WebSocket 接口（`/api/v1`）

### 系统与认证
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | 健康检查、版本号、发行版形态与存储驱动 |
| `GET` | `/api/v1/auth/mode` | 查询认证模式（`loopback`/`password`）与初始化状态 |
| `POST` | `/api/v1/auth/setup` · `/login` · `/logout` · `/ws-ticket` | 初始化管理员、登录登出与 WS 票据签发 |
| `GET` | `/api/v1/events` | **[WS]** 实时设备热插拔与租约状态推送 |
| `GET` | `/api/v1/diagnostics/bundle.zip` | 下载自动脱敏的系统诊断压缩包 |

### 设备、应用、隧道与远控会话
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` / `PATCH` | `/api/v1/devices`（`/{serial}`） | 列出设备或修改备注名称 |
| `GET` / `POST` | `/api/v1/devices/{serial}/preview` | 读取或刷新设备实时缩略图 |
| `GET` / `POST` / `DELETE` | `/api/v1/devices/{serial}/apps`（`/install`、`/{pkg}/launch`、`/{pkg}/stop`、`/{pkg}`） | 查询、安装（`.apk`/`.ipa`/`.hap`）、启停与卸载应用 |
| `GET` / `POST` | `/api/v1/devices/{serial}/files`（`/list`、`/pull`） | 真机文件管理——浏览设备目录、上传测试文件与下载设备文件 |
| `GET` / `PUT` | `/api/v1/devices/{serial}/driver` | 查询或配置单台设备的 `ATDP v1` 外部驱动能力槽覆盖（`capabilityOverrides` / `capability` + `driverId`） |
| `GET` | `/api/v1/devices/{serial}/ui-hierarchy` | 获取多平台统一 UI 控件树 |
| `GET` | `/api/v1/devices/{serial}/logcat` · `/shell` · `/webview/cdp` | **[WS]** 实时日志（`logcat`/`hilog`）、Shell 终端与 WebView CDP |
| `POST` | `/api/v1/devices/{serial}/ios/wda/launch` | macOS 本机一键托管启动 iOS WDA |
| `GET` | `/api/v1/devices/{serial}/tunnel` | **[WS]** 透明远程真机隧道（`adb` / `ios_wda` / `harmony_hdc`） |
| `POST` / `DELETE` | `/api/v1/sessions`（`/{sessionId}`） | 申请或释放设备独占远控租约 |
| `GET` | `/api/v1/sessions/{sessionId}/stream` | **[Binary WS]** 12 字节音视频与控制复用流 |
| `POST` | `/api/v1/sessions/{sessionId}/webrtc/offer` | WebRTC P2P SDP 协商接口 |

### 多机矩阵、同步墙与诊断实验室
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `POST` | `/api/v1/fleet/batch` · `/batch-install` | 多机并发批量运维与并发装包启动 |
| `GET` / `POST` / `DELETE` | `/api/v1/sync-groups`（`/{id}`、`/{id}/dispatch`、`/{id}/health`） | 1 控 N 同步组管理与异常健康轮询 |
| `GET` | `/api/v1/diagnostics/devices/{serial}/state` · `/events` | 读取诊断状态与 **[SSE]** 实时事件流 |
| `POST` / `GET` | `/api/v1/diagnostics/devices/{serial}/perf/{start,stop,clear,export}` | 启停实时性能采样与导出 CSV/JSON |
| `POST` / `PUT` / `GET` | `/api/v1/diagnostics/devices/{serial}/net/{start,stop,config,har}` | 启停抓包、切换弱网/Mock 规则与导出 HAR |
| `POST` | `/api/v1/devices/{serial}/forensics-bundle` | 一键导出脱敏故障取证包（JSON 或 `?format=zip`） |

### 自动化测试、AI 引擎、MCP 与插件
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/automation/projects` · `/suites` · `/test-cases` · `/elements` | 管理测试工程、套件、用例与元素库 |
| `GET` | `/api/v1/automation/cases/{id}/yaml` · `/projects/{id}/export` | 导出单条 YAML 用例或整套工程包 |
| `POST` | `/api/v1/test-cases/{id}/run` · `/automation/suites/{id}/run` | 在多台设备上并发执行用例或测试套件 |
| `POST` | `/api/v1/webhooks/suites/{id}/trigger` | CI/CD Webhook 触发入口 |
| `GET` / `PUT` | `/api/v1/ai/config` | 配置自带模型或企业内网大模型网关 |
| `POST` | `/api/v1/ai/generate-case` · `/generate-mock` · `/diagnose-logs` | AI 生成用例、自然语言 Mock 与日志诊断 |
| `POST` | `/api/v1/ai/diagnose-error` | 全站三层人话报错诊断 + 联合寻插件（同步返回 `recommendedPlugins` 与 `pluginCreationGuide`） |
| `GET` / `POST` | `/api/v1/harness/sessions`（`/presets`、`/{id}/events`、`/steer`、`/export-case`） | AI 工作台会话控制与 YAML 导出 |
| `GET` / `POST` / `DELETE` | `/api/v1/visual/baselines`（`/{id}`、`/compare`、`/{id}/approve`、`/diffs`） | 视觉回归基线管理、纯 Go 热力图比对与一键批准更新 |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/alerts/channels`（`/{id}`、`/{id}/test`、`/deliveries`） | 飞书 / 钉钉 / 企业微信 / Slack / Webhook 告警通道与投递审计 |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/v1/patrols`（`/{id}`、`/{id}/trigger`、`/{id}/runs`、`/cron-preview`） | 定时 Cron 巡检管理、即时触发与执行记录 |
| `POST` | `/api/v1/mcp` | Streamable HTTP MCP JSON-RPC 2.0 端点（`?profile=readonly\|standard\|full`，**14 / 35 / 37** 个内置工具） |
| `GET` / `PUT` / `POST` / `DELETE` | `/api/v1/mcp/profile` · `/mcp/connectors` · `/plugins`（`/reload`） | 管理 MCP 权限档位、外部连接器与本地/工作区插件 |
| `GET` | `/api/v1/plugins/marketplace` | 浏览 100% 离线内置的 18 项开源市场目录（`?category=&refresh=true&registryUrl=`） |
| `GET` | `/api/v1/plugins/recommend` | 按故障码/消息/平台/品牌推荐匹配插件或驱动并返回 `creationGuide`（`?errorCode=&message=&platform=&brand=&model=`） |
| `POST` | `/api/v1/plugins/import-archive` | 离线导入 `.atplugin`/`.zip` 扩展包（`multipart/form-data` 字段 `file`/`archive` 或裸 `application/zip`，自动路由驱动至 `<dataDir>/drivers/`） |
| `GET` | `/api/v1/drivers` | 列出 `<dataDir>/drivers/` 下已发现的 `ATDP v1` 外部驱动、SHA-256 摘要与四态信任状态 |
| `POST` | `/api/v1/drivers/{id}/trust` | 授予或吊销 `ATDP v1` 外部驱动的显式 SHA-256 信任（`{"trusted":true,"sha256":"...","note":"..."}` 或 `{"revoke":true}`） |
| `GET` | `/api/v1/quirks` · `/api/v1/quirks/match` | 查看已加载的 `device-quirks` 规则包或按 `?platform=&brand=&model=&os=` 匹配机型兼容规则 |
| `POST` | `/api/v1/quirks/reload` | 热重载本地 `<dataDir>/quirks/` 规则覆盖，或通过 `{"syncUrl":"https://..."}` 按需安全同步规则包 |
| `GET` / `POST` | `/api/v1/skills`（`/import-md`、`/{id}/export-md`、`/{id}/fork`） | 管理 12+ 套双栖 `SKILL.md` 技能模板、Markdown 导入导出与团队派生 |
| `POST` | `/api/v1/embed/tokens` | 签发短期作用域 `at_emb_...` 令牌用于系统无缝嵌入（整站与单页无框模式） |

### Enterprise 企业旗舰版（`AERO1` 集群许可）
| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `*` | `/api/v1/ee/{workspaces,sso,approvals,watermark,audit-logs,license}` | 多租户 RBAC、SSO、借机审批、动态盲水印、审计日志与离线授权 |
| `*` | `/wd/hub/*` | 纯 Go W3C WebDriver 兼容网关（平滑运行存量 WebDriver 脚本） |

---

## 3. 统一 CLI 子命令速查（`aerotest`）

| 子命令 | 常用参数 |
| :--- | :--- |
| **`up`** | `aerotest up [--listen 127.0.0.1:8080]` *（启动工作台；`Team` 局域网共享可指定 `--listen 0.0.0.0:8080`）* |
| **`doctor`** | `aerotest doctor [--json]` *（一键检测 USB 驱动、ADB/iOS/HDC 工具链与主机健康状态）* |
| **`devices`** | `aerotest devices [--json]` *（以结构化 JSON 查询在线移动真机）* |
| **`skill install`** | `aerotest skill install [--target cursor\|claude-code\|codex\|trae\|antigravity] [<slug>]` *（安装双栖 `SKILL.md`）* |
| **`run`** | `aerotest run <file.yaml> [--server URL] [--token TOK] [--serial s1,s2] [--wait] [--junit report.xml]` *（退出码：`0` 通过、`1` 失败、`2` 参数/连接错误）* |
| **`mcp`** | `aerotest mcp [--server URL] [--token TOK] [--workspace WS]` *（stdio JSON-RPC 代理）* |
| **`mcp install`** | `aerotest mcp install --client cursor\|claude-code\|claude-desktop\|trae\|antigravity\|print [--scope user\|project] [--dry-run] [--uninstall]` |
| **`connect`** | `aerotest connect <serial> [--target auto\|adb\|ios_wda\|harmony_hdc] [--port 0]` *（透明远程真机隧道）* |
| **`plugin list`** | `aerotest plugin list [--category <cat>] [--drivers] [--offline] [--json]` *（列出已安装插件与 `ATDP v1` 外部设备驱动）* |
| **`plugin search`** | `aerotest plugin search [query] [--category <cat>] [--refresh] [--registry-url URL] [--offline] [--json]` *（搜索开源插件市场）* |
| **`plugin recommend`** | `aerotest plugin recommend [--error-code CODE] [--message MSG] [--platform P] [--brand B] [--offline] [--json]` *（按报错码或机型推荐插件/驱动）* |
| **`plugin trust`** | `aerotest plugin trust <driver-id> [--revoke] [--sha256 HEX] [--note TEXT]` *（授予或吊销 `ATDP v1` 驱动的 SHA-256 信任）* |
| **`plugin reload`** | `aerotest plugin reload [--json]` *（热重载 AeroTest Server 本地磁盘插件）* |
| **`auth reset-password`** | `aerotest auth reset-password --user <username> [--password-stdin \| --password PWD] [--data-dir DIR] [--db PATH]` *（直接操作本地 SQLite 应急重置账号密码并吊销旧会话）* |
| **`upgrade`** | `aerotest upgrade` *（SHA-256 校验与镜像加速的一键原地原子自更新）* |
| **`aerotest-agent --data-dir`** | `aerotest-agent --data-dir <dir> ...` *（指定副节点/集群节点数据目录以加载 `<dataDir>/drivers/` `ATDP v1` 外部驱动与 `trusted-drivers.json`，支持环境变量 `AEROTEST_DATA_DIR`）* |

---

## 4. 12 字节二进制流帧结构（v1）

`/api/v1/sessions/{sessionId}/stream` 上的每条二进制消息以固定 12 字节大端头起始：

| 字节偏移 | 字段 | 类型 | 说明 |
| :--- | :--- | :--- | :--- |
| `0` | `Version` | `uint8` | 协议版本，固定 `0x01` |
| `1` | `FrameType` | `uint8` | 上行 `0x01..0x09` · 下行 `0x10..0x17` |
| `2..3` | `Flags` | `uint16` | 旋转角度、触控/按键动作、帧率或硬件指令码 |
| `4..11` | `TimestampUs` | `uint64` | 微秒级时间戳 |
| `12..N` | `Payload` | `[]byte` | 具体帧载荷 |

- **上行帧（`0x01`–`0x09`）**：`0x01` H.264 SPS/PPS · `0x02` 关键帧 · `0x03` P 帧 · `0x04` 屏幕元数据 · `0x05` 剪贴板 · `0x06` Pong · `0x07` JPEG 帧 · `0x08` 音频配置 · `0x09` 音频包。
- **下行帧（`0x10`–`0x17`）**：`0x10` 触控 · `0x11` 滚轮 · `0x12` 按键 · `0x13` 文本注入 · `0x14` 写剪贴板 · `0x15` 切换画质 · `0x16` Ping · `0x17` 硬件快捷指令（`1` 旋转、`2` 息屏、`3` 亮屏、`4` 下拉通知、`5` 音量+、`6` 音量-、`7` 静音）。
