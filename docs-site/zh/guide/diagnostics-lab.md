# 深度诊断实验室（`诊断 · ⌘5`）

无需 Root 手机、无需额外安装抓包代理软件，在 AeroTest 内一站式完成性能剖析、抓包、接口 Mock、出海弱网模拟与一键故障取证。

![深度研发诊断实验室](/screenshots/04-diagnostics-lab.png)

---

## 1. 零 Root 实时性能示波器

实时采集并可视化应用与设备性能指标，支持导出 **CSV / JSON** 归档：

- **CPU 占用（%）**：实时、均值与峰值曲线。
- **PSS 内存（MB）**：拆分统计 Java / Native / Graphics 内存占用。
- **渲染帧率（FPS & Jank）**：实时帧率以及普通掉帧 / 严重掉帧（BigJank）计数。
- **网络吞吐与电池温升**：实时上下行速率与设备电池温度（`°C`）。

---

## 2. 零门槛抓包与 SSL Pinning 自动透传

| 平台 | 抓包模式 | 使用体验 |
| :--- | :--- | :--- |
| **Android** | **USB 零配抓包** *（推荐）* | 自动通过 USB 隧道转发流量，停止抓包或拔线后自动恢复系统代理（`:0`），绝不导致测试机断网。 |
| **iOS / 鸿蒙** | **局域网代理（LAN Proxy）** | 按引导填写主机代理地址后，实时校验并高亮显示真实流量是否已接通。 |

- **HTTPS 解密与智能透传**：安装 AeroTest 根证书（Android/鸿蒙 `.pem`，iOS `.mobileconfig`）即可查看 HTTPS 明文；遇到开启证书锁定（SSL Pinning）的域名自动透传放行，不破坏业务正常访问。
- **HAR 导出**：支持导出标准 **HAR 1.2** 文件，直接交给研发或导入 Chrome DevTools。

::: warning 非 Root 环境 HTTPS 解密与代理捕获工程边界说明
- **Android 7+（`targetSdkVersion >= 24`）Release 正式包**：非 Root 设备默认不信任用户区安装的 CA 根证书。如需免 Root 解密 HTTPS 明文并启用 Mock，需在测试/预发包的 `res/xml/network_security_config.xml` 中配置 `<certificates src="user"/>`（或通过 `<debug-overrides>` 放行）。
- **SSL Pinning 自动透传边界**：检测到证书锁定（SSL Pinning）域名时，AeroTest 会自动降级为原始 TLS 隧道透传以保障 App 正常可用，但受限于 TLS 机制，透传域名无法解密明文正文，也无法触发接口 Mock（需使用关闭 Pinning 的测试包）。
- **Flutter、QUIC（HTTP/3）与 gRPC 代理绕过**：Dart/Flutter 默认 `HttpClient` 会忽略系统 HTTP 代理（需显式配置 `findProxy`）；基于 UDP 的 QUIC/HTTP/3 或直连 Socket 的 gRPC 流量也可能绕过系统 HTTP 代理，排查此类请求建议在测试包中关闭 HTTP/3 或显式指定代理。
:::

---

## 3. 自然语言一句话改 Mock 与出海弱网

- **自然语言生成 Mock**：直接在诊断实验室输入 *“把结算接口改成返回 502 并延迟 3 秒”*，系统结合当前抓包记录自动生成并启用 Mock 规则。
- **内置 6 档出海弱网预设**：
  - `direct`（直连不限速）
  - `sea_4g_jitter`（东南亚 4G 高抖动）
  - `overseas_3g`（海外 3G 弱网）
  - `emerging_2g`（新兴市场 2G）
  - `lossy_wifi`（高丢包 Wi-Fi）
  - `offline`（模拟完全断网）

---

## 4. 一键 AI 故障取证包

在远控台或诊断实验室点击 **AI 取证包**（或在 AI IDE 中调用 `capture_bug_triage_pack`），立即打包一份**自动脱敏**的排障报告，直接发给研发定责：

1. 当前实机画面截图
2. 最近异常（`4xx`/`5xx`）与慢请求（`>1s`）记录（自动抹除 Token 与密码）
3. 过滤后的 Crash / Exception / ANR 关键日志
4. 实时性能摘要（FPS、掉帧、内存、CPU、电池温度）
5. 根因归类（端侧崩溃 / 后端报错 / 弱网卡顿 / 渲染掉帧）与可复制 Markdown 报告或 **ZIP 压缩包**

> **报错自动寻插件与 AI 联合诊断**：在抓包、性能采集或设备连接过程中出现异常时，全站三层报错卡片会自动匹配推荐对应插件（如 **`api-error-radar`**、**`perf-thermal-guard`**），点击「一键 AI 自动诊断」还会联合返回 `recommendedPlugins` 与定制插件创建引导（`pluginCreationGuide`）。
