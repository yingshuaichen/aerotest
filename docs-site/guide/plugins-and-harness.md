# Plugin Marketplace, ATDP v1 Device Drivers & System Embedding

AeroTest follows a **Core-Closed, Ecosystem-Open** philosophy built around **5 plugin scenario categories**, a **3-tier security & trust chain**, the open **`ATDP v1` Device Driver Protocol**, and **Full/Chromeless system embedding** — so any engineering team can build custom panels, connect non-standard hardware, or embed real phones into internal R&D portals in 10–30 minutes.

::: tip Ready to Author Your Own Plugin, Rule Pack, or `ATDP v1` Driver?
Follow our step-by-step **[Plugin & Driver Authoring Guide](/guide/plugin-authoring)** for complete manifest schemas, 3-language driver SDK tutorials, offline `.atplugin`/`.zip` packaging, and SHA-256 trust workflows.
:::

![Sandboxed 3rd-Pane Plugin Slot](/screenshots/en/05-plugin-sandbox.png)

---

## 1. Extensions Center Architecture, Five Categories & 3-Tier Security Model

In AeroTest Studio, the **Extensions (`⌘6` / `Alt+6`)** main navigation organizes extensibility and workspace administration into two clear groups:

- **Ecosystem Core (3 Pillars)**:
  1. **Plugin Center**: 5 marketplace categories, live open-source marketplace search (100% offline built-in catalog + on-demand refresh), offline `.atplugin` / `.zip` drag-and-drop archive import, and `ATDP v1` external driver SHA-256 trust authorization & per-device bindings;
  2. **Skill Library**: **12** official Dual-Habitat `SKILL.md` workflows with 1-click fork, import/export, and external IDE install;
  3. **MCP Gateway**: Outbound 3-tier Mobile MCP (**35** default `standard` / **14** `readonly` / **37** `full` built-in tools) plus inbound external MCP connectors.
- **Governance Group**: **Alert Channels** (Feishu / DingTalk / WeCom / Slack / Webhook), **Team Members** (unlimited `admin` / `member` accounts with instant session revocation on disable & `aerotest auth reset-password` emergency reset), and **Enterprise Governance** (5-tier RBAC, SSO, watermarks, audit logs & license).

In the open ecosystem index [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json), every extension maps cleanly to one of **5 user-facing categories** (`category`) and **3 isolation tiers** (`trustTier`):

| Category (`category`) | Mechanism (`kind`) | Trust Tier (`trustTier`) | Primary Use Case |
| :--- | :--- | :--- | :--- |
| **`device-driver`** | `device-driver` | Tier C · `native-process` | External `ATDP v1` child-process drivers taking over one or all capabilities (`discover`, `stream`, `control`, `install`, `ui-tree`, `logs`) for legacy ROMs, Unity/game engines, automotive head-units, or POS terminals |
| **`rom-quirks`** | `rom-quirks` | Tier A · `declarative` | Pure declarative JSON rules hot-reloaded with zero code execution to dismiss OEM install/permission dialogs and apply recommended stream settings |
| **`studio-panel`** | `ui-panel` | Tier B · `sandbox` | Zero-build HTML/TS companion panels mounted in the restricted 3rd-pane `iframe` slot for i18n, popup cleanup, foldable layout audits, and API monitoring |
| **`automation-step`** | `preset-skill` / `automation-step` | Tier A · `declarative` | Reusable composite workflow steps and AI Workbench presets, optionally exposed to MCP |
| **`integration`** | `webhook-tool` | Tier B · `sandbox` | Outbound test-data seeders, issue-tracker hooks, and CI notification webhooks guarded by SSRF and permission controls |

### Three-Tier Trust Chain & 100% Offline-First Marketplace

