# 版本体系与企业高可用

AeroTest 采用清晰的 **Core-Closed, Ecosystem-Open（核心引擎闭源统一分发，外围生态 MIT 开源）** 架构：**同一个单文件二进制 `aerotest`** 内置全部四档版本能力（`Personal`、`Pro`、`Team`、`Enterprise`），通过双模式授权（默认纯离线 `AERO1` Ed25519 密钥或可选在线订阅码 `AERO-SUB-...`）原地升级解锁，无需重装或迁移数据。周边生态——**21 项官方开源市场扩展**（3 款 `ATDP v1` 设备驱动 + 8 份 `device-quirks` ROM 兼容规则包 + 10 款零构建沙箱面板）、**Go / Python / TypeScript 三语言驱动 SDK**、**TypeScript 面板插件 SDK**、**12 套双栖实战 `SKILL.md`** 与 CI/嵌入示例——全部在 [`yingshuaichen/aerotest`](https://github.com/yingshuaichen/aerotest) 以 MIT 协议开源。

---

## 1. 四档版本矩阵（Personal / Pro / Team / Enterprise）

| 能力维度 | `Personal` 免费个人版 | `Pro` 个人专业版 | `Team` 敏捷团队版 | `Enterprise` 企业旗舰版 |
| :--- | :--- | :--- | :--- | :--- |
| **定价参考** | **¥0 / $0 永久免费** + 内置一键 **14 天 Team 免费试用** | **国内：¥49/月 或 ¥499/年**<br />**海外：$19/月 或 $180/年** | **国内：¥399/月 或 ¥3,999/年**（扩容包：`+¥1,500/年` 得 `+1 节点 & +10 台真机`）<br />**海外：$79/月 或 $790/年**（扩容包：`+$39/月` 得 `+1 节点 & +10 台真机`） | **国内：¥29,800/年起**（5 节点 / 50 台标准集群；¥68,000–¥150,000+/年 旗舰 HA；¥98,000–¥280,000 OEM 一体机固资交付）<br />**海外：$499/月起 或 $4,990/年起** |
| **激活与授权模式** | 默认纯离线（`offline`）· 零外联 | 支持纯离线 `AERO1` 密钥或可选在线订阅（`AERO-SUB-...`，可绑 **2 台**个人电脑） | 支持纯离线 `AERO1` 密钥或可选在线订阅原地升级 | 纯离线集群许可证（`AERO1` Ed25519）· **100% 气隙离线交付** |
| **数据存储** | 内置零配置单文件 **SQLite**（`~/.aerotest/`） | 内置零配置单文件 **SQLite**（`~/.aerotest/`） | 内置零配置单文件 **SQLite**（`~/.aerotest/`，Docker 挂载卷 `/data`） | **PostgreSQL + Redis** 高可用外部存储 · **Kubernetes Helm** |
| **访问与设备配额** | 本机（`127.0.0.1`）· **1 节点** · 最多 **5 台**本地 USB 真机 | 本机 · **1 节点** · 最多 **10 台**真机 · 订阅可绑 **2 台**个人电脑 | 局域网 `0.0.0.0` 多人协作 · **无限团队成员账号（Unlimited Seats）**（停用即时踢下线 · `aerotest auth reset-password` 应急重置）· 基础 **2 节点 / 15 台在线真机**（主控机 + 如 1 台 Mac iOS 副节点，可按包扩容） | 无限分布式 `aerotest-agent` 节点集群 · PostgreSQL + Redis HA · Kubernetes Helm |
| **AI、CLI 与 MCP** | 完整 AI 全域总控台（免费兜底 + BYOK）· 本机 `aerotest --json` CLI 与 MCP | AI 测试运行分析与自愈 Diff · 一键 AI 故障取证与定责诊断包 · 自然语言接口 Mock 生成 | 团队共享模型 · 团队双栖 Skill 库 · 局域网远程 CLI / MCP | 内网私有大模型网关（`vLLM`/`Ollama`）· **外部 MCP/CLI 治理总开关与角色权限封顶** |
| **测试工程中心** | **完整免费保留**：录制、页面与多模元素库、单机/多机并发回放与测试套件执行 | 个人定时巡检（最多 **5 条** Cron 任务）· 个人告警通道（最多 **2 条**）· **CSV/JSON 参数化数据驱动**、**离线三合一 HTML 排障报告**、**AI 视觉语义断言（`assertAI`）**与自愈一键回写资产库 | 不限数量定时巡检（Cron）与告警通知通道 · 严格三态发版门禁（`通过/失败/未测`）· 媒体与报告分享链接 | 多工作区隔离 · 跨机矩阵分片 · 纯 Go **W3C WebDriver `/wd/hub`** 兼容网关 |
| **诊断、嵌入与安全护机** | 手动诊断、抓包、Mock、性能示波器与手动导出 · `aerotest doctor` · 密码页安全模拟点击 | 包含 `Personal` 全部诊断能力 + AI 故障取证与自然语言接口 Mock | 内网整站与单页双模 iframe 嵌入 · 媒体与报告团队分享链接 · 电池超温自动暂停巡检 | **5 级 RBAC / OIDC & LDAP SSO / 借机审批 / 动态盲水印 / 不可篡改审计日志** · 白标无痕嵌入（`hideBranding`）· **智能 PDU 物理断电护机** |

---

## 2. 双模式授权机制、零遥测承诺与永不锁死数据

AeroTest 在授权设计上坚持**默认零外联、订阅显式授权、到期永不锁死数据**三条硬承诺：

- **纯离线模式（`offline`，默认）**：
  - `Personal` 免费版、内置 14 天本地试用以及面向内网/气隙环境的离线签名 **`AERO1` Ed25519 密钥**均运行在纯离线模式，**100% 零外网出站请求**，欢迎使用 Wireshark、`tcpdump` 或企业出口防火墙抓包核验。
  - 单机部署或 OEM 一体机交付时，离线密钥可选绑定本机匿名实例指纹（`fp_...`）；面向 Kubernetes 多副本高可用集群的集群许可证则保持指纹字段为空，天然支持弹性伸缩与无状态故障切换。
- **可选在线订阅模式（`subscription`，显式 Opt-In）**：
  - 仅在管理员主动输入订阅激活码（`AERO-SUB-...`）并确认隐私告知后才会激活；从未输入激活码的实例不会发起任何授权外联请求。
  - 激活成功后签发绑定匿名实例指纹（`fp_...`）的 **35 天离线 Ed25519 租约令牌**：即使随后完全断网，系统仍可继续平稳运行 **35 天 + 14 天宽限期**；在联网状态下每 **7 天**自动静默刷新一次租约，请求仅携带激活码与匿名实例指纹，**零业务数据、零设备信息、零使用遥测**。
- **永不锁死用户数据（14 天宽限期 + 平滑降级）**：
  - 任意许可证或订阅到期后，系统先进入 **14 天宽限期**提醒续费；宽限期结束后平滑降级至 `Personal` 免费版。
  - 降级后，所有历史项目、测试用例、页面与元素库、历史运行记录、截图录屏媒体、定时巡检配置与告警配置均 **100% 保留只读查看、导出与删除权限**，绝不锁死或劫持任何资产。

::: warning Docker 与 Kubernetes 环境的离线 `AERO1` 密钥持久化说明
- **Docker / 单机容器部署**：务必为 `/data` 挂载持久化卷（例如 `-v aerotest-data:/data`），确保 SQLite 数据库、已导入的 `AERO1` 许可证与匿名实例指纹种子在容器重建或升级镜像后保持不变；若未挂载持久卷，重建无状态容器会生成新的 `fp_...` 实例指纹，导致绑定指纹的单机离线密钥失效。
- **Kubernetes 高可用集群部署**：Enterprise 集群级 `AERO1` 许可证不绑定单机指纹，天然适配多副本弹性伸缩与无状态故障切换。建议通过 Kubernetes `Secret`（文件挂载或环境变量）注入离线密钥，并将集群共享元数据持久化至外部 **PostgreSQL + Redis**（测试媒体产物对接共享 PVC 或对象存储）。
:::

---

## 3. 零配置本地存储与企业级高可用

- **内置 SQLite，零运维起步**：`Personal`、`Pro` 与 `Team` 主控节点均内置单文件 **SQLite** 数据库，零配置开箱即用；所有用例、套件、运行记录、截图录屏与配置均保存在本机用户目录 **`~/.aerotest/`** 下（数据根目录 `~/.aerotest/data`，Docker 部署为 `/data`），无需额外部署数据库。`Team` 在 **扩展 → 团队成员** 中支持创建**无限团队成员账号（Unlimited Seats）**（停用账号立即撤销令牌踢下线，忘密可通过 `aerotest auth reset-password` 应急重置），基础配额包含 **2 节点 / 15 台在线真机**（例如 Linux 主控机搭配 1 台 Mac 副节点接入 iOS 真机，并支持按扩容包按需扩展节点与设备配额）；副节点启动时可通过 `aerotest-agent --data-dir <dir>` 加载本地 `ATDP v1` 外部设备驱动与信任状态。
- **多主机分布式机柜与 K8s 高可用**：将 Android、iOS、鸿蒙手机分散接入多台 Linux 与 Mac mini 节点，通过出向加密 WebSocket 统一汇入由 **PostgreSQL + Redis** 支撑的无状态高可用集群，支持 **Kubernetes Helm** 一键编排与跨机房扩容，彻底突破单机 USB 控制器上限。
- **全离线内网交付与权限治理**：100% 气隙内网无外联运行，采用离线签名 **Ed25519 `AERO1` 许可证**完成校验，无缝对接内网 `vLLM` / `Ollama` 私有大模型网关，并提供 **5 级 RBAC、OIDC/LDAP SSO、借机审批、动态盲水印、不可篡改审计日志**，以及**外部 MCP/CLI 治理总开关与角色权限封顶**和白标无痕嵌入（`hideBranding`）。
- **存量 W3C WebDriver 脚本零重写过渡**：把现有 Python/Java/JS W3C WebDriver 脚本当中的 Hub 地址指向 `https://<aerotest-cluster>/wd/hub` 即可直接跑在 AeroTest 真机集群上，平滑过渡到 AI 总控台与四阶 YAML 门禁。
- **7×24 硬件防鼓包护机**：`Team` 支持电池超温自动暂停巡检，`Enterprise` 进一步支持实时监测电池温升（`≥ 42°C`）并联动**智能 PDU 物理断电护机**自动切断端口供电降温，保护无人值守真机机柜。

### W3C WebDriver（`/wd/hub`）协议兼容矩阵 *（Enterprise）*

| 能力维度 | 支持状态 | 支持范围与迁移建议 |
| :--- | :--- | :--- |
| **W3C WebDriver 核心协议** | **原生支持** | 会话管理（`POST /session`、`DELETE /session/{id}`、`/status`、超时配置）、元素定位与源码（`id`、`accessibility id`、`xpath`、`class name`、`GET /source`）、点击/清空/输入、W3C Actions API 触控与滑动手势、截图、窗口/元素坐标与状态查询 |
| **标准 `appium:` 能力与移动通用命令** | **原生支持** | 标准 W3C `appium:` 前缀能力（`platformName`、`appium:udid`、`appium:deviceName`、`appium:app`、`appium:appPackage`/`appActivity`、`appium:bundleId`、`appium:noReset`）、应用安装/启停、横竖屏、物理按键与剪贴板 |
| **旧版 JWP 与废弃 `TouchAction`** | **不支持** | 已废弃的 Selenium 3 JSON Wire Protocol 接口及旧版 `TouchAction` / `MultiAction` 端点——请升级客户端为标准 W3C WebDriver Actions API |
| **Appium 驱动私有厂商扩展** | **建议使用 AeroTest 原生 API** | 驱动专属 `mobile:*` 指令（如 `mobile: shell`、UiAutomator2/XCUITest/Espresso 私有 Hook）、Appium Server 插件以及厂商专属定位器（`-android uiautomator`、`-ios predicate string`、`-ios class chain`）——建议迁移至 AeroTest 原生 REST/CLI/YAML/MCP 接口或 `ATDP v1` 驱动 |

---

## 4. 开源底层驱动双授权说明

独立开源的三端纯 Go 移动真机底层驱动引擎（[`aero-ios`](https://github.com/yingshuaichen/aero-ios)、[`aero-harmony`](https://github.com/yingshuaichen/aero-harmony)、[`aero-android`](https://github.com/yingshuaichen/aero-android)）采用 **AGPL-3.0** 协议开源，面向需要将其集成到闭源 SaaS 平台或公共云真机服务中的商业客户，提供可选的**商业豁免授权（Commercial Exception License）**。

---

## 试用与商业授权咨询

- **立即体验**：在 AeroTest 界面内即可一键开启 **14 天 Team 免费试用**。
- **商业与 POC 咨询**：发送邮件至 [yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com)，说明预计纳管真机数量、部署方式（局域网 / 内网离线 / 多机房 / OEM 一体机）与目标平台即可。
- **交流群与微信联系**：使用飞书扫码直接加入 Aerotest 交流群（永久有效），或微信扫码添加作者（备注 `AeroTest`）：

<div class="at-qr-inline-grid">

<div class="at-qr-inline">

![Aerotest 飞书交流群二维码](/feishu-group-qr.png)

*飞书交流群（永久有效）*

</div>

<div class="at-qr-inline">

![AeroTest 作者微信二维码](/wechat-contact-qr.jpg)

*微信联系（备注 AeroTest）*

</div>

</div>
