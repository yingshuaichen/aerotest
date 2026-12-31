# 30 秒快速上手

AeroTest 同时提供**原生桌面客户端安装包**（`.dmg` / `.exe` / `.AppImage` / `.deb`）与**统一单文件二进制（`aerotest`）**，原生支持 macOS、Linux 与 Windows，无需安装 Java、Python、Node.js 或任何外部数据库。

::: tip 零配置本地数据库
个人版（`Personal`）与团队版（`Team`）主控节点内置**单文件 SQLite 数据库**，零配置开箱即用。所有测试用例、测试套件、运行记录、截图与录屏文件及系统配置均持久化保存在本机用户目录 **`~/.aerotest/`** 下（Docker 部署则保存在挂载卷 `/data` 中），无需额外部署数据库。
:::

::: info 隐私与安全承诺：100% 纯离线断网可用 · 零遥测 · 可抓包自证
- **100% 纯离线断网可用**：全部设备连接、60fps 远控投屏、控件树解析、录制回放与测试报告均在本机或内网闭环完成；拔掉外网（Air-Gapped 内网环境）依然完整可用，离线 AI 可直接对接内网 `Ollama` / `vLLM`。
- **零外联遥测、零静默上报**：不采集设备序列号、应用包名、截图、控件树、抓包明文或使用行为，无需云端账号登录，无后台统计打点。
- **支持内网抓包自证**：欢迎在 Wireshark、Charles 或企业出口网关下直接抓包核验——除非你主动配置外部大模型 API 或手动执行 `aerotest upgrade`，运行期间不会发起任何外网出站请求。
:::

---

## 1. 安装并启动（以下方式任选其一即可）

### 方式一：下载原生桌面客户端（推荐，双击即用）

直接下载对应系统的原生客户端安装包，安装后双击即可启动，无需命令行操作：