1. **Tier A (`declarative`)**: Pure JSON/YAML data with zero code execution — drop into `<dataDir>/quirks/` or `<dataDir>/plugins/` (default `<dataDir>` = `~/.aerotest/data`) to hot-reload immediately.
2. **Tier B (`sandbox`)**: Companion UI panels run inside a restricted `iframe` (`sandbox="allow-scripts"`) and may only invoke RPC capabilities explicitly declared in `plugin.json` (`device:read`, `ui-tree:read`, `device:act`, etc.).
3. **Tier C (`native-process`)**: External `ATDP v1` device drivers installed under `<dataDir>/drivers/` execute as isolated child processes communicating strictly over `stdin/stdout` and loopback `127.0.0.1` TCP under a **4-state integrity check**:
   - `official_verified` (Ed25519 signature + SHA-256 verified)
   - `user_authorized` (operator reviewed the SHA-256 checksum and recorded explicit approval in `<dataDir>/trusted-drivers.json`)
   - `untrusted` (discovered on disk but blocked from running until explicitly authorized)
   - `hash_mismatch` (entrypoint checksum drifted on disk — immediately blocked)
4. **100% Offline Built-In Catalog + On-Demand Refresh + Offline Archive Import**: AeroTest ships an embedded offline marketplace catalog with zero automatic outbound requests; remote [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) is fetched only when explicitly refreshed, and air-gapped teams can drag-and-drop `.atplugin` / `.zip` archives directly into **Extensions → Plugin Center** (`POST /api/v1/plugins/import-archive` automatically routes `device-driver` archives to `<dataDir>/drivers/<id>/` and all other categories to `<dataDir>/plugins/<id>/`).

---

## 2. `ATDP v1` Open Device Driver Marketplace & 3-Language SDK

