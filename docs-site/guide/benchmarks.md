# Benchmarks & Architecture Evaluation

AeroTest ships a **zero-dependency, fully reproducible benchmark harness** ([`benchmarks/`](https://github.com/yingshuaichen/aerotest/tree/main/benchmarks), Node.js `>= 22`) so engineering and QA teams can verify token efficiency, UI-tree capture latency, long-running soak reliability (MTBF), and total cost of ownership on their own physical devices.

::: info Measurement Integrity Principle
AeroTest **never publishes fabricated lab charts** pretending to be measured on real handsets. Every benchmark result strictly separates:
1. **Deterministic structural calculations** (`mode: "fixture"`) computed directly by [`run-token-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-token-benchmark.mjs) using exact UTF-8 byte counts and published tokenization formulas over open multi-screen mobile UI fixtures.
2. **Live hardware measurements** (`mode: "live"`) generated directly on **your own connected physical phones** when you pass `--live http://127.0.0.1:8080 --serial <SERIAL>` or run [`run-soak-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-soak-benchmark.mjs).
3. **Synthetic CI dry runs** (`mode: "dry-run"`) explicitly tagged for offline harness validation only — never real hardware latency.
:::

---

## 1. Deterministic Token Efficiency: `#E1` UI Tree vs. Raw XML vs. Pure Vision

Most AI mobile testing approaches hit a steep cost and latency wall because they either feed verbose raw `uiautomator` / WDA XML dumps into the LLM or upload full-resolution screenshots on every step. AeroTest extracts only visible interactive controls into compact `#E1..#En` references paired with a deterministic `snapshotId` stale-page guard — and once an exploratory flow succeeds, crystallizes it into declarative YAML for **zero-LLM-token** CI replay.

### 3-Scenario Open Fixture Breakdown (Reproducible via `node benchmarks/run-token-benchmark.mjs`)

All numbers below are computed deterministically from the 3 built-in multi-screen scenarios (9 realistic mobile screens total) inside [`benchmarks/run-token-benchmark.mjs`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/run-token-benchmark.mjs):

| Scenario | Resolution | Screens | AeroTest `#E1` (Bytes / Tokens) | Raw XML Dump (Bytes / Tokens) | OpenAI Vision High (Tokens) | Claude Vision (Tokens) | `#E1` vs. Raw XML | `#E1` vs. OpenAI Vision |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **E-Commerce Product → Cart → Checkout** (`ecommerce_checkout`) | `1080×2400` | 3 | 1,377 B / **344** | 19,268 B / 4,816 | 1,445 | 1,477 | **-92.86%** | **-76.19%** |
| **Social Feed Discovery → Post → Comments** (`social_feed_scroll`) | `1080×2400` | 3 | 1,637 B / **410** | 18,511 B / 4,628 | 1,445 | 1,477 | **-91.14%** | **-71.63%** |
| **App Settings → Privacy → OS Permission Dialog** (`settings_permission_flow`) | `720×1280` | 3 | 991 B / **248** | 16,544 B / 4,136 | 1,105 | 1,229 | **-94.00%** | **-77.56%** |
| **3-Scenario Average** | Mixed (720p & 1080p) | 9 total | **334 tok/step** | 4,527 tok/step | 1,332 tok/step | 1,394 tok/step | **-92.62%** | **-74.92%** |

### 10-Step User Journey Cumulative Perception Cost

| Approach | Cumulative Perception Tokens (10 Steps) | Operational Impact |
| :--- | ---: | :--- |
| **AeroTest Crystallized YAML Replay (CI runs 2..N)** | **0** | Deterministic structured-locator + pure-Go snapshot fallback replay; zero LLM tokens in CI |
| **AeroTest `#E1` Compact UI Tree (AI Exploration)** | **3,340** | `snapshotId` guards every click against sudden popups (`409 SNAPSHOT_STALE`); screenshots fetched only when visual audit is needed |
| **Pure-Vision Screenshot (OpenAI GPT-4o high-detail)** | 13,320 | Single frame per step (`1,105` tok @ `720×1280`, `1,445` tok @ `1080×2400`); blind on `FLAG_SECURE` banking/password screens |
| **Pure-Vision Screenshot (Standard VLM Band)** | 11,000–16,000 | Typical `1,100–1,600` tokens/frame across mainstream multimodal models |
| **Pure-Vision Screenshot (Claude Vision)** | 13,940 | `ceil((w * h) / 750)` after long-edge `1568px` resize (`1,229` tok @ `720×1280`, `1,477` tok @ `1080×2400`, `1,844` tok @ `1080×1920`) |
| **Raw Android XML Hierarchy Dump** | 45,270 | Full unpruned layout wrappers, dividers, and system chrome sent every step |

### Transparent Tokenization Formulas

- **Text payloads (JSON / XML)**: `ceil(chars / 4)` over exact UTF-8 payloads (exact byte and character counts are also exported in `--json` so you can apply any model-specific tokenizer).
- **OpenAI GPT-4o / GPT-4.1 `detail: "high"`**: Scale to fit `2048×2048`, scale shortest side `≤ 768px`, count `512×512` tiles → `85 + 170 * tiles` (`720×1280` = 6 tiles = `1,105` tokens; `1080×1920` = 6 tiles = `1,105` tokens; `1080×2400` = 8 tiles = `1,445` tokens).
- **Anthropic Claude Vision**: Resize long edge `≤ 1568px` → `ceil((w * h) / 750)`.

---

## 2. Architecture Paradigms, Setup Complexity & TCO Evaluation

The matrix below compares publicly verifiable architectural traits, platform reach, grounding mechanisms, and commercial TCO across AeroTest `v1.5.13` and mainstream mobile testing paradigms *(full version with trade-off notes and lab template in [`benchmarks/compare-matrix.md`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/compare-matrix.md))*:

| Dimension | **AeroTest (`v1.5.13`)** | **Traditional WebDriver Script Stack** | **Declarative Local Flow CLI** | **Pure-Vision VLM Runner** | **Lightweight Protocol-Only MCP Bridge** | **Image-Template & Game-RPC Tooling** | **Multi-Service Self-Hosted Device Wall** | **Public Cloud Device Farm SaaS** |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Deployment Footprint & Runtime Deps** | **Single static Go binary** or Desktop app; embedded SQLite (`Personal`/`Pro`/`Team`); zero JVM/Node/Python. Enterprise HA via PG + Redis + Helm. | Heavy multi-layer server + platform drivers + Android SDK / Java + Xcode/WDA + client SDKs. | JVM/Node CLI + local `adb` / Xcode tools. | Node.js/Python runner + device bridge + external VLM API key. | Node.js/Python MCP server + local `adb` / `simctl` / WDA. | Python + native CV libraries + optional desktop IDE. | Multi-service stack (web + microservices + external DB + MQ + Redis + per-OS agents). | SaaS cloud (zero local hardware); requires corporate internet egress & local tunnel binary for staging APIs. |
| **Platforms Covered** | **Android (4.4–16+)**, **iOS (15–26+ & Simulators)**, **HarmonyOS NEXT (API 12+)** + 8 built-in China OEM `device-quirks` packs (HyperOS/EMUI/MagicOS/ColorOS/OriginOS/Transsion). | Android & iOS first-class; HarmonyOS via community adapters; OEM quirks require custom scripts. | Android & iOS; no first-class HarmonyOS NEXT or China OEM install-dialog automation. | Cross-platform via screenshots; OEM popups handled via VLM prompts rather than deterministic rules. | Android & iOS local devices/simulators; no HarmonyOS NEXT or OEM quirks pack. | Android, iOS & desktop; strong on game canvases with embedded SDK instrumentation. | Android & iOS (some add HarmonyOS); proven device wall, heavier multi-service ops. | Broad international Android & iOS catalog; limited HarmonyOS NEXT & mainland China OEM ROM variants. |
| **Screen Streaming & Human Takeover Mutex** | **Sub-40ms 60fps H.264** + multi-tab stream pooling + 2/3/4-col wall + **4-state mutex** (`IDLE` / `AI_DRIVING` / `WAITING_HUMAN` / `HUMAN_MANUAL`) + 1:1 `FLAG_SECURE` overlay. | None built-in (headless WebDriver). | None built-in (CLI playback / hosted recordings). | Playback reports only; no 60fps remote control or mutex lock. | None (MCP tool calls only). | IDE screen preview; no multi-user web hub or AI/human mutex. | Browser remote control with manual device lock; not AI-agent mutex aware. | Hosted web live sessions (cloud latency); no local USB 60fps or mid-run AI/human handoff. |
| **Primary Element Grounding Strategy** | **Compact `#E1` UI Tree + `snapshotId` stale-page guard** + WebView CDP + **3-tier playback** (Locator → Pure-Go Snapshot → AI Self-Heal) + YAML crystallization (`0` tokens in CI). | W3C WebDriver locators (`id`, `accessibility id`, `XPath`); verbose XML dumps. | Declarative YAML semantic selectors with implicit waits. | **VLM-first pixel grounding** (screenshots → coordinates); higher token spend; blind on `FLAG_SECURE`. | Accessibility tree + screenshot MCP calls; no `snapshotId` stale guard or YAML crystallization. | Computer-vision template matching + in-engine RPC hierarchy. | Delegates automation grounding to external script runners. | Runs customer-supplied third-party test suites in hosted cloud. |
| **Non-Native Engines (Flutter / Unity / Games)** | Native tree + WebView/ArkWeb CDP + pure-Go snapshot fallback + MIT **`ATDP v1` `driver-unity-poco`** (Unity TCP `5001` → `#E1`). | Requires separate third-party framework drivers or image plugins. | Flutter semantics tree; games need coordinates/external tools. | Strong on pixel/canvas/WebGL (except `FLAG_SECURE`). | Screenshot coordinate fallback when tree is empty. | Specialized for Unity/Cocos/Unreal via embedded RPC SDK + CV. | Depends on attached external runner. | Depends on uploaded test framework. |
| **Air-Gapped / Zero-Telemetry & Commercial TCO** | **100% pure-offline default** (`Personal` free forever, up to 5 devices, zero telemetry); `Pro` ($19/mo · ¥49/mo), `Team` ($79/mo · ¥399/mo, **unlimited seats**, 2 nodes / 15 devices), `Enterprise` (air-gapped Ed25519 `AERO1`). Supports local `Ollama`/`vLLM`. | Free & air-gappable; TCO is DevOps maintenance across separate farm, WDA, proxy & profiling stacks. | Local CLI free; hosted cloud billed per flow/run. | Open-source runners; TCO is recurring VLM API token spend or self-hosted GPU cluster. | Open source; TCO is LLM tokens + separate device hub/CI/diagnostics stack. | Open-source core; cross-OS Python/CV env management overhead. | Open source & intranet-deployable; TCO is multi-service DB/MQ/agent ops. | Zero hardware CapEx, high recurring per-parallel-device OpEx ($199–$500+/mo/slot); cannot run air-gapped. |

---

## 3. Run Benchmarks on Your Own Hardware Lab

Clone the open ecosystem repo (requires only **Node.js `>= 22`**, zero `npm install` needed for the benchmark scripts) and execute against your own physical phones:

```bash
git clone https://github.com/yingshuaichen/aerotest.git
cd aerotest
```

### Step 1: Reproduce the Deterministic Token Fixture Baseline

```bash
# Crisp Markdown summary table
node benchmarks/run-token-benchmark.mjs

# Structured JSON output for CI pipelines
node benchmarks/run-token-benchmark.mjs --json --out ./token-fixture.json
```

### Step 2: Measure Your Own Physical Phone (`--live`)

Start AeroTest (`aerotest up` or Desktop App), plug in your Android, iOS, or HarmonyOS NEXT phone, look up its serial via `aerotest devices --json`, and measure real capture latency, byte size, and token cost:

```bash
node benchmarks/run-token-benchmark.mjs \
  --live http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --out ./token-live-report.md
```

::: tip Authenticated LAN / Enterprise Servers
If benchmarking against a `Team` or `Enterprise` node over LAN, pass `--token <YOUR_JWT_TOKEN>` to either `run-token-benchmark.mjs` or `run-soak-benchmark.mjs`.
:::

### Step 3: Run a Live Hardware Soak & Reliability Benchmark (Latency & MTBF)

Measure steady-state UI hierarchy latency (`p50` / `p95` / `p99` / `max`), success rate, categorized failure counts (`timeout`, `stale_snapshot`, `http_5xx`, `http_4xx`, `network`), consecutive failure streaks, and empirical MTBF:

```bash
# 200-iteration warm soak (500 ms interval)
node benchmarks/run-soak-benchmark.mjs \
  --server http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --iterations 200 \
  --interval-ms 500 \
  --out ./soak-live-report.md

# Offline CI schema & percentile math verification (explicitly tagged mode: "dry-run")
node benchmarks/run-soak-benchmark.mjs --dry-run --iterations 10 --json
```

### Fairness Checklist for Cross-Tool Comparisons

1. **Same physical phone & USB path**: Identical model, OS/ROM version, battery `≥ 60%`, thermal steady state, and unlocked screen.
2. **Same app binary & reset state**: Identical `.apk` / `.ipa` / `.hap` build with clean app data before each tool's trial.
3. **Separate cold vs. warm runs**: Report daemon/WDA cold startup separately from steady-state step latency.
4. **Identical 10-step journey**: Run the exact same user path under identical network conditions.
5. **Preserve raw JSON artifacts**: Record hardware metadata and `--json` outputs using the template in [`benchmarks/compare-matrix.md`](https://github.com/yingshuaichen/aerotest/blob/main/benchmarks/compare-matrix.md#3-record-your-own-lab-benchmark).

---

## Next Steps

- Understand AeroTest's `#E1` + `snapshotId` & 4-state mutex design: [What is AeroTest](/guide/why-aerotest)
- Connect Cursor, Claude Code, Codex, Trae, or Antigravity in 60s: [CLI, MCP & Dual-Habitat Skills](/guide/mcp-server)
- Plan your physical USB hub, power, and cooling setup: [Device Lab Hardware BOM](/guide/hardware-lab-bom)
- Compare `Personal` / `Pro` / `Team` / `Enterprise` editions: [Pricing](/guide/pricing)
