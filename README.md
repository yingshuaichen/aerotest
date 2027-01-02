<div align="center">

<img src="https://yingshuaichen.github.io/aerotest/logo.svg" width="48" height="48" alt="AeroTest Logo" />

# AeroTest

**Real-Device Verification Infrastructure for the AI Era** · Single zero-dependency binary for **Android · iOS · HarmonyOS NEXT** · Launch in 30s · Connect AI agents in 60s · 100% Offline & Zero Telemetry

[![Release](https://img.shields.io/github/v/release/yingshuaichen/aerotest?color=18181b&label=Release)](https://github.com/yingshuaichen/aerotest/releases/latest)
[![Docs](https://img.shields.io/badge/Docs-Official%20Portal-2563eb.svg)](https://yingshuaichen.github.io/aerotest/)
[![Platforms](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS%20%7C%20HarmonyOS-0ea5e9.svg)](#what-is-aerotest--core-philosophy)
[![MCP & CLI](https://img.shields.io/badge/AI-Native%20MCP%20%26%20CLI-16a34a.svg)](#connect-ai-coding-agents-in-60s-mobile-mcp--dual-habitat-skills)
[![Offline & Zero Telemetry](https://img.shields.io/badge/100%25%20Offline-Zero%20Telemetry-0f172a.svg)](#privacy--security-100-offline-zero-telemetry-verifiable-by-packet-capture)
[![License](https://img.shields.io/badge/Ecosystem-MIT%20Open-6366f1.svg)](./LICENSE)

**`English`** | [**`简体中文`**](./README.zh-CN.md) · [**Official Docs**](https://yingshuaichen.github.io/aerotest/) · [**30s Install**](#30-second-install--launch) · [**60s MCP**](#connect-ai-coding-agents-in-60s-mobile-mcp--dual-habitat-skills) · [**Privacy**](#privacy--security-100-offline-zero-telemetry-verifiable-by-packet-capture) · [**Preview**](#product-preview) · [**Downloads**](#editions--downloads) · [**Ecosystem**](#open-ecosystem)

<p align="center">
  <img src="https://yingshuaichen.github.io/aerotest/screenshots/en/01-ai-workbench.png" alt="AeroTest 1:1:1 Tri-Pane AI & Real-Device Control Workbench" width="100%" />
  <br />
  <sub>1:1:1 Tri-Pane AI Real-Device Control Workbench: Natural-Language AI Command Stream · 60fps Live Real-Device Control & Human Takeover · Real-Time UI Tree (#E1/#E2) & Plugin Sandbox</sub>
</p>

</div>

---

## What is AeroTest & Core Philosophy

**AeroTest** is a single-binary, zero-dependency real-device testing and diagnostics platform built for the AI era. It is grounded in four architectural principles:

- **The bottleneck is real-device execution, not code generation** — Large models write mobile code in seconds; the real gap is giving AI and engineers a safe, stable, auditable execution layer over physical Android, iOS, and HarmonyOS NEXT hardware, complete with 4-state control mutex locks and 60fps human takeover on login/CAPTCHA flows.
- **Real UI trees first — no blind screenshot token burn** — **Automatically assigns compact numeric labels (like `#E1`, `#E2`) to every button on screen** so AI taps accurately by number without uploading full screenshots every step; verifies the screen hasn't changed right before each tap to block popup mis-clicks instantly; protected password and payment screens automatically render a 1:1 interactive overlay for safe clicks.
- **Explore once, crystallize into deterministic engineering assets** — Once an AI exploration or natural device recording succeeds, freeze the verified path into declarative YAML cases and multi-device suites governed by a 4-stage Test Engineering Studio and strict 3-state release gates (`passed / failed / not_tested`).
- **Single zero-dependency binary × open ecosystem** — No external runtimes or databases; start in 30 seconds from one executable while building on an MIT-open ecosystem spanning **5 plugin categories**, `ATDP v1` open device drivers + Python/TypeScript/Go SDKs, 10 official studio panels, 12 Dual-Habitat `SKILL.md` workflows, 8 device-quirks packs, and the 21-item [`registry.json`](./registry.json) marketplace index.

> Read the full architectural thesis in [What is AeroTest](https://yingshuaichen.github.io/aerotest/guide/why-aerotest).

---

## 30-Second Install & Launch

> Choose **any one** of the three options below. `Personal`, `Pro`, and `Team` control nodes include a built-in, zero-config single-file SQLite database — all test cases, suites, run histories, screenshots/recordings, and settings are stored locally under `~/.aerotest/` with no external database required.

### Option 1: Download Native Desktop App (Recommended, Double-Click to Launch)

Download the installer for your OS from [Desktop App Installers (v1.5.14)](#desktop-app-installers-v155) below (or [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases)) and launch it directly — no terminal required.

### Option 2: 1-Line Install & Launch (`curl` / `irm`, Auto-Opens Browser)

Once `aerotest up` is ready, it **automatically opens your default browser** (pass `--no-open` on headless hosts or in CI):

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

### Option 3: Zero-Install via `npx` (Ships Prebuilt 6-Platform Binaries)

Launch directly via `npx` without manually downloading a binary (also auto-opens your browser; pass `--no-open` to disable):

```bash
# Official npm registry
npx aerotest@latest up

# Mainland China mirror (fast CDN binary download)
npx --registry=https://registry.npmmirror.com aerotest@latest up
```

### Plug In a Phone, Diagnose & Upgrade Anytime

- `aerotest up` automatically opens **`http://localhost:8080`** (passwordless on localhost, or use the Desktop App). The UI **automatically follows your system language** (English by default outside Chinese locales; Simplified Chinese in Chinese locales) with **1-click switching** in the top bar.
- Plug in an Android, iOS, or HarmonyOS NEXT phone via USB to start controlling immediately; built-in canvas anomaly guidance helps resolve USB authorization or stream issues step by step.
- Everyday maintenance commands:

```bash
# Diagnose local USB drivers, ADB / iOS / HDC toolchains, and host health
aerotest doctor

# 1-command atomic self-upgrade (SHA-256 verified)
aerotest upgrade
```

> **One Host on LAN, Unlimited Team Member Accounts via Browser**: Activate the built-in **14-day Team trial** or apply a `Team` license, run `aerotest up --listen 0.0.0.0:8080` on a single host, and create **unlimited `admin` / `member` team accounts** — teammates simply open `http://<host-lan-ip>:8080` in their browser with zero client installation. See [30-Second Quick Start](https://yingshuaichen.github.io/aerotest/guide/getting-started) for LAN, Docker, and reverse-proxy guides.

---

## Connect AI Coding Agents in 60s (Mobile MCP & Dual-Habitat Skills)

> **Prerequisite**: Install and start AeroTest first using any option in [30-Second Install & Launch](#30-second-install--launch) (keep AeroTest Desktop open, or keep `aerotest up` running in a terminal), and plug in a physical phone over USB.

Give **Cursor, Claude Code, Antigravity, Trae, and OpenAI Codex** direct, deterministic control over physical Android, iOS, and HarmonyOS NEXT phones:

### Step 1: One-Command MCP + Dual-Habitat Skill Setup (Recommended)

```bash
# 1. Auto-detect config, back up safely, and register AeroTest MCP (cursor / claude-code / antigravity / trae)
aerotest mcp install --client cursor
aerotest mcp install --client claude-code
aerotest mcp install --client antigravity

# 2. Install the official Dual-Habitat skill so your agent masters #E1/#E2 refs & stale-page guard
aerotest skill install --target cursor

# 3. Verify the running server & online devices (requires AeroTest Desktop or `aerotest up` running)
aerotest devices --json
```

### Or Manual Setup: Copy-Paste MCP JSON Configuration

**Streamable HTTP Mode (Recommended, zero proxy — Cursor, Antigravity & any Streamable HTTP MCP client)**:

```json
{
  "mcpServers": {
    "aerotest": {
      "url": "http://127.0.0.1:8080/api/v1/mcp"
    }
  }
}
```

> Defaults to the `standard` profile (**35** device, Skill & diagnostics tools). Append `?profile=readonly` (**14** read-only tools) or `?profile=full` (**37** full tools, adding `run_device_shell` & `webview_cdp_command`) if needed.

**Local `stdio` Mode (Claude Code & generic stdio MCP clients)**:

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

### Typical 3-Step Loop: Code → Verify on Real Phone → Fix

1. **Install & Launch**: Call `install_app` + `launch_app` to push your freshly built `.apk` / `.ipa` / `.hap` onto a real device and open it.
2. **Inspect Real UI Tree / Screenshot**: Call `dump_ui_hierarchy` for compact button numbers (`#E1`, `#E2`) and `snapshotId` stale-page protection (only call `capture_screenshot` when visual inspection is needed).
3. **Test, Triage & Fix**: Drive the flow via `tap` / `input_text` / `batch_actions`, pull crash logs and redacted network evidence with `read_device_logs` / `capture_bug_triage_pack`, patch your code, and re-verify immediately.

> Explore all 37 built-in MCP tools (35 default `standard`), 3-tier safety profiles, and 12 Dual-Habitat `SKILL.md` guides in [CLI, MCP & Dual-Habitat Skills](https://yingshuaichen.github.io/aerotest/guide/mcp-server).

---

## Privacy & Security: 100% Offline, Zero Telemetry, Verifiable by Packet Capture

> **Keep your physical devices, source code, and test artifacts 100% on your own machine or private intranet.**

- **100% Pure Offline Default (`offline` Mode)**: `Personal`, the built-in 14-day local trial, and air-gapped offline Ed25519 `AERO1` licenses run completely offline with **zero outbound requests** — a single standalone binary with an embedded SQLite database handles device control, 60fps streaming, recording/playback, UI-tree inspection, and reporting locally. Pair with intranet `Ollama` or `vLLM` for fully air-gapped AI.
- **Opt-In Online Subscription (`subscription` Mode) with Zero Telemetry**: Activated only when an admin explicitly enters a subscription code (`AERO-SUB-...`) and accepts the privacy notice. Issues a **35-day offline Ed25519 lease token** bound to the anonymous instance fingerprint (`fp_...`) — keeps running offline for **35 days + a 14-day grace period**, silently refreshing every **7 days** when online while transmitting only the activation code and anonymous fingerprint with zero telemetry.
- **Zero Silent Phone-Home & Verifiable by Packet Capture**: No device serials, package names, screenshots, UI trees, captured traffic, or usage analytics are ever collected, and no cloud login is required. Inspect traffic with Wireshark, `tcpdump`, or your corporate egress firewall — unless you explicitly configure an external LLM API, opt into an online subscription code, or manually run `aerotest upgrade`, AeroTest makes **zero outbound internet requests**.
- **Never Lock User Data**: After a license or subscription expires and the 14-day grace period ends, AeroTest smoothly downgrades to `Personal` while preserving **100% read, export, and delete access** to all historical projects, cases, pages/elements, runs, media, patrol configs, and alert configs.

---

## Product Preview

### 1. AI Omni-Workbench & High-Freedom Workspace
Drive real phones in natural language with live execution traces, mid-run steering, compact button numbering with anti-popup mis-click protection, 4-state mutex takeover on login/CAPTCHA, 1-click YAML export, and a sandboxed 3rd-pane plugin slot. Built with progressive `1:1:1` split expansion, centered-handle resizing, double-click reset, edge-dock minimize, pop-out secondary windows, and instant AI/Classic mode switching *(see the full tri-pane control workbench preview at the [top of this README](#aerotest))*.

### 2. Script Automation Recording, Dual-Mode Playback & 4-Stage Studio
**Record once on 1 device → reuse your Page & Element Library → replay deterministically across N devices.**
- **Zero-code 15+ event recording on real phones**: Operate a live 60fps phone naturally to generate semantic YAML (Launcher-to-`launchApp` upgrade, continuous `inputText` + backspace aggregation, drag-and-drop reordering, and 1-click visibility/text assertions) alongside visual editing or AI export.
- **Element-Library-First reuse & batch save**: Every tap and input queries your Project's Page & Element Library first (showing inline reuse badges) and crops snapshots for newly discovered controls for 1-click batch saving.
- **3-tier Dual-Mode Playback (zero CGo/OpenCV) & `device-quirks` Popup Auto-Retry**: Replay on a single phone or fan out in parallel across a **1-to-N device matrix** using **Structured Locator → Pure-Go Element Snapshot Image Fallback → AI Self-Healing**, with automatic **`device-quirks` ROM popup dismissal & retry** before step failure plus an **install-time popup guard**.
- **From one recording to batch automation & CI gates**: Drive parallel multi-device regression suites, 24/7 scheduled Cron patrols, strict 3-state release gates (`passed / failed / not_tested`), pure-Go visual baselines, and Feishu/DingTalk/WeCom/Slack alerts.

![4-Stage Test Engineering Studio](https://yingshuaichen.github.io/aerotest/screenshots/en/02-engineering-studio.png)

### 3. Multi-Platform Device Hub & Adaptive Live Wall
Manage physical Android (4.4–15+), iOS (including **iOS 17–26 native sessions & Xcode Simulators**), and HarmonyOS NEXT devices in one workspace with sub-40ms H.264 remote control, **multi-tab seamless stream pooling & multi-viewer control arbitration**, **persistent screenshot & recording capture with 1-click sharing**, **built-in Device File Manager** (browse, upload & download files), concurrent installs with **install-time popup guard**, an **adaptive 2/3/4-column multi-device live wall with 1-to-N semantic sync**, and self-healing hardware watchdogs.

![Multi-Platform Device Hub](https://yingshuaichen.github.io/aerotest/screenshots/en/03-device-hub.png)

### 4. Deep Diagnostics Lab
Zero-root live CPU, PSS memory, render FPS/Jank, and battery thermal curves synchronized with USB zero-config HTTP/HTTPS capture, natural-language API mocking, 6 overseas weak-network presets, and 1-click redacted Bug Forensics bundles.

![Deep Diagnostics Lab](https://yingshuaichen.github.io/aerotest/screenshots/en/04-diagnostics-lab.png)

---

## Editions & Downloads

AeroTest uses a **Core-Closed, Ecosystem-Open** model: **one unified single-file binary** ships all 4 tiers and upgrades in place via pure-offline Ed25519 `AERO1` keys or opt-in online subscription codes (`AERO-SUB-...`) — zero reinstallation or data migration required. Expired licenses smoothly downgrade to `Personal` after a 14-day grace period and **never lock your data**.

| Capability | `Personal` *(Free Forever)* | `Pro` *(Personal Pro)* | `Team` *(Agile Team)* | `Enterprise` *(Enterprise HA)* |
| :--- | :--- | :--- | :--- | :--- |
| **Pricing & Activation** | **$0 / ¥0 Free Forever** + built-in 1-click **14-day Team free trial** · 100% offline | **Global $19/mo or $180/yr**<br />**CN ¥49/mo or ¥499/yr**<br />Offline key or opt-in subscription (binds up to **2 personal machines**) | **Global $79/mo or $790/yr** (Add-on: `+$39/mo` per `+1 node & +10 devices`)<br />**CN ¥399/mo or ¥3,999/yr** (Add-on: `+¥1,500/yr` per `+1 node & +10 devices`) | **Global $499/mo+ or $4,990/yr+**<br />**CN ¥29,800/yr+** (5 nodes / 50 devices standard; ¥68,000–¥150,000+/yr flagship HA; ¥98,000–¥280,000 OEM appliance fixed-asset delivery) · 100% air-gapped offline delivery |
| **Access & Device Quota** | Localhost (`127.0.0.1`) · **1 node** · up to **5** local USB devices | Localhost · **1 node** · up to **10** devices · subscription binds up to **2** personal machines | LAN `0.0.0.0` collaboration · **unlimited team member accounts (Unlimited Seats)** (instant session revocation on disable & `aerotest auth reset-password`) · **2 nodes / 15 online devices** base (expandable via add-on packs) | Unlimited distributed `aerotest-agent` cluster · **PostgreSQL + Redis HA** · **Kubernetes Helm** |
| **AI, CLI & MCP** | Full AI Workbench (free fallback + BYOK) · local CLI / MCP | AI test-run analysis & self-healing Diff · 1-click AI bug forensics & triage bundle · natural-language API Mock generation | Shared team models & Skill library · LAN remote CLI / MCP | Private LLM gateway · **external MCP/CLI governance master switch & role ceilings** |
| **Test Engineering & Automation** | **Full free access preserved**: recording, page & multi-modal element library, single/multi-device concurrent playback & test suites | Personal scheduled patrols (up to **5 Cron jobs**) · personal alert channels (up to **2**) · **CSV/JSON data-driven parameterization**, **offline 3-in-1 HTML triage reports**, **AI visual semantic assertions (`assertAI`)** & 1-click self-heal write-back | Unlimited scheduled patrols & alert channels · strict 3-state release gates · media & report sharing links | Multi-workspace isolation · cross-host matrix sharding · pure-Go **W3C WebDriver `/wd/hub`** gateway |
| **Diagnostics, Embed & Governance** | Manual diagnostics, capture, mock, perf oscilloscope & manual exports · protected-screen overlay · 100% offline, zero outbound calls | Everything in `Personal` diagnostics + AI bug forensics & natural-language Mock | Intranet dual-mode iframe embed · battery over-temperature auto-pause | **5-tier RBAC / OIDC & LDAP SSO / borrow approvals / dynamic blind watermark / immutable audit logs** · white-label frameless embed (`hideBranding`) · **smart PDU physical power cutoff guard** |

> Read the full breakdown of dual-mode licensing (`offline` zero-egress vs. opt-in `subscription` 35-day offline leases), instance fingerprints (`fp_...`), Kubernetes HA architecture, and AGPL-3.0 commercial exception licensing for the open-source engines in **[Editions & Enterprise HA](https://yingshuaichen.github.io/aerotest/guide/enterprise-ha)**.

### Desktop App Installers (`v1.5.14`)

| Platform | Primary Installer | Portable / Linux Package | Checksum |
| :--- | :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [AeroTest-Desktop-1.5.14-mac-arm64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-mac-arm64.dmg) | [AeroTest-Desktop-1.5.14-mac-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-mac-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **macOS Intel (`x64`)** | [AeroTest-Desktop-1.5.14-mac-x64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-mac-x64.dmg) | [AeroTest-Desktop-1.5.14-mac-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-mac-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Windows (`x64`)** | [AeroTest-Desktop-1.5.14-win-x64.exe](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-win-x64.exe) | [AeroTest-Desktop-1.5.14-win-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-win-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Linux (`x86_64` / `amd64`)** | [AeroTest-Desktop-1.5.14-linux-x86_64.AppImage](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-linux-x86_64.AppImage) | [AeroTest-Desktop-1.5.14-linux-amd64.deb](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/AeroTest-Desktop-1.5.14-linux-amd64.deb) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |

> Note: `.zip` is a portable archive (unzip and run, no installer required); `AppImage` is a universal single-file Linux format (mark executable and double-click to run); `.deb` is the standard Debian/Ubuntu system package.

### 6-Platform Single-File Binaries (`v1.5.14`)

| Platform | Binary Archive | Checksum |
| :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [aerotest-v1.5.14-darwin-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-darwin-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **macOS Intel (`amd64`)** | [aerotest-v1.5.14-darwin-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-darwin-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Linux (`amd64`)** | [aerotest-v1.5.14-linux-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-linux-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Linux (`arm64`)** | [aerotest-v1.5.14-linux-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-linux-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Windows x64 (`amd64`)** | [aerotest-v1.5.14-windows-amd64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-windows-amd64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |
| **Windows ARM64 (`arm64`)** | [aerotest-v1.5.14-windows-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/aerotest-v1.5.14-windows-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.14/SHA256SUMS.txt) |

### Docker Container (`linux/amd64` & `linux/arm64`)

```bash
docker run -d --name aerotest -p 8080:8080 -v aerotest-data:/data ghcr.io/yingshuaichen/aerotest:v1.5.14
```

---

## Open Ecosystem

### Standalone Open-Source Pure-Go Mobile Control Engines (AGPLv3 Dual-Licensed)

In addition to the MIT plugin, Skill, and quirk packs in this repository, AeroTest open-sources its three single-binary zero-CGO platform engines (each shipping CLI, multi-tab Web Remote pool, Go SDK, and built-in MCP Server) — see **[Open-Source Mobile Control Engines](https://yingshuaichen.github.io/aerotest/guide/open-source-engines)**:

| Open Engine | Target OS | Highlights |
| :--- | :--- | :--- |
| **[`aero-android`](https://github.com/yingshuaichen/aero-android)** | **Android 5–16+** | Pure-Go ADB Smart Socket + 60fps Scrcpy + zero-install `aero-u2.dex` (14 KB) + embedded CJK IME + WebView CDP + 24-tool MCP |
| **[`aero-harmony`](https://github.com/yingshuaichen/aero-harmony)** | **HarmonyOS NEXT (API 12+)** | Pure-Go `hdc` + `uitest` daemon RPC + streaming capture + ArkWeb CDP + foldable adaptation + `.hap/.app` install + 23-tool MCP |
| **[`aero-ios`](https://github.com/yingshuaichen/aero-ios)** | **iOS 15–27+ & Simulators** | Pure-Go `usbmuxd` + CoreMediaIO 60fps H.264/48kHz audio pool + RSD/DTX + WDA + WebKit + ESP32-S3 HID + 24-tool MCP |

### Plugins, Device Drivers, Dual-Habitat Skills & Quirk Packs

This public repository (`yingshuaichen/aerotest`) hosts the MIT-licensed open ecosystem around AeroTest, indexed in root **[`registry.json`](./registry.json)** (**21 official open-source entries**: 3 `device-driver` + 8 `rom-quirks` + 10 `studio-panel`) across **5 marketplace categories** (`device-driver`, `rom-quirks`, `studio-panel`, `automation-step`, `integration`) and a **3-tier security trust chain** (`declarative`, `sandbox`, `native-process`), alongside **12 official Dual-Habitat `SKILL.md` workflows** and **Go / Python / TypeScript driver SDKs**:

> **Want to build your own studio panel, ROM rule pack, or `ATDP v1` device driver?** Read the step-by-step **[Plugin & Driver Authoring Guide](https://yingshuaichen.github.io/aerotest/guide/plugin-authoring)** (or copy the AI plugin-authoring prompt directly from any in-app Diagnostic Error Card when no off-the-shelf plugin matches).

- **`ATDP v1` Open Device Driver Marketplace & 3-Language SDK** ([`drivers/`](./drivers/) · [`ATDP-v1-SPEC.md`](./drivers/ATDP-v1-SPEC.md)) — Dual-channel architecture (Stdio NDJSON JSON-RPC 2.0 control plane + local loopback TCP 12-byte big-endian binary media frames), per-capability takeover (`discover`, `stream`, `control`, `install`, `ui-tree`, `logs`), zero-dependency **Python / TypeScript / Go SDKs** ([`drivers/sdk/`](./drivers/sdk/)), and proactive diagnostic installation guidance on `BLACK_SCREEN` or `EMPTY_UI_TREE`:

| Driver | Capabilities | Primary Problem Solved |
| :--- | :--- | :--- |
| **[`driver-android-mjpeg-fallback`](./drivers/driver-android-mjpeg-fallback/)** | `["stream"]` | Rescues legacy or restricted Android ROMs with blocked H.264 encoders or black screens via `adb screencap` streaming |
| **[`driver-python-starter`](./drivers/driver-python-starter/)** | `["discover", "stream", "control", "ui-tree"]` | Clean ~130-line zero-dependency Python reference template to onboard automotive, POS, IoT, or virtual devices in 30 minutes |
| **[`driver-unity-poco`](./drivers/driver-unity-poco/)** | `["ui-tree"]` | Connects to Unity / game-engine TCP UI inspection ports (default `5001`) to emit standard AeroTest `#E1..#En` hierarchies |

- **UI Extension Panel SDK** ([`sdk/`](./sdk/) & [`plugins/`](./plugins/)) — Lightweight zero-dependency TypeScript Plugin SDK (`plugin-runtime.d.ts` & `plugin-client.ts`) to build and hot-reload custom 3rd-pane sandbox panels (Tier B `sandbox`) in 10 minutes.
- **10 Official Open-Source Compatibility & Quality Panels ([`plugins/`](./plugins/) · `studio-panel`)**:

| Category | Plugin | Core Capability & Typical Use Case |
| :--- | :--- | :--- |
| **Compatibility Repair & Audit (6)** | **`rom-compat-doctor`** | Matches Xiaomi HyperOS/MIUI, Huawei EMUI, Honor MagicOS, OPPO ColorOS, vivo OriginOS, HarmonyOS NEXT & iOS 17–26 profiles to scan and dismiss blocking dialogs |
| | **`popup-guard`** | Detects and dismisses splash ads, privacy agreements, install confirmations, and OS permission popups while exporting rule JSON drafts |
| | **`foldable-dpi-guard`** | Audits foldable/cutout screen overflow clipping, notch/Dynamic Island intrusion, bottom nav overlap, and large-font text squeezing |
| | **`ios-harmony-bridge-helper`** | Audits cross-platform interactive locator stability and provides 1-click iOS 17–26 & HarmonyOS `hdc` troubleshooting commands |
| | **`deeplink-scheme-runner`** | Persists team DeepLink / Universal Link lists, launches routes across all 3 platforms, compares before/after snapshots, and exports reports |
| | **`perf-thermal-guard`** | Displays live device health with thermal, wake-lock, DPI, and secure-keyboard soak/concurrency checklists |
| **Quality & Network Diagnostics (3)** | **`i18n-inspector`** | Audits live UI trees for untranslated raw keys, multi-language expansion overflow, and narrow-box truncation with 1-click report copy |
| | **`a11y-touch-auditor`** | Flags undersized touch targets (`< 44px` logical), missing accessibility labels, overlapping hitboxes, and deep view hierarchies |
| | **`api-error-radar`** | Highlights `4xx/5xx` failures and slow requests from live traffic capture with 1-click cURL or Markdown bug summary copy |
| **Ecosystem & Rules (1)** | **`device-quirk-collector`** | Captures redacted device/ROM signatures and dialog traits to generate PR-ready `device-quirks` JSON templates |

- **12 Official Dual-Habitat `SKILL.md` Workflows ([`skills/`](./skills/))** — One `SKILL.md` format to standardize internal QA & compatibility checklists while empowering external AI coding agents (Cursor, Claude Code, Codex, Trae, Antigravity) to verify code directly on physical phones:
  - **External Master Skill (1)**: `aerotest-cli-mcp`
  - **Real-Device Compatibility & OS Adaptation (5)**: `rom-install-permission-compat`, `harmonyos-next-compat-audit`, `ios-17-26-compat-checklist`, `foldable-and-font-scale-compat`, `secure-screen-payment-fallback`
  - **Release Patrol, Fault Tolerance & Flows (4)**: `pre-release-multi-persona-patrol`, `first-screen-popup-cleaner`, `weak-net-502-fault-walkthrough`, `universal-login-env-switch`
  - **Crash Forensics & 1-to-N Regression Triage (2)**: `crash-network-root-cause-triage`, `ci-smoke-regression-triage`
- **8 Open Device Compatibility Rule Packs ([`device-quirks/`](./device-quirks/))** — Declarative compatibility packs covering Xiaomi HyperOS/MIUI, Huawei EMUI/Honor MagicOS, OPPO ColorOS/vivo OriginOS, Samsung One UI, Google Pixel/Stock AOSP & Emulators, Transsion HiOS/XOS, HarmonyOS NEXT, and iOS 17–26. Supports **local hot-reload from `<dataDir>/quirks/` (default `~/.aerotest/data/quirks/`)** with zero rebuild or restart, automatic playback popup dismissal retries, install-time popup guards, and community PR contributions.
- **CI & Embed Examples** ([`examples/`](./examples/)) — GitHub Actions CI gates, full-site & chromeless embed demo page, and declarative YAML test cases.
- **Reproducible Benchmarks & Architecture Evaluation** ([`benchmarks/`](./benchmarks/) · [Official Docs](https://yingshuaichen.github.io/aerotest/guide/benchmarks)) — Zero-dependency `#E1` vs. Raw XML vs. Pure-Vision token efficiency runner, live hardware soak/MTBF harness, and transparent architecture paradigm & TCO evaluation matrix.

---

## Feedback, Contact & Community

- **Official Docs**: [https://yingshuaichen.github.io/aerotest/](https://yingshuaichen.github.io/aerotest/) ([简体中文文档](https://yingshuaichen.github.io/aerotest/zh/))
- **Email**: [yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com)
- **Issues & Device Compatibility**: Click **Copy Diagnostics** on any in-app error card or run `aerotest doctor --json`, then open an issue at [GitHub Issues](https://github.com/yingshuaichen/aerotest/issues).
- **Contributions**: Pull requests for `ATDP v1` device drivers (`drivers/`), studio panels (`plugins/`), `SKILL.md` workflows (`skills/`), device quirks (`device-quirks/`), and CI templates (`examples/`) are always welcome — register new entries in [`registry.json`](./registry.json).

### Community & Direct Contact

Scan either QR code below to join the **Feishu (Lark) Discussion Group** (permanent external QR) or add the author on **WeChat** (note `AeroTest`):

<table>
  <tr>
    <td align="center">
      <img src="https://yingshuaichen.github.io/aerotest/feishu-group-qr.png" alt="AeroTest Feishu Discussion Group QR Code" width="210" /><br />
      <strong>Feishu Discussion Group (Permanent)</strong>
    </td>
    <td align="center">
      <img src="https://yingshuaichen.github.io/aerotest/wechat-contact-qr.jpg" alt="AeroTest Author WeChat QR Code" width="210" /><br />
      <strong>WeChat Contact (Add for Group / Support)</strong>
    </td>
  </tr>
</table>
