# Architecture Paradigms, Setup Complexity & TCO Evaluation Matrix

> **Honesty & Verification Policy**: This matrix evaluates **publicly verifiable architectural paradigms, runtime dependencies, protocol properties, and total cost of ownership models** as of AeroTest `v1.5.12`. It intentionally **does not publish unverified lab speed claims** against external tools. To measure latency, reliability, or token spend on your own phones, run the reproducible harness commands in [Record Your Own Lab Benchmark](#3-record-your-own-lab-benchmark) below.

---

## 1. Architecture Paradigm Comparison Matrix

| Dimension | **AeroTest (`v1.5.12`)** | **Traditional WebDriver Script Stack** | **Declarative Local Flow CLI** | **Pure-Vision VLM Runner** | **Lightweight Protocol-Only MCP Bridge** | **Image-Template & Game-RPC Tooling** | **Multi-Service Self-Hosted Device Wall** | **Public Cloud Device Farm SaaS** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Deployment Footprint & Runtime Deps** | **Single static Go binary** (or native Desktop app); embedded SQLite (`Personal`/`Pro`/`Team`); zero JVM/Node/Python required. Enterprise HA scales via PostgreSQL + Redis + Helm. | Heavy multi-layer runtime (Node.js/Java server + platform drivers + Android SDK/JDK + Xcode/WDA + client SDKs). | JVM/Node CLI + local `adb` / Xcode toolchain; lightweight local authoring. | Node.js/Python runner + device bridge + external multimodal VLM API key required for every step. | Node.js/Python MCP server + local `adb` / simulator / WDA bridge; minimal footprint for IDE bridging only. | Python runtime + native computer-vision libraries + optional desktop IDE. | Multi-service infrastructure (web + Java/Node microservices + external DB + message queue + Redis + per-OS agents). | Zero local hardware setup (SaaS); requires corporate outbound internet and reverse tunnel binaries for staging APIs. |
| **Platforms & OEM ROM Coverage** | **Android (4.4–16+)**, **iOS (15–26+ & Simulators)**, **HarmonyOS NEXT (API 12+)**. Built-in 8 `device-quirks` packs for Xiaomi HyperOS/MIUI, Huawei EMUI, Honor MagicOS, OPPO ColorOS, vivo OriginOS, Samsung One UI, Transsion, Pixel/AOSP; install-time & playback popup auto-dismissal. | Android & iOS first-class; HarmonyOS via community adapters; OEM ROM dialogs require custom scripts. | Android & iOS standard flows; limited HarmonyOS NEXT and China OEM install-dialog automation. | Cross-platform wherever screenshots are available; OEM popups handled via VLM prompts rather than deterministic rules. | Local Android & iOS dev phones/simulators; no built-in HarmonyOS NEXT or OEM ROM rules library. | Android, iOS & desktop; strong on game canvases with embedded SDK instrumentation. | Android & iOS (some add HarmonyOS); proven for multi-brand physical racks with higher per-OS ops overhead. | Broad public international real-device catalog; limited HarmonyOS NEXT and mainland China OEM ROM variants. |
| **Screen Streaming & Human Takeover Mutex** | **Sub-40ms 60fps H.264 streaming** (bounded queues + multi-tab stream pooling + 2/3/4-col live wall) + strict **4-state control mutex** (`IDLE` / `AI_DRIVING` / `WAITING_HUMAN` / `HUMAN_MANUAL`) for 60fps OTP/CAPTCHA takeover & resume; 1:1 `FLAG_SECURE` interactive overlay. | Headless protocol automation; no built-in interactive browser streaming or AI/human mutex. | CLI/cloud playback recordings; no built-in interactive browser remote control or AI/human mutex. | Visual playback reports; no built-in 60fps multi-user remote control or hardware mutex lock. | Tool-call interface only; no interactive 60fps remote control canvas or human takeover lock. | Local IDE preview; no multi-user web device hub or 4-state AI/human mutex. | Browser remote control with manual device locking; not AI-agent mutex aware (`WAITING_HUMAN` / hand-back). | Hosted browser live sessions (cloud latency); manual and automated sessions separated without local USB 60fps handoff. |
| **Primary Element Grounding Strategy** | **Compact `#E1` UI Tree + `snapshotId` stale-page guard** (`409 SNAPSHOT_STALE`) + WebView/ArkWeb CDP + **3-tier playback fallback** (Structured Locator → Pure-Go Element Snapshot → AI Self-Healing) + YAML crystallization (`0` LLM tokens on CI replay). | Verbose XML hierarchy dumps & W3C WebDriver locators (`id`, `accessibility id`, `XPath`); no `#E1` compression or `snapshotId` guard. | Declarative YAML semantic selectors with implicit waits; no `#E1` AI token protocol or `snapshotId` guard. | **VLM-first pixel grounding** (screenshots sent to multimodal LLM → coordinates); resilient on canvas UIs, higher token cost & blind on `FLAG_SECURE` screens. | Accessibility tree + screenshot MCP calls; lacks `snapshotId` stale-click blocking, 3-tier self-healing, and YAML crystallization. | Computer-vision template matching + in-engine RPC hierarchy; pure image templates are sensitive to DPI/theme shifts. | Delegates automation grounding to whatever external test script runner is attached. | Executes uploaded third-party test scripts in hosted cloud infrastructure. |
| **Non-Native Engines (Flutter / Unity / Games)** | Native accessibility + **WebView/ArkWeb CDP** + **pure-Go element snapshot fallback** (zero CGo/OpenCV) + MIT **`ATDP v1` `driver-unity-poco`** (bridges Unity TCP port `5001` directly into `#E1..#En` + `snapshotId`). | Requires separate third-party framework drivers or image plugins per engine. | Flutter semantics tree supported; game canvases rely on coordinate taps. | Strong on rendered pixels/canvas/WebGL (except `FLAG_SECURE` protected screens). | Falls back to screenshot + pixel coordinates when accessibility tree is empty. | Specialized for 3D game engines when in-engine RPC SDK instrumentation is embedded. | Depends on attached external automation runner. | Depends on uploaded test framework. |
| **Air-Gapped Compliance & Commercial TCO** | **100% pure-offline default** (`Personal` free forever, up to 5 devices, zero telemetry, verifiable by packet capture); `Pro` ($19/mo · ¥49/mo), `Team` ($79/mo · ¥399/mo, **unlimited seats**, 2 nodes / 15 devices), `Enterprise` (air-gapped offline Ed25519 `AERO1`, $499/mo+ · ¥29,800/yr+). Local `Ollama`/`vLLM` supported. | Free & air-gappable; hidden TCO is DevOps maintenance across separate farm UI, signing, proxy, and profiling tools. | Local CLI free; hosted cloud execution billed per flow/run with cloud upload required. | Open-source runners; TCO is **recurring VLM API token spend** per step/run or self-hosted GPU cluster ops. | Open-source bridge; TCO is LLM tokens plus building separate device hub, CI reporting, and diagnostics stacks. | Open-source core; cross-OS Python/native CV dependency maintenance overhead. | Air-gappable on intranet; TCO is multi-service DB/MQ/agent maintenance plus separate AI/automation layer. | Zero hardware CapEx, high **recurring per-parallel-device OpEx** ($199–$500+/mo per concurrent slot); **cannot run air-gapped**. |

---

## 2. Engineering Trade-Off Guide: Choosing the Right Architecture

Every architecture makes explicit trade-offs. Choose based on your team's primary constraints:

- **Traditional W3C WebDriver Script Stack** fits organizations with thousands of existing Java/Python WebDriver suites and a dedicated framework team *(note: AeroTest `Enterprise` also exposes a pure-Go `/wd/hub` W3C WebDriver gateway for incremental migration)*.
- **Declarative Local Flow CLI** fits teams needing lightweight local Android/iOS YAML flows without browser remote streaming, HarmonyOS NEXT, built-in network/perf diagnostics, or AI/human takeover workflows.
- **Pure-Vision VLM Runner** fits canvas-heavy prototyping where accessibility trees do not exist and recurring VLM token cost is secondary.
- **Game-Engine Image & RPC Tooling** fits full-screen 3D mobile games with in-engine SDK instrumentation *(or pair Unity TCP RPC directly with AeroTest via [`drivers/driver-unity-poco`](../drivers/driver-unity-poco/))*.
- **Public Cloud Device Farm SaaS** fits teams with zero tolerance for physical USB handsets, no air-gap/data-residency rules, and demand for broad international device catalogs.
- **AeroTest (`v1.5.12`)** fits teams wanting **one zero-dependency binary** unifying Android + iOS + HarmonyOS NEXT real-device 60fps remote control, `#E1` + `snapshotId` token-efficient AI/MCP execution, 4-state human takeover, Deep Diagnostics Lab (CPU/FPS/MITM/Mock), and deterministic YAML CI gates — **100% offline with zero telemetry**.

---

## 3. Record Your Own Lab Benchmark

Never rely on marketing slides when hardware, USB hubs, ROM firmware, and app complexity vary wildly. Run the two zero-dependency scripts in this directory against your own physical phones and record your measurements below.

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

| Date | Device Model & OS / ROM | Stack & Version | Transport (USB / Wi-Fi) | `#E1` / Tree Bytes & Est. Tokens | UI Tree `p50 / p95 / p99` (ms) | Soak Iterations & Success Rate | Error Breakdown (`timeout / stale / 5xx / net`) | Empirical MTBF | Notes (Cold vs Warm / App Version) |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| `YYYY-MM-DD` | *e.g. Pixel 8 · Android 15* | `AeroTest v1.5.12` | USB 3.0 Hub | *from `run-token-benchmark --live`* | *from `run-soak-benchmark`* | *e.g. 200 / 100%* | `0 / 0 / 0 / 0` | *> 200 iters* | Warm run, app vX.Y.Z |
| `YYYY-MM-DD` | *e.g. iPhone 15 · iOS 18.x* | `AeroTest v1.5.12` | USB-C (macOS) | *record live output* | *record live output* | *record live output* | *record live output* | *record live output* | Warm run, CoreDevice / WDA ready |
| `YYYY-MM-DD` | *e.g. Mate 60 · HarmonyOS NEXT* | `AeroTest v1.5.12` | USB-C (`hdc`) | *record live output* | *record live output* | *record live output* | *record live output* | *record live output* | Warm run, `uitest` active |
| `YYYY-MM-DD` | *Same handset as above* | *Internal baseline stack* | Same USB cable | *record equivalent* | *record equivalent* | *record equivalent* | *record equivalent* | *record equivalent* | Same APK/IPA, identical 10-step flow |
