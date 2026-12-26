# Architecture, Setup Complexity & TCO Comparison Matrix

> **Honesty & Verification Policy**: This comparison evaluates **publicly verifiable architectural properties, runtime dependencies, protocol capabilities, and published commercial pricing models** as of AeroTest `v1.5.1`. It intentionally **does not publish unverified lab speed claims** against third-party tools. To compare latency, reliability, or token spend on your own phones, use the reproducible harness commands in [Record Your Own Lab Benchmark](#record-your-own-lab-benchmark) below.

---

## 1. Comprehensive Competitive Matrix (8 Platforms)

| Dimension | **AeroTest (`v1.5.1`)** | **Appium 2** | **Maestro** | **Midscene.js** | **mobile-mcp** | **Airtest / Poco** | **Sonic Cloud / OpenSTF** | **BrowserStack / Sauce Labs** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Deployment Footprint & Runtime Deps** | **Single static Go binary** (or native Desktop app); embedded SQLite (`Personal`/`Pro`/`Team`); zero JVM/Node/Python required. Enterprise HA scales via PostgreSQL + Redis + Helm. | Node.js + npm + Appium server + per-platform drivers (`UiAutomator2`, `XCUITest`) + Android SDK / Java + Xcode/WDA + client SDKs. | Java/JVM runtime + Maestro CLI + Android `adb` / iOS Xcode tools; lightweight local install. | Node.js + Playwright/ADB/iOS bridge + external VLM API key (required for visual reasoning). | Node.js (`npx`) MCP server + local `adb` / iOS `simctl` / WDA toolchain; minimal footprint for AI IDE bridging. | Python runtime + OpenCV (`cv2`) + `airtest` / `pocoui` packages + optional AirtestIDE desktop client. | Multi-service stack (OpenSTF: Node.js + RethinkDB + ZeroMQ + GraphicsMagick + `adb`; Sonic: Java microservices + MySQL + Redis + Agent + Frontend). | Zero local hardware setup (SaaS browser/API); requires outbound corporate internet & tunnel binary (`BrowserStackLocal` / `Sauce Connect`) for staging APIs. |
| **Platforms Covered (Android / iOS / HarmonyOS NEXT / China OEM ROMs)** | **Android (4.4–16+)**, **iOS (15–26+ & Simulators)**, **HarmonyOS NEXT (API 12+)**. Built-in 8 `device-quirks` packs for Xiaomi HyperOS/MIUI, Huawei EMUI, Honor MagicOS, OPPO ColorOS, vivo OriginOS, Samsung, Transsion; install-time & playback popup auto-dismissal. | **Android & iOS** (first-class); HarmonyOS via community plugins; China OEM ROM quirks require custom hooks/capabilities. | **Android & iOS** (strong standard flows); HarmonyOS NEXT not first-class; limited built-in China OEM install-dialog automation. | **Web, Android & iOS** (via ADB/WDA bridges); HarmonyOS requires custom bridge; OEM popups handled via VLM prompts rather than deterministic ROM rules. | **Android & iOS** (focused on local dev phones/simulators); no native HarmonyOS NEXT or China OEM ROM quirks library. | **Android, iOS & Windows** (strong in mobile gaming & China OEM ecosystems via Poco/ADB); HarmonyOS support evolving via community extensions. | **Android & iOS** (Sonic also adds HarmonyOS support); proven for China multi-brand device walls, though requires more ops setup per OS. | **Broad public Android & iOS real-device catalog**; limited HarmonyOS NEXT & mainland China OEM ROM coverage (HyperOS/OriginOS/ColorOS variants often unavailable). |
| **Screen Streaming & Human Takeover Mutex** | **Sub-40ms 60fps H.264 streaming** (bounded queues + multi-tab stream pooling + 2/3/4-col live wall) + strict **4-state control mutex** (`IDLE` / `AI_DRIVING` / `WAITING_HUMAN` / `HUMAN_MANUAL`) for seamless 60fps OTP/CAPTCHA takeover & resume; 1:1 `FLAG_SECURE` interactive overlay. | **No built-in interactive streaming or human-takeover mutex** (headless WebDriver automation; requires external Scrcpy/device farm). | **No built-in interactive web remote control or AI/human mutex** (CLI/Studio playback focus; Maestro Cloud provides hosted recordings). | Visual playback report & debug playground; **no built-in 60fps multi-user remote control or hardware mutex lock**. | **No interactive 60fps remote streaming UI or mutex takeover** (MCP tool call interface only). | AirtestIDE live screen preview (MJPEG/minicap); **no multi-user browser device hub or 4-state AI/human mutex**. | **Built-in browser remote control** (`minicap`/Scrcpy/MJPEG) with user device locking; **not AI-agent mutex aware** (`WAITING_HUMAN` / hand-back). | **Hosted web interactive live-control sessions** (manual or automated, separated); latency depends on cloud region; no local USB 60fps or AI/human mid-run mutex handoff. |
| **Primary Element Grounding Strategy** | **Compact `#E1` UI Tree + `snapshotId` stale-page guard** (blocks mid-step popup mis-clicks with `409 SNAPSHOT_STALE`) + WebView CDP + **3-tier playback fallback** (Structured Locator → Pure-Go Element Snapshot → AI Self-Healing) + YAML crystallization (`0` LLM tokens on CI replay). | **W3C WebDriver locators** (`accessibility id`, `id`, `UiAutomator`, `iOS predicate`, `XPath`); deterministic, but verbose XML dumps and no built-in `#E1` compression or `snapshotId` guard. | **Declarative YAML semantic selectors** (text, id, relative layout) with implicit waits; clean authoring, no `#E1` AI token protocol or `snapshotId` guard. | **VLM-first visual grounding** (screenshots sent to multimodal LLM -> bounding boxes/coordinates); resilient to missing accessibility trees, higher per-step token cost & latency, blind on `FLAG_SECURE` screens. | **Accessibility tree + screenshot MCP tools**; direct, lightweight bridge, but lacks `snapshotId` stale-click blocking, 3-tier self-healing playback, and YAML crystallization. | **OpenCV template image matching + Poco RPC hierarchy**; strong on game canvases, but pure image templates are sensitive to DPI/theme shifts without Poco SDK. | Manual control + integrates external Appium/Airtest/UIAutomator scripts rather than defining its own AI grounding protocol. | Runs **Appium / Espresso / XCUITest / Maestro** scripts hosted in cloud; grounding depends on whichever test framework you bring. |
| **Non-Native Engines (Flutter / Unity / Games)** | Native accessibility + **WebView/ArkWeb CDP** + **pure-Go element snapshot fallback** (zero CGo/OpenCV) + MIT **`ATDP v1` `driver-unity-poco`** (bridges Unity TCP port `5001` directly into `#E1..#En` + `snapshotId`). | Flutter via `appium-flutter-driver`; Unity/games require third-party AltTester or image plugins. | Flutter supported via semantics tree; Unity/game canvases rely on coordinate taps or external tools. | **Strong on canvas/WebGL/Flutter/games** because VLM operates purely on rendered pixels (except `FLAG_SECURE` black screens). | Falls back to screenshot + pixel coordinates when accessibility tree is empty. | **Industry benchmark for Unity / Cocos / Unreal games** via embedded Poco SDK + OpenCV image recognition. | Depends on the external test runner attached to the device farm. | Depends on uploaded test framework (Appium/AltTester/etc.). |
| **Air-Gapped / Zero-Telemetry Compliance & Commercial TCO** | **100% pure-offline default** (`Personal` free forever, up to 5 devices, zero telemetry, verifiable by packet capture); `Pro` ($19/mo · ¥49/mo), `Team` ($79/mo · ¥399/mo, **unlimited seats**, 2 nodes / 15 devices), `Enterprise` (air-gapped offline Ed25519 `AERO1`, $499/mo+ · ¥29,800/yr+). Self-hosted local LLM (`Ollama`/`vLLM`) supported. | **Apache-2.0 free & air-gappable**; TCO is engineering & DevOps maintenance (maintaining Appium nodes, WDA signing, USB watchdogs, device farm UI, and diagnostics separately). | **Apache-2.0 CLI free & local**; Maestro Cloud paid SaaS per flow/device run (requires cloud upload for hosted runs). | **MIT open source**; TCO is **recurring VLM API token spend** per test step/run + local host ops (or self-hosted GPU cluster for air-gapped VLM inference). | **Apache-2.0 / MIT open source**; TCO is LLM/MCP client tokens + building separate CI runner, device hub, and diagnostics tooling. | **Apache-2.0 open source** (commercial AirLab cloud optional); air-gappable locally, Python/OpenCV dependency management across OSes. | **Open source** (Apache-2.0 / LGPL); air-gappable on intranet; TCO is multi-service infrastructure ops (DB, MQ, agents, upgrades) + separate AI/automation stack. | **Zero hardware CapEx**, high **recurring per-parallel-device OpEx** (typically $199–$500+/mo per parallel real device seat); **cannot run air-gapped** (app binaries & test traffic traverse public cloud). |

---

## 2. Honest Trade-Off Summary: When Another Tool May Fit Better

Every architecture makes trade-offs. Choose based on your real constraints:

- **Choose Appium 2** if your organization already has thousands of mature Java/Python W3C WebDriver scripts and a dedicated platform team maintaining them *(note: AeroTest `Enterprise` also exposes a pure-Go `/wd/hub` WebDriver gateway for incremental migration)*.
- **Choose Maestro** if you only need lightweight local Android/iOS declarative YAML flows and do not need browser remote streaming, HarmonyOS NEXT, built-in network/perf diagnostics, or AI MCP/human-takeover workflows.
- **Choose Midscene.js** if your primary target is canvas-heavy Web apps or rapid pixel-only visual prototyping where accessibility trees do not exist and VLM token cost is secondary.
- **Choose Airtest / Poco** if your primary workload is full-screen 3D mobile games (Unity/Cocos/Unreal) with in-engine Poco SDK instrumentation *(or pair Unity Poco directly with AeroTest via [`drivers/driver-unity-poco`](../drivers/driver-unity-poco/))*.
- **Choose BrowserStack / Sauce Labs** if you have zero tolerance for maintaining physical USB handsets, have no air-gap/data-residency constraints, and need instant access to hundreds of international device models on demand.
- **Choose AeroTest (`v1.5.1`)** if you want **one zero-dependency binary** unifying Android + iOS + HarmonyOS NEXT real-device 60fps remote control, `#E1` + `snapshotId` token-efficient AI/MCP execution, 4-state human takeover, Deep Diagnostics Lab (CPU/FPS/MITM/Mock), and deterministic YAML CI gates — **100% offline with zero telemetry**.

---

## 3. Record Your Own Lab Benchmark

Never rely on vendor marketing slides when hardware, USB hubs, ROM firmware, and app complexity vary wildly. Run the two zero-dependency scripts in this directory against your own physical phones and record your measurements below.

### Exact Commands

```bash
# 1. Deterministic structural token baseline (open 3-scenario fixture suite)
node benchmarks/run-token-benchmark.mjs

# 2. Live hardware token & UI-tree capture measurement on your connected phone
node benchmarks/run-token-benchmark.mjs \
  --live http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --out ./benchmark-token-live.md

# 3. Live soak & reliability benchmark (latency p50/p95/p99, error breakdown, MTBF)
node benchmarks/run-soak-benchmark.mjs \
  --server http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --iterations 200 \
  --interval-ms 500 \
  --out ./benchmark-soak-live.md
```

### Lab Benchmark Recording Template

| Date | Device Model & OS / ROM | Tool & Version | Transport (USB / Wi-Fi) | `#E1` / Tree Bytes & Est. Tokens | UI Tree `p50 / p95 / p99` (ms) | Soak Iterations & Success Rate | Error Breakdown (`timeout / stale / 5xx / net`) | Empirical MTBF | Notes (Cold vs Warm / App Version) |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| `YYYY-MM-DD` | *e.g. Pixel 8 · Android 15* | `AeroTest v1.5.1` | USB 3.0 Hub | *from `run-token-benchmark --live`* | *from `run-soak-benchmark`* | *e.g. 200 / 100%* | `0 / 0 / 0 / 0` | *> 200 iters* | Warm run, app vX.Y.Z |
| `YYYY-MM-DD` | *e.g. iPhone 15 · iOS 18.x* | `AeroTest v1.5.1` | USB-C (macOS) | *record live output* | *record live output* | *record live output* | *record live output* | *record live output* | Warm run, WDA ready |
| `YYYY-MM-DD` | *e.g. Mate 60 · HarmonyOS NEXT* | `AeroTest v1.5.1` | USB-C (`hdc`) | *record live output* | *record live output* | *record live output* | *record live output* | *record live output* | Warm run, `uitest` active |
| `YYYY-MM-DD` | *Same handset as above* | *Baseline tool (e.g. Appium 2)* | Same USB cable | *record equivalent* | *record equivalent* | *record equivalent* | *record equivalent* | *record equivalent* | Same APK/IPA, identical 10-step flow |
