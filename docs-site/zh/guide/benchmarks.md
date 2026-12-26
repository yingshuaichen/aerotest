# 性能基准与竞品对比

AeroTest 提供一套**零外部依赖、完全可复现的性能基准与评测套件**（[`benchmarks/`](https://github.com/yingshuaichen/aerotest/tree/main/benchmarks)，仅需 Node.js `>= 22`），帮助研发与测试团队在自己的物理真机上客观验证 AI Token 效率、控件树采集延迟、长稳可靠性（MTBF）以及综合架构与 TCO 成本。

::: info 评测诚信原则（零伪造真机跑分）
AeroTest **绝不伪造任何「看似在真机上跑出来的」实验室榜单**。所有基准输出均严格区分三类模式并写入报告元数据：
1. **确定性结构测算**（`mode: "fixture"`）：由 [`run-token-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-token-benchmark.mjs) 直接基于开源多屏移动 UI 夹具、精确 UTF-8 字节数与公开 Token 换算公式实时算得，任何人运行结果完全一致。
2. **自有真机实测**（`mode: "live"`）：当你连接物理手机并执行 `--live http://127.0.0.1:8080 --serial <SERIAL>` 或 [`run-soak-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-soak-benchmark.mjs) 时，直接采自你的真实硬件。
3. **离线 CI 干跑校验**（`mode: "dry-run"`）：仅用于离线 CI 验证命令行与统计逻辑，输出中带有显式合成数据警示，绝不可作为真机指标引用。
:::

---

## 1. 确定性 Token 效率对比：`#E1` 紧凑控件树 vs. 原始 XML vs. 纯视觉截图

主流移动 AI 测试路线面临显著的 Token 与时延墙：直接喂给大模型未经裁剪的 `uiautomator` / WDA 全量 XML 会淹没上下文窗口，而每步上传高清截图的纯视觉方案则 Token 消耗高、延迟大且在 `FLAG_SECURE` 支付/密码页完全失明。AeroTest 仅提取当前屏幕可见的可交互控件并编排为极简 `#E1..#En` 编号，配合 `snapshotId` 防弹窗误触校验；探索跑通后还可一键固化为声明式 YAML，在 CI 回归中实现 **0 LLM Token** 确定性回放。

### 3 场景多屏夹具实算结果（运行 `node benchmarks/run-token-benchmark.mjs` 原样复现）

以下数据均由 [`benchmarks/run-token-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-token-benchmark.mjs) 对内置 3 组典型多屏场景（共 9 个页面）直接确定性计算得出：

| 测试场景 | 分辨率 | 页面数 | AeroTest `#E1`（字节 / Token） | 原始 XML 全量（字节 / Token） | OpenAI 高清视觉（Token） | Claude 视觉（Token） | `#E1` 较原始 XML 节省 | `#E1` 较 OpenAI 视觉节省 |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **电商商详 → 购物车 → 结算**（`ecommerce_checkout`） | `1080×2400` | 3 | 1,377 B / **344** | 19,268 B / 4,816 | 1,445 | 1,477 | **-92.86%** | **-76.19%** |
| **社交信息流 → 帖子详情 → 评论抽屉**（`social_feed_scroll`） | `1080×2400` | 3 | 1,637 B / **410** | 18,511 B / 4,628 | 1,445 | 1,477 | **-91.14%** | **-71.63%** |
| **应用设置 → 隐私权限 → 系统授权弹窗**（`settings_permission_flow`） | `720×1280` | 3 | 991 B / **248** | 16,544 B / 4,136 | 1,105 | 1,229 | **-94.00%** | **-77.56%** |
| **3 场景均值** | 混合（720p 与 1080p） | 共 9 屏 | **334 tok/步** | 4,527 tok/步 | 1,332 tok/步 | 1,394 tok/步 | **-92.62%** | **-74.92%** |

### 10 步完整业务链路累计感知 Token 对比

| 方案路线 | 10 步累计感知 Token | 工程影响与边界说明 |
| :--- | ---: | :--- |
| **AeroTest 固化 YAML 回放（CI 第 2..N 次运行）** | **0** | 结构化定位 + 纯 Go 元素快照兜底确定性回放，CI 回归零模型消耗 |
| **AeroTest `#E1` 紧凑控件树（AI 探索阶段）** | **3,340** | 每步附带 `snapshotId` 防突发弹窗误触（`409 SNAPSHOT_STALE`）；仅在需视觉审计时按需截图 |
| **纯视觉截图（OpenAI GPT-4o `detail: high`）** | 13,320 | 每步 1 帧（`720×1280` 为 `1,105` tok，`1080×2400` 为 `1,445` tok）；`FLAG_SECURE` 黑屏页失效 |
| **纯视觉截图（主流 VLM 常见区间）** | 11,000–16,000 | 主流多模态大模型单帧常见 `1,100–1,600` tokens/帧 |
| **纯视觉截图（Claude Vision）** | 13,940 | 长边缩放至 `≤ 1568px` 后按 `ceil((w * h) / 750)` 计算（720p `1,229`、1080×2400 `1,477`、1080×1920 `1,844`） |
| **原始 Android XML 控件树全量直传** | 45,270 | 包含大量无交互容器嵌套、分割线与系统状态栏冗余节点 |

### 公开透明的计算公式

- **文本 Token（JSON / XML）**：统一按 `ceil(chars / 4)` 估算（`--json` 同时输出精确 UTF-8 字节与字符数，便于按任意特定分词器自行重算）。
- **OpenAI GPT-4o / GPT-4.1 高清视觉分块**：先等比缩放至 `2048×2048` 内，再将短边缩放至 `≤ 768px`，按 `512×512` 计块 → `85 + 170 * tiles`（`720×1280` 为 6 块 = `1,105` tok；`1080×1920` 为 6 块 = `1,105` tok；`1080×2400` 为 8 块 = `1,445` tok）。
- **Anthropic Claude 视觉公式**：长边等比缩放至 `≤ 1568px` → `ceil((w * h) / 750)`。

---

## 2. 架构复杂度、平台覆盖与 TCO 竞品对比矩阵

下表基于**可公开核验的架构属性、运行时依赖、协议能力与商业定价模式**，客观对比 AeroTest `v1.5.1` 与 7 款主流移动测试/云真机方案（完整选型建议与真机实测记录表见 [`benchmarks/compare-matrix.md`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/compare-matrix.md)）：

| 对比维度 | **AeroTest（`v1.5.1`）** | **Appium 2** | **Maestro** | **Midscene.js** | **mobile-mcp** | **Airtest / Poco** | **Sonic Cloud / OpenSTF** | **BrowserStack / Sauce Labs** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **部署体积与运行依赖** | **纯 Go 单文件二进制**或原生桌面端；内置 SQLite（`Personal`/`Pro`/`Team`），零 JVM/Node/Python 依赖；Enterprise 支持 PG + Redis + Helm 高可用。 | Node.js + Appium 服务 + 各端驱动（`UiAutomator2`/`XCUITest`）+ Android SDK/Java + Xcode/WDA。 | Java/JVM + Maestro CLI + `adb` / Xcode 工具链。 | Node.js + Playwright/ADB/iOS 桥接 + 外部多模态 VLM API Key。 | Node.js（`npx`）MCP 服务 + 本地 `adb`/`simctl`/WDA。 | Python + OpenCV（`cv2`）+ `airtest`/`pocoui` + 可选 AirtestIDE。 | 多服务集群（OpenSTF：Node + RethinkDB + ZeroMQ；Sonic：Java 微服务 + MySQL + Redis + Agent）。 | 公有云 SaaS（零本地硬件）；访问内网测试环境需公网出站与代理隧道。 |
| **系统与国产 ROM 覆盖** | **Android（4.4–16+）**、**iOS（15–26+ 与模拟器）**、**HarmonyOS NEXT（API 12+）**；内置 8 份 `device-quirks` 规则包覆盖小米 HyperOS、华为 EMUI、荣耀 MagicOS、OPPO/vivo 等装包与权限弹窗自动放行。 | Android 与 iOS 为一等公民；鸿蒙依赖社区插件；国产 ROM 弹窗需自行编写适配逻辑。 | Android 与 iOS 流畅；暂无原生 HarmonyOS NEXT 与国产 ROM 装包弹窗规则库。 | Web、Android 与 iOS；鸿蒙需自行桥接；弹窗依赖 VLM 提示词处理。 | 本地 Android 与 iOS 真机/模拟器；无 HarmonyOS NEXT 及国产 ROM 规则库。 | Android、iOS 与 Windows；在国内游戏与国产机型生态成熟；鸿蒙依赖社区扩展。 | Android 与 iOS（Sonic 亦支持鸿蒙）；适合自建机墙，但跨端多服务运维较重。 | 海外 Android/iOS 真机库存庞大；HarmonyOS NEXT 与国内定制 ROM 机型覆盖稀缺。 |
| **实时投屏与人机互斥接管** | **亚 40ms 60fps H.264 投屏** + 多标签流池 + 2/3/4 列真机墙 + 严格 **4 态控机互斥锁**（`IDLE`/`AI_DRIVING`/`WAITING_HUMAN`/`HUMAN_MANUAL`）+ `FLAG_SECURE` 1:1 模拟盖板。 | 无内置实时远控与人机接管锁（无头 WebDriver 执行）。 | 无内置网页远控或人机互斥锁（侧重 CLI 回放；Maestro Cloud 提供录屏）。 | 提供可视化执行回放报告；无 60fps 多人远控或硬件互斥锁。 | 无交互式远控画布或人机接管锁（仅提供 MCP 工具调用）。 | AirtestIDE 画面预览（MJPEG/minicap）；无多人浏览器设备池或 AI 互斥锁。 | 支持网页远控与人工占机锁；不具备 AI Agent 断点挂起（`WAITING_HUMAN`）与交回机制。 | 支持公有云网页手测与自动跑测分离；受跨地域网络时延影响，无本地 USB 60fps 与 AI 途中接管。 |
| **核心元素定位与感知路线** | **紧凑 `#E1` 控件树 + `snapshotId` 防误触校验** + WebView CDP + **三级双模回放**（结构化定位 → 纯 Go 快照兜底 → AI 自愈）+ 固化 YAML（CI 零 Token）。 | W3C WebDriver 定位器（`id`/`accessibility id`/`XPath`）；原始 XML 较冗长。 | 声明式 YAML 语义选择器 + 隐式等待，脚本编写简洁。 | **纯视觉 VLM 定位**（截图 → 像素坐标）；无控件树场景适应性强，但 Token 消耗更高且 `FLAG_SECURE` 失明。 | 控件树 + 截图 MCP 工具；缺少 `snapshotId` 防误点与三级自愈回放。 | **OpenCV 图像模板匹配 + Poco RPC 控件树**。 | 侧重设备池托管，自动化依赖接入 Appium/Airtest 等外部框架。 | 执行用户上传的 Appium / Espresso / XCUITest / Maestro 脚本。 |
| **非原生引擎（Flutter / Unity / 游戏）** | 原生控件树 + WebView/ArkWeb CDP + 纯 Go 元素快照兜底 + MIT 开源 **`ATDP v1` `driver-unity-poco`**（直连 Unity 5001 端口输出标准 `#E1`）。 | Flutter 需 `appium-flutter-driver`；Unity 需接入 AltTester 等第三方方案。 | Flutter 支持语义树；游戏画布需坐标点击或外部工具。 | 视觉像素路线对 Canvas/WebGL/Flutter 天然友好（除受保护黑屏页外）。 | 无控件树时退回截图像素点击。 | **Unity / Cocos / Unreal 手游测试标杆**（内嵌 Poco SDK + OpenCV）。 | 取决于挂载的外部测试引擎。 | 取决于上传的测试框架。 |
| **气隙离线零遥测与商业 TCO** | **默认 100% 纯离线零遥测**（`Personal` 最多 5 台永久免费，可抓包自证）；`Pro`（¥49/月 · $19/月）、`Team`（¥399/月 · $79/月，**无限团队成员账号**，2 节点/15 台）、`Enterprise`（气隙离线 Ed25519 `AERO1`），支持内网 `Ollama`/`vLLM`。 | Apache-2.0 免费可离线；隐性 TCO 在于长期维护分散的设备池、WDA 签名、抓包与性能诊断工具链。 | Apache-2.0 CLI 本地免费；Maestro Cloud 为公有云按量计费 SaaS。 | MIT 开源；核心 TCO 为持续产生的多模态 VLM API Token 费用或自建 GPU 推理集群成本。 | 开源免费；需叠加 LLM Token 支出并自建设备管理、CI 报告与诊断体系。 | Apache-2.0 开源（可选商业 AirLab 云）；需跨平台维护 Python/OpenCV 依赖。 | 开源且支持纯内网部署；核心 TCO 在多微服务数据库/消息队列运维及另搭 AI 自动化层。 | 零自购机硬件投入，但按并发真机槽位持续付费较高（常见 $199–$500+/月/并发）；**无法气隙离线部署**。 |

---

## 3. 在自有真机机柜复现基准测试

克隆公开生态仓库即可直接运行（仅依赖 **Node.js `>= 22`**，无需 `npm install`）：

```bash
git clone https://github.com/yingshuaichen/aerotest.git
cd aerotest
```

### 第 1 步：复现离线确定性 Token 结构测算

```bash
# 输出 Markdown 汇总表
node benchmarks/run-token-benchmark.mjs

# 输出结构化 JSON 供 CI 或二次分析
node benchmarks/run-token-benchmark.mjs --json --out ./token-fixture.json
```

### 第 2 步：实测你自己的物理真机（`--live`）

启动 AeroTest（`aerotest up` 或桌面客户端），通过 USB 插入 Android / iOS / HarmonyOS NEXT 真机并执行 `aerotest devices --json` 获取设备序列号后运行：

```bash
node benchmarks/run-token-benchmark.mjs \
  --live http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --out ./token-live-report.md
```

::: tip 局域网 Team / Enterprise 鉴权节点
若面向开启账号鉴权的局域网 `Team` 或 `Enterprise` 服务压测，在 `run-token-benchmark.mjs` 或 `run-soak-benchmark.mjs` 中追加 `--token <YOUR_JWT_TOKEN>` 即可。
:::

### 第 3 步：运行真机长稳压测与 MTBF 基准

持续采集服务健康状态与真机控件树，自动汇总 `p50` / `p95` / `p99` / `max` 延迟、成功率、错误分类计数（`timeout`、`stale_snapshot`、`http_5xx`、`http_4xx`、`network`）、最大连续失败次数与经验 MTBF：

```bash
# 200 轮热态长稳压测（每轮间隔 500 ms）
node benchmarks/run-soak-benchmark.mjs \
  --server http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --iterations 200 \
  --interval-ms 500 \
  --out ./soak-live-report.md

# 离线 CI 干跑验证（显式标注 mode: "dry-run"，仅用于校验脚本与统计逻辑）
node benchmarks/run-soak-benchmark.mjs --dry-run --iterations 10 --json
```

### 跨工具公平对比五项原则

1. **同机型与同物理链路**：同一台真机、同系统/ROM 版本、电量 `≥ 60%`、相同 USB 线缆/Hub 与稳定温控状态。
2. **同安装包与同初始状态**：完全一致的 `.apk` / `.ipa` / `.hap` 包体，每轮评测前清理应用数据确保首屏状态一致。
3. **拆分冷启动与热态稳态**：将首次拉起守护进程 / WDA 的冷启动耗时与稳态单步耗时分开记录，不混算均值。
4. **完全一致的 10 步业务路径**：在相同网络环境下对各对比工具执行同一条 10 步核心业务链路。
5. **完整留存 `--json` 原始产物**：使用 [`benchmarks/compare-matrix.md`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/compare-matrix.md#3-record-your-own-lab-benchmark) 中的实测记录表留档设备元数据与原始 JSON 结果。

---

## 下一步阅读

- 深入了解 `#E1`、`snapshotId` 与 4 态互斥锁架构：[什么是 AeroTest](/zh/guide/why-aerotest)
- 60 秒接入 Cursor、Claude Code、Codex、Trae、Antigravity：[CLI、MCP 与双栖 Skill](/zh/guide/mcp-server)
- 规划真机机柜 USB Hub、供电与散热方案：[真机机柜 BOM 指南](/zh/guide/hardware-lab-bom)
- 查看 `Personal` / `Pro` / `Team` / `Enterprise` 版本与定价：[定价与购买](/zh/guide/pricing)