The public [`drivers/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers) directory publishes the **AeroTest Device Driver Protocol v1 (`ATDP v1`)** specification, **3 working MIT reference drivers**, and **zero-dependency SDKs in Python, TypeScript, and Go**:

- **Full Protocol Specification**: [`drivers/ATDP-v1-SPEC.md`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/ATDP-v1-SPEC.md)
  - **Channel A (Control Plane)**: Line-delimited JSON-RPC 2.0 over `stdin`/`stdout` with 10 standard methods (`handshake`, `discover`, `session.start`, `session.stop`, `session.quality`, `session.keyframe`, `control`, `install_app`, `dump_ui`, `health`); logs go strictly to `stderr`.
  - **Channel B (Media Data Plane)**: Dedicated local loopback TCP socket (`127.0.0.1:<port>`) carrying `4-byte big-endian FrameLength + exact 12-byte big-endian AeroTest binary frame header (Version=0x01 / FrameType / Flags / TimestampUs) + raw payload` — zero Base64, zero transcoding.
  - **Per-Capability Takeover**: Drivers can override a single capability (such as `["stream"]` or `["ui-tree"]`) while AeroTest keeps using its built-in engines for everything else, with automatic watchdog recovery and circuit-breaker fallback.

### First 3 Official Open-Source Reference Drivers (MIT)

| Driver ID | Capabilities | Core Use Case | Diagnostic Triggers (`diagnosticTriggers`) |
| :--- | :--- | :--- | :--- |
| **[`driver-android-mjpeg-fallback`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-android-mjpeg-fallback)** | `["stream"]` | Rescues legacy or heavily customized Android ROMs where hardware H.264 encoding is blocked or outputs black screens by streaming `adb exec-out screencap -p` frames over ATDP v1 while keeping native control & diagnostics intact | `H264_ENCODER_FAILED`, `BLACK_SCREEN`, `H264_DECODE_ERROR`, `FLAG_SECURE`, `STREAM_DISCONNECTED` |
| **[`driver-python-starter`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-python-starter)** | `["discover", "stream", "control", "ui-tree"]` | Clean ~130-line zero-dependency Python reference driver implementing all major ATDP v1 capabilities so automotive OEMs, POS vendors, and community contributors can integrate custom hardware in 30 minutes | `DRIVER_NOT_FOUND`, `UNSUPPORTED_DEVICE`, `CUSTOM_PROTOCOL` |
| **[`driver-unity-poco`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/driver-unity-poco)** | `["ui-tree"]` | Solves empty `SurfaceView` UI dumps in Unity and game-engine apps by querying the device's TCP JSON-RPC UI inspection port (default `5001`) and mapping nodes into AeroTest `UIHierarchyResult` (`#E1..#En` + `snapshotId`) | `EMPTY_UI_TREE`, `UI_TREE_EMPTY`, `GAME_CANVAS_ONLY`, `SURFACEVIEW_NO_NODES`, `UNITY_POCO` |

### Zero-Dependency Driver SDKs ([`drivers/sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/sdk))

- **Python (stdlib only)**: [`drivers/sdk/atdp_sdk.py`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.py)
- **TypeScript / Node.js (zero dependencies)**: [`drivers/sdk/atdp_sdk.ts`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.ts)
- **Go (stdlib single-file reference)**: [`drivers/sdk/atdp_sdk.go`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/sdk/atdp_sdk.go)

### Proactive Diagnostic & AI Joint Plugin-Lookup Closed Loop

Whenever a device hits a known hardware, ROM, or engine anomaly, AeroTest connects the 3-Tier Diagnostic Error Card directly to the marketplace and AI diagnosis (`GET /api/v1/plugins/recommend` & `POST /api/v1/ai/diagnose-error`):

1. **Android black screen / H.264 encoder failure** (`BLACK_SCREEN` / `H264_ENCODER_FAILED`) -> recommends **`driver-android-mjpeg-fallback`** for the `stream` slot;
2. **Empty UI tree in Unity / game-engine apps** (`EMPTY_UI_TREE` / `SURFACEVIEW_NO_NODES`) -> recommends **`driver-unity-poco`** for the `ui-tree` slot;
3. **OEM ROM install or permission dialog blocks** (`INSTALL_CONFIRM_POPUP` / `TOUCH_INJECT_DENIED`) -> recommends the matching **`quirks-*`** rule pack or **`rom-compat-doctor`**;
4. **iOS 17–26 WDA/tunnel or HarmonyOS `hdc` issues** (`WDA_LAUNCH_FAILED` / `HDC_CONNECT_FAILED`) -> recommends **`ios-harmony-bridge-helper`** with copy-ready commands;
5. **No existing plugin matches yet**: Both the diagnostic card and AI Auto-Diagnosis return a tailored **`pluginCreationGuide`** — letting you **copy an AI plugin-authoring prompt in 1 click** or jump straight into **Extensions → Plugin Center** with a **prefilled plugin draft** to build your own solution alongside the [Plugin & Driver Authoring Guide](/guide/plugin-authoring).

---

## 3. TypeScript Panel SDK & 21-Item Open Marketplace Index

The root [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) indexes all **21 official MIT-open projects** (**3 `device-driver`** + **8 `rom-quirks`** + **10 `studio-panel`**) with verified SHA-256 digests and diagnostic metadata.

### TypeScript Panel Plugin SDK (`plugin-runtime.d.ts` & `plugin-client.ts`)

Build a sandboxed 3rd-pane `iframe` companion panel in 10 minutes with zero runtime dependencies using the MIT-licensed SDK in [`sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/sdk):

- [`sdk/plugin-runtime.d.ts`](https://github.com/yingshuaichen/aerotest/blob/main/sdk/plugin-runtime.d.ts) — Complete TypeScript type definitions for the `aerotest-plugin-v1` host-to-plugin protocol, live UI snapshots (button numbers & screen state), device context, and RPC calls.
- [`sdk/plugin-client.ts`](https://github.com/yingshuaichen/aerotest/blob/main/sdk/plugin-client.ts) — Zero-dependency `createAeroTestPluginClient(pluginId, options)` wrapper over `window.parent.postMessage`.

```ts
import { createAeroTestPluginClient } from "./sdk/plugin-client";
import type { AeroTestUINode } from "./sdk/plugin-runtime";

const client = createAeroTestPluginClient("i18n-inspector");

// 1. Handshake with the AeroTest Studio host
const init = await client.ready();
console.log("Connected device:", init.activeDevice?.serial, "theme:", init.theme);

// 2. React to live UI node selection or device switches
client.onDeviceChanged((device) => {
  console.log("Active device changed:", device?.serial);
});

client.onNodeSelected(({ snapshotId, node }) => {
  if (node) {
    console.log("Inspecting node:", node.refId, node.text, "snap:", snapshotId);
  }
});

// 3. Query the live UI snapshot and traverse the node tree
const countNodes = (node: AeroTestUINode): number =>
  1 + (node.children?.reduce((sum, child) => sum + countNodes(child), 0) ?? 0);

const snapshot = await client.captureUITree();
console.log("Captured nodes:", countNodes(snapshot.root));
```

### Official Open-Source Studio Panels (10 `studio-panel` · Tier B `sandbox` · MIT)

The public [`plugins/`](https://github.com/yingshuaichen/aerotest/tree/main/plugins) catalog ships **10** zero-build, dual-theme MIT open-source compatibility and quality panels (all tagged `category: "studio-panel"`, `trustTier: "sandbox"` while preserving `kind: "ui-panel"` for 100% compatibility):

#### Compatibility Repair & Audit (6 Panels)

| Plugin | Name | Core Capability & Best For |
| :--- | :--- | :--- |
| **[`rom-compat-doctor`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/rom-compat-doctor)** | OEM ROM Compatibility Doctor | Automatically matches Xiaomi HyperOS/MIUI, Huawei EMUI, Honor MagicOS, OPPO ColorOS, vivo OriginOS, HarmonyOS NEXT, and iOS 17–26 profiles to scan and dismiss blocking dialogs |
| **[`popup-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/popup-guard)** | First-Screen & OS Popup Guard | Scans the live UI tree to identify and dismiss OS permission, app install, privacy agreement, and splash-ad dialogs while copying JSON rule drafts |
| **[`foldable-dpi-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/foldable-dpi-guard)** | Foldable / Cutout / Large-Font Layout Guard | Detects off-screen clipping, notch/Dynamic Island safe-area intrusion, bottom gesture-bar overlap, and large-font/narrow-container text squeezing with canvas highlights and 1-click Markdown export |
| **[`ios-harmony-bridge-helper`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/ios-harmony-bridge-helper)** | iOS / HarmonyOS Cross-Platform Bridge Helper | Detects Android / iOS / HarmonyOS NEXT automatically, audits interactive locator stability (favoring `accessibilityId`/`resourceId` over brittle XPath), and provides 1-click iOS 17–26 & HarmonyOS `hdc` troubleshooting commands |
| **[`deeplink-scheme-runner`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/deeplink-scheme-runner)** | Cross-Platform DeepLink & Route Runner | Persists team DeepLink / Universal Link lists via `storage:plugin`, generates standard launch commands across all 3 platforms, compares before/after foreground packages & snapshots, and exports verification tables |
| **[`perf-thermal-guard`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/perf-thermal-guard)** | Device Health & Soak Compatibility Guard | Displays device platform, OS version, resolution form factor, and health status alongside thermal, wake-lock, DPI, and secure-keyboard soak/concurrency checklists with 1-click baseline Markdown export |

#### Quality & Network Diagnostics (3 Panels)

| Plugin | Name | Core Capability & Best For |
| :--- | :--- | :--- |
| **[`i18n-inspector`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/i18n-inspector)** | Multi-Language Copy & Truncation Inspector | Audits live UI-tree text nodes for untranslated raw keys, multi-language expansion overflow, and narrow-box truncation with 1-click report copy |
| **[`a11y-touch-auditor`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/a11y-touch-auditor)** | Accessibility & Touch-Target Auditor | Flags undersized clickable targets (`< 44px` logical), missing accessibility labels, overlapping hitboxes, and deep view hierarchies with severity filters and Markdown/JSON export |
| **[`api-error-radar`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/api-error-radar)** | API Error & Slow Request Radar | Reads live device traffic capture to highlight `4xx/5xx` failures and slow requests (configurable `1500ms` threshold) with 1-click cURL or Markdown bug summary export |

#### Ecosystem & Rule Contribution (1 Panel)

| Plugin | Name | Core Capability & Best For |
| :--- | :--- | :--- |
| **[`device-quirk-collector`](https://github.com/yingshuaichen/aerotest/tree/main/plugins/device-quirk-collector)** | Device Quirk & Rule Draft Collector | Captures device `platform`/`brand`/`model`/`osVersion`/resolution, foreground package, and selected widget signatures into a PR-ready `device-quirks` JSON template |

- **Common Team Plugins**: 1-click test-data generators, staging/canary environment switchers, real-time analytics/tracking validators, and internal bug-filing drawers.
- **Zero-Compile Hot-Loading & MCP Exposure**: Plain JSON/YAML plugin manifests can also add AI Workbench presets and internal HTTP tools, and expose them to external AI IDEs under `plugin_<pluginId>__<toolName>` by setting `"exposeToMcp": true`.

---

## 4. 12 Official Dual-Habitat `SKILL.md` Workflows & 8 `rom-quirks` Rule Packs

### 12 Official Dual-Habitat `SKILL.md` Workflows ([`skills/`](https://github.com/yingshuaichen/aerotest/tree/main/skills))

The public [`skills/`](https://github.com/yingshuaichen/aerotest/tree/main/skills) catalog ships **12** production-ready Dual-Habitat `SKILL.md` workflows — installable into Cursor, Claude Code, Codex, Trae, and Antigravity via `aerotest skill install <slug>`, and forkable/importable directly inside AeroTest Studio:

| Category | Skills (Slugs) | Key Scenarios Covered |
| :--- | :--- | :--- |
| **External Master Skill (1)** | `aerotest-cli-mcp` | Guides external AI coding agents to drive Android, iOS & HarmonyOS NEXT devices safely using `#E1/@e1` + `snapshotId` guards, CLI/MCP tools, and 3-state release gates |
| **Real-Device Compatibility & OS Adaptation (5)** | `rom-install-permission-compat`, `harmonyos-next-compat-audit`, `ios-17-26-compat-checklist`, `foldable-and-font-scale-compat`, `secure-screen-payment-fallback` | Covers OEM ROM install confirmations & multi-layer permission dialogs, HarmonyOS NEXT end-to-end migration audits, iOS 17–26 safe-area/permission/keyboard checklists, foldable & large-font scaling patrols, and `FLAG_SECURE` black-screen payment UI-tree verification |
| **Release Patrol, Fault Tolerance & Flows (4)** | `pre-release-multi-persona-patrol`, `first-screen-popup-cleaner`, `weak-net-502-fault-walkthrough`, `universal-login-env-switch` | Covers multi-device multi-persona pre-release patrols, first-screen ad & permission popup cleanup, weak-network & 502/timeout fault walkthroughs, and parameterized env-switching & `secret: true` redacted login templates |
| **Crash Forensics & 1-to-N Regression Triage (2)** | `crash-network-root-cause-triage`, `ci-smoke-regression-triage` | Covers millisecond-aligned crash stack & failed API root-cause attribution, and 3-in-1 automated triage for 1-to-N CI regression failures (separating App bugs, backend failures, and ROM quirks) |

### 8 Open Device Compatibility Rule Packs ([`device-quirks/`](https://github.com/yingshuaichen/aerotest/tree/main/device-quirks) · Tier A `declarative`)

Mobile hardware fragmentation is driven by OEM ROM customizations — permission prompts, install confirmation dialogs, display cutouts, and OS quirks. The MIT-open [`device-quirks/`](https://github.com/yingshuaichen/aerotest/tree/main/device-quirks) repository ships **8** declarative compatibility rule packs (indexed in `registry.json` as `quirks-xiaomi-hyperos`, `quirks-huawei-honor`, `quirks-oppo-vivo`, `quirks-samsung-oneui`, `quirks-google-pixel-aosp`, `quirks-transsion-hios`, `quirks-harmonyos-next`, and `quirks-ios-17-26`):

- **Local Hot-Reload (`<dataDir>/quirks/`)**: Drop custom or updated quirk rules into `<dataDir>/quirks/` (default `~/.aerotest/data/quirks/`) on your machine and AeroTest hot-reloads them immediately — no binary rebuild or release cycle required, immediately powering automated playback popup auto-dismissal retries and the install-time popup guard.
- **Collect → Verify → PR Community Loop**: When encountering a new handset or OEM dialog, open **`device-quirk-collector`** in the 3rd pane to generate a redacted rule draft, verify it locally via `POST /api/v1/quirks/reload`, and submit a Pull Request to `yingshuaichen/aerotest` so the entire community benefits. See the [Plugin & Driver Authoring Guide](/guide/plugin-authoring) for full authoring instructions.

---

## 5. Seamless System Embedding (Full & Chromeless)

Embed AeroTest cleanly into your internal R&D portal, CI dashboard, or Jira/Feishu ticket viewer in either Full Portal mode or distraction-free Chromeless mode. A working interactive showcase is provided in [`examples/iframe-dual-mode-embed.html`](https://github.com/yingshuaichen/aerotest/blob/main/examples/iframe-dual-mode-embed.html).

### Two Layout Modes

| Mode | Layout Option | Best For |
| :--- | :--- | :--- |
| **Full Portal Mode** | `layout=full` | Embedding the complete AeroTest Studio (**Devices / AI / Remote / Engineering / Diagnostics / Extensions**) inside a company R&D portal tab. |
| **Chromeless Mode** | `layout=chromeless` | Embedding a distraction-free single real-device screen (`scope=device`) or a single test execution report (`scope=run`) inside a bug ticket or CI detail drawer. |

### Complete Query Parameters & Security Controls

| Parameter | Values | Description |
| :--- | :--- | :--- |
| **`embed`** | `1` | Activates iframe embed mode and applies scoped embed policies. |
| **`layout`** | `full` \| `chromeless` | Chooses full studio navigation vs. chromeless single-view embedding. |
| **`scope`** | `workspace` \| `device` \| `run` | Restricts the embedded view to a workspace, a single device serial, or a single report run. |
| **`targetId`** | `<serial>` \| `<runId>` | Required when `scope=device` or `scope=run` to lock the iframe to that specific target. |
| **`readonly`** | `1` \| `0` | `1` enforces view-only observation (blocks touch/control); `0` permits interactive control if authorized by the token. |
| **`embedToken`** | `at_emb_...` | Short-lived, scope-bound embed token issued by AeroTest API — never expose admin cookies or master API keys in iframe URLs. |
| **`hideBranding`** | `1` *(Enterprise)* | Removes AeroTest branding badges for white-label OEM / enterprise portal integration. |

```html
<!-- Example: Chromeless read-only live device view locked to one serial -->
<iframe
  src="https://aerotest.internal/?embed=1&layout=chromeless&scope=device&targetId=R5CT123456&readonly=1&embedToken=at_emb_xxx"
  title="AeroTest Live Device"
  allow="clipboard-write"
  referrerpolicy="no-referrer"
  loading="lazy"
  style="width: 100%; height: 680px; border: 0;"
></iframe>
```

### Edition Availability & Security Hardening

- **`Personal`**: Localhost (`127.0.0.1`) solo use; LAN team access & intranet embedding require `Team` or higher (available via the built-in 1-click 14-day Team free trial).
- **`Team`**: Single-host LAN deployment with unlimited team member accounts via browser, intranet `full` & `chromeless` dual-mode embedding with scoped `at_emb_...` tokens, and configurable `Content-Security-Policy: frame-ancestors` origin allowlists.
- **`Enterprise`**: White-label seamless embedding (`hideBranding=1`), SSO session bridging, blind watermarks, and 5-tier RBAC audit trails.