| 平台架构 | 推荐安装包 | 便携包 / Linux 安装包 | 校验文件 |
| :--- | :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [AeroTest-Desktop-1.5.10-mac-arm64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-mac-arm64.dmg) | [AeroTest-Desktop-1.5.10-mac-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-mac-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **macOS Intel (`x64`)** | [AeroTest-Desktop-1.5.10-mac-x64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-mac-x64.dmg) | [AeroTest-Desktop-1.5.10-mac-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-mac-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Windows (`x64`)** | [AeroTest-Desktop-1.5.10-win-x64.exe](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-win-x64.exe) | [AeroTest-Desktop-1.5.10-win-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-win-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Linux (`x86_64` / `amd64`)** | [AeroTest-Desktop-1.5.10-linux-x86_64.AppImage](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-linux-x86_64.AppImage) | [AeroTest-Desktop-1.5.10-linux-amd64.deb](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/AeroTest-Desktop-1.5.10-linux-amd64.deb) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |

> 说明：`.zip` 为免安装便携压缩包，解压即用；`AppImage` 为 Linux 通用单文件免安装格式（赋予执行权限后双击即可运行）；`.deb` 为 Debian/Ubuntu 系统安装包。

### 方式二：一行命令安装并启动（`curl` / `irm`，启动后自动打开浏览器）

执行 `aerotest up` 后服务就绪将**自动打开系统默认浏览器**进入工作台；在无头服务器或 CI 环境中可附加 `--no-open` 禁用自动打开浏览器。

**macOS & Linux（`arm64` / `amd64`）**：

```bash
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.sh | sh
aerotest up
```

**Windows（PowerShell · `amd64` / `arm64`）**：

```powershell
irm https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.ps1 | iex
aerotest up
```

### 方式三：`npx` 免安装直启、Homebrew 或 Windows Scoop

无需手动下载二进制，直接通过 `npx`、macOS/Linux Homebrew 或 Windows Scoop 安装拉起（已内置 macOS / Linux / Windows 6 平台预编译二进制，国内镜像从 `npmmirror` CDN 秒速直拉，启动后自动打开浏览器，支持 `--no-open`）：

```bash
# 国内高速镜像推荐
npx --registry=https://registry.npmmirror.com aerotest@latest up

# 官方 npm 源
npx aerotest@latest up

# macOS / Linux Homebrew Tap
brew install yingshuaichen/tap/aerotest && aerotest up

# Windows Scoop Bucket
scoop bucket add aerotest https://github.com/yingshuaichen/scoop-bucket
scoop install aerotest/aerotest && aerotest up
```

---

## 其他部署方式（手动下载二进制 / Docker）

### 6 平台单文件二进制（`v1.5.10`）

| 平台架构 | 二进制压缩包 | 校验文件 |
| :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [aerotest-v1.5.10-darwin-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-darwin-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **macOS Intel (`amd64`)** | [aerotest-v1.5.10-darwin-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-darwin-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Linux (`amd64`)** | [aerotest-v1.5.10-linux-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-linux-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Linux (`arm64`)** | [aerotest-v1.5.10-linux-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-linux-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Windows x64 (`amd64`)** | [aerotest-v1.5.10-windows-amd64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-windows-amd64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |
| **Windows ARM64 (`arm64`)** | [aerotest-v1.5.10-windows-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/aerotest-v1.5.10-windows-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.10/SHA256SUMS.txt) |

### Docker 单容器 *（Linux 实验室主机 · `amd64` / `arm64`）*

```bash
docker run -d \
  --name aerotest \
  --privileged \
  -p 8080:8080 \
  -v /dev/bus/usb:/dev/bus/usb \
  -v aerotest-data:/data \
  ghcr.io/yingshuaichen/aerotest:v1.5.10
```

> **USB 透传说明**：`--privileged` 与 `-v /dev/bus/usb:/dev/bus/usb` 用于在 Linux 宿主机上直接发现 USB 真机；macOS 与 Windows 的 Docker Desktop 无法直接将宿主机 USB 设备透传进容器，在这两个平台推荐直接使用原生桌面客户端或单文件二进制（`aerotest up`）。
>
> 全部正式版安装包、二进制归档与 `SHA256SUMS.txt` 均发布于 [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases)。

---

## 2. 首次启动引导与免费模型兜底

运行 `aerotest up`（或双击桌面客户端）后：

1. **自动打开工作台与语言切换**：`aerotest up` 就绪后会自动打开浏览器访问 **`http://127.0.0.1:8080`**（需要静默启动时可加 `--no-open`）。`Personal` 模式默认安全绑定本机回环，免登录直接进入工作台。界面**默认自动跟随系统语言**（中文环境自动显示简体中文，非中文环境自动显示英文），并可在**顶栏随时一键切换中/英文**。
2. **插上手机即用**：通过 USB 连接 Android、iOS（含 iOS 17–26 原生会话与 Xcode 模拟器）或 HarmonyOS NEXT 真机，系统自动识别并通过**多标签无感流池**建立亚 40ms 60fps 画面通道；远控内置**真机文件管理面板**（浏览/上传/下载）、**截图与录屏持久化保存及一键分享**；多机实时墙支持 **2 / 3 / 4 列自由切换**，遇到连接或画面异常时画布内置**远控异常引导**直接给出分步修复建议。
3. **开箱即用 AI 免费兜底 + BYOK**：首次启动引导内置免费兜底模型配额，无需配置 API Key 即可体验自然语言控机；随时可切换为自备 OpenAI 兼容接口（OpenAI、DeepSeek、通义千问、Gemini 或内网 **Ollama / vLLM**）。
4. **局域网一人部署，无限团队成员账号浏览器直连（`Team` / 14 天免费试用）**：在界面内一键开启 **14 天 Team 免费试用**或导入 `AERO1` 离线密钥后，只需由 **1 位同学在 1 台插好手机的主机上**运行 `aerotest up --listen 0.0.0.0:8080`，即可开启局域网共享真机工作台。

---

## 2.5 局域网一人部署，无限团队成员账号浏览器直连

无需每人安装客户端、也无需额外部署数据库，适合测试团队与项目组快速共享一排办公桌真机：

1. **单机监听局域网**：在一台连接了 Android / iOS / HarmonyOS NEXT 真机的电脑（或 Mac mini / Linux 小主机）上启动：
   ```bash
   aerotest up --listen 0.0.0.0:8080
   ```
   > 首次切换至局域网监听时，系统会引导设置管理员密码；内置单文件 SQLite 自动持久化全部团队账号、真机资产、用例与运行报告。
2. **创建不限人数的团队成员账号**：管理员在工作台 **「扩展 → 团队成员（`⌘6`）」** 中可按需为所有研发、测试、产品同事创建独立账号（支持 **`admin`** 管理员与 **`member`** 成员角色，密码采用 bcrypt 加盐哈希离线存储，**不限成员人数**）。停用成员账号后**立即撤销会话并实时踢下线**；如管理员遗忘密码，可在宿主机本地执行 `aerotest auth reset-password --user admin --password-stdin` 应急重置。
3. **同局域网浏览器零安装直连**：其余成员无需下载任何软件或配置 USB 驱动，直接用浏览器访问 **`http://<主机局域网IP>:8080`**，使用自己的团队账号登录即可：
   - 实时共享最多 **15 台**在线真机（最多 **2 个节点**，如 Linux 主控机 + 1 台 Mac 副节点挂载 iOS 真机）；
   - 通过独占租约安全领用真机进行 60fps 远控、AI 探索、录制回放与抓包诊断，互不抢机冲突；
   - 一键解锁 Cron 定时巡检、飞书/钉钉/企业微信/Slack 告警推送、媒体与报告团队分享链接及内网无框嵌入。

---

## 3. 一键环境体检（`aerotest doctor`）

遇到 USB 未识别、驱动缺失或端口冲突时，随时运行 `aerotest doctor` 自动排查并给出修复建议：

```bash
# 人类可读的终端体检报告与一键修复建议
aerotest doctor

# 结构化 JSON 输出（适用于 CI 检查或提交 GitHub Issue）
aerotest doctor --json
```

---

## 4. 接入 AI 编程工具（Mobile MCP 与双栖 Skill）

::: tip 前置条件
执行下方 `aerotest devices --json` 或使用 Streamable HTTP MCP 前，请先确保已通过上方任一方式启动 AeroTest（保持桌面客户端打开，或在独立终端保持 `aerotest up` 运行），并通过 USB 插入真机。
:::

一条命令将内置极简按钮编号控机与防弹窗误触能力的 MCP 与双栖技能安装到 **Cursor、Claude Code、Codex、Trae 或 Antigravity**：

```bash
# 1. 自动写入 MCP Server 配置（支持 cursor / claude-code / antigravity / trae）
aerotest mcp install --client cursor

# 2. 安装官方双栖 Skill（支持 cursor / claude-code / codex / trae / antigravity）
aerotest skill install --target cursor

# 3. 保持 aerotest up 或桌面端运行中，以结构化 JSON 核验在线真机
aerotest devices --json
```

---

## 工作台常用快捷键

| 快捷键 | 主导航视图 | 主要用途 |
| :--- | :--- | :--- |
| `⌘1` / `Alt+1` | **设备** | 统一纳管 Android、iOS（含 iOS 17–26 与模拟器）与鸿蒙真机，状态筛选、多机批量操作与自适应实时墙 |
| `⌘2` / `Alt+2` | **AI** | 渐进式 `1:1:1` AI 三联总控台、自然语言控机、4 态互斥人工接管与第 3 栏沙箱插件槽 |
| `⌘3` / `Alt+3` | **远控** | 亚 40ms 60fps 远控精调、多标签流池、控件树检视、真机文件管理、自动化录制与 1 控 N 同步 |
| `⌘4` / `Alt+4` | **工程** | 四阶测试工程中心——页面与多模元素库、YAML 实时预览编排、三态套件门禁、定时巡检与报告 |
| `⌘5` / `Alt+5` | **诊断** | 零 Root 实时性能曲线、USB 零配抓包、自然语言 Mock、出海弱网预设与一键故障取证 |
| `⌘6` / `Alt+6` | **扩展** | **生态核心**（插件中心 5 大分类 + 开源市场实时搜索 + 离线 `.atplugin`/`.zip` 拖拽导入 + `ATDP v1` 驱动信任授权 / 12 套 Skill 技能库 / 默认 35 工具 MCP 网关）与**管理治理**（告警通道 / 无限账号团队成员 / 企业治理） |
| `⌘K` | **全局命令面板** | 快速切换设备、预设场景或执行动作 |

---

## 下一步

- 接入物理手机：[接入移动真机（Android / iOS / 鸿蒙）](/zh/guide/devices)
- 掌握三联屏工作台：[AI 全域总控台](/zh/guide/agent-workbench)
- 接入 Cursor / Claude Code：[CLI、MCP 与 Skill](/zh/guide/mcp-server)
- 开发插件或嵌入研发门户：[插件 SDK 与系统无缝嵌入](/zh/guide/plugins-and-harness)
