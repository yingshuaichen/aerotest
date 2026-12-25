# Plugin Authoring Guide

This manual is the authoritative engineering reference for building, securing, testing, and publishing extensions in the AeroTest open plugin ecosystem. Whether you are a QA engineer, mobile infrastructure developer, game studio, or hardware/automotive OEM, you can determine the right extension type and ship a hot-reloadable plugin in **5–30 minutes**.

> For an overview of the 18 official open-source extensions, the `ATDP v1` protocol, and portal embedding, see [Plugins SDK & Seamless System Embedding](/guide/plugins-and-harness) and [CLI, MCP & Dual-Habitat Skills](/guide/mcp-server).

---

## 1. Should You Build a Plugin? 4-Step Decision Model

Before writing code, walk through this **4-step decision model**. Most real-device compatibility and workflow needs can be solved faster with declarative JSON rules or a Dual-Habitat `SKILL.md`—no heavy scaffolding or core binary upgrades required:

1. **Step 1 (Check the Marketplace + Pure ROM / Popup Rules?)**: First search **Extensions -> Marketplace** in AeroTest Studio. If you only need to dismiss OEM install confirmations, handle runtime permission dialogs, flag secure-keyboard warnings, or tune default stream settings, write a **`rom-quirks` static JSON rule pack** (zero code, instant hot-reload).
2. **Step 2 (AI Multi-Step Reasoning / Reusable SOP?)**: If the task relies on LLM judgment across multi-step UI flows, exploratory patrols, crash-plus-network triage, or should work both inside AeroTest Studio and external coding agents (Cursor, Claude Code, Codex, Trae, Antigravity), write a **Dual-Habitat `SKILL.md`** (Markdown + YAML Frontmatter).
3. **Step 3 (Deterministic Capability Slot Needed?)**: If you need custom hardware/engine drivers, a 3rd-pane visual debugging panel, parameterized composite workflow macros/assertions, or enterprise IM / issue-tracker / CI webhooks, build one of the **5 hot-reloadable plugin categories**.
4. **Step 4 (Core Engine Kernel Change?)**: Only changes to multi-host cluster scheduling, core WebCodecs/WebRTC/usbmuxd media pipelines, or underlying RBAC/tenancy engines require **upgrading the core binary**.

### Decision Flowchart

```mermaid
flowchart TD
    Start["Device compatibility, debugging, or automation need"] --> Q0{"Already solved in Plugin Marketplace?"}
    Q0 -->|Yes| Reuse["Install or offline-import existing plugin"]
    Q0 -->|No| Q1{"Only OEM popups, safety warnings, or recommended stream settings?"}
    Q1 -->|Yes| Quirks["Author a rom-quirks JSON rule pack (Tier A · Zero code · ~/.aerotest/quirks/)"]
    Q1 -->|No| Q2{"AI multi-step reasoning, patrol SOP, or cross-IDE prompt workflow?"}
    Q2 -->|Yes| Skill["Author a Dual-Habitat SKILL.md (aerotest skill install / Studio execution)"]
    Q2 -->|No| Q3{"Fits one of the 5 plugin capability slots? (Driver / Panel / Macro Step / Webhook)"}
    Q3 -->|Yes| Plugin{"Choose plugin category"}
    Plugin -->|Low-level capture / UI tree / control / custom hardware| DevDriver["device-driver (ATDP v1 · Tier C)"]
    Plugin -->|3rd-pane visual audit or debugging UI| Panel["studio-panel (Single HTML Sandbox · Tier B)"]
    Plugin -->|Reusable step macros / custom asserts / presets| AutoStep["automation-step (JSON/YAML · Tier A)"]
    Plugin -->|Data seeding API / ticket & CI lifecycle hooks| Integ["integration (Webhook/Hook · Tier B)"]
    Q3 -->|No| Core["Core scheduler / codec / RBAC kernel · Request or upgrade core binary"]
```

### Extension Strategy Comparison

| Dimension | `rom-quirks` Static JSON Rules | 5-Category Hot-Reloadable Plugins | Dual-Habitat `SKILL.md` | Core Binary Upgrade |
| :--- | :--- | :--- | :--- | :--- |
| **Best For** | OEM install confirmations, permission popups, recommended stream profiles | External device drivers, 3rd-pane companion panels, composite step macros, webhooks/hooks | Exploratory patrols, cross-platform checklists, crash+API root-cause triage, parameterized login flows | Cluster scheduling, native codec/transport pipelines, core storage & RBAC |
| **Authoring Format** | Pure JSON (`device-quirks/schema.json`) | JSON/YAML manifest + single HTML or Python/Go/TS child process | Markdown + YAML Frontmatter | Closed-source Go + React release binary |
| **Trust Tier** | Tier A · `declarative` (zero code) | Tier A / Tier B / Tier C isolation | Declarative prompt & step spec (automatic `secret: true` redaction) | Signed official core release |
| **Activation** | Drop into `~/.aerotest/quirks/` & hot-reload | Drop into `~/.aerotest/plugins/` or `drivers/`, or drag `.atplugin` archive | `aerotest skill install` or Studio import/`fork` | Replace server/agent binary & restart |
| **Typical Turnaround** | 2–5 minutes | 10–30 minutes | 5–15 minutes | Release cycle dependent |
| **Outbound MCP Exposure** | No (applied automatically at runtime) | Yes (`exposeToMcp: true` for `automation-step` & `integration`) | Loaded natively by external AI coding agents | Built-in standard MCP toolset |

---

## 2. Five Plugin Categories & Capability Slots

AeroTest Studio (**Extensions · `Cmd+6` / `Alt+6`**) and the open ecosystem catalog [`registry.json`](https://github.com/yingshuaichen/aerotest/blob/main/registry.json) organize every plugin into **5 categories** with explicit capability slots and security tiers:

| Category (`category`) | Manifest `kind` | Default Trust Tier (`trustTier`) | Capability Slots | Local Install Path |
| :--- | :--- | :--- | :--- | :--- |
| **`device-driver`** | `device-driver` | Tier C · `native-process` | `discover` / `stream` / `control` / `install` / `ui-tree` / `logs` | `~/.aerotest/drivers/<id>/` |
| **`rom-quirks`** | `rom-quirks` | Tier A · `declarative` | `popup-rules` / `stream-profile` / `screen-profile` | `~/.aerotest/quirks/<id>.json` |
| **`studio-panel`** | `ui-panel` / `hybrid` | Tier B · `sandbox` | Right-hand 3rd pane (`ui.position: "third-pane"`) | `~/.aerotest/plugins/<id>/` |
| **`automation-step`** | `preset-skill` / `automation-step` | Tier A · `declarative` | `custom-step` (`compositeSteps`) / `custom-assert` / `presets` | `~/.aerotest/plugins/<id>/` or workspace store |
| **`integration`** | `webhook-tool` | Tier B · `sandbox` | Outbound HTTP `tools[]` + 5 lifecycle `hooks[]` | `~/.aerotest/plugins/<id>/` or workspace store |

### 2.1 `device-driver` (`ATDP v1` External Device Drivers)

Runs as an isolated OS child process implementing **AeroTest Device Driver Protocol v1 (`atdp/1`)** across 6 orthogonal capability slots:

- **`discover`**: Enumerate physical, networked, or virtual devices (RPC: `discover`).
- **`stream`**: Push live H.264 or JPEG/PNG frames over loopback TCP (RPC: `session.start`, `session.stop`, `session.quality`, `session.keyframe`).
- **`control`**: Inject touch, scroll, key events, UTF-8 text, clipboard, and hardware commands (RPC: `control`).
- **`install`**: Install application packages (RPC: `install_app`).
- **`ui-tree`**: Dump structured UI hierarchy trees returning AeroTest `UIHierarchyResult` with `#E1..#En` refs and `snapshotId` (RPC: `dump_ui`).
- **`logs`**: Device or engine log streaming (reserved/extensible slot).

**Whole-Device Takeover vs. Single-Capability Override**:

1. **Single-Capability Override (Recommended)**: Declare only the slot you want to replace—for instance `["stream"]` (`driver-android-mjpeg-fallback` for hardware H.264 black-screen fallback) or `["ui-tree"]` (`driver-unity-poco` for custom-rendered game engines). Built-in high-performance engines continue handling all other capabilities.
2. **Whole-Device Takeover**: Declare `["discover", "stream", "control", "ui-tree"]` (plus `install`/`logs` as needed) to onboard automotive head-units, POS/kiosk terminals, IoT panels, or custom simulators.
3. **3-Level Resolution Precedence (`CapabilityResolver`)**:
   - **Priority 1 (Per-Device Explicit Override)**: Set via Studio or `PUT /api/v1/devices/{serial}/driver` using `capabilityOverrides` (e.g. `{"stream": "driver-android-mjpeg-fallback"}` or wildcard `{"*": "driver-my-pos"}`; set `"builtin"`, `"core"`, or `"default"` to force the built-in driver).
   - **Priority 2 (Automatic `deviceMatcher`)**: Among all enabled, trusted, non-degraded external drivers matching `platforms`, `brands`, `models`, and `osVersionPrefix`, the highest `priority` wins.
   - **Priority 3 (Built-In Core Fallback)**: Falls back safely to AeroTest's built-in engine whenever no external driver applies or a driver enters `degraded` state.

### 2.2 `rom-quirks` (Declarative ROM Compatibility Rule Packs)

Pure zero-code JSON rule packs covering three declarative compatibility slots:

- **`popup-rules` (`popupMatchers`)**: Regex-matched system dialog handling (`titlePattern`, `buttonTexts`, `packageNames`, and `action`: `tap_button` | `dismiss` | `warn_manual`).
- **`stream-profile` (`recommendedStream`)**: Vendor-tuned `maxSize`, `maxFps`, `bitRateKbps`, `codec` (`h264`/`h265`/`mjpeg`), `audio`, and `encoder`.
- **`screen-profile` (`models` / `rules` / `notes`)**: Model-prefix targeting (e.g. `23116*`), fine-grained sub-rules, and operational guidance for foldables, cutouts, and secure keyboards.

Local packs dropped in `~/.aerotest/quirks/*.json` overlay built-in packs on matching `id` and append new packs automatically (`index.json` and `schema.json` are skipped).

### 2.3 `studio-panel` (Zero-Build 3rd-Pane Companion Panels)

- Mounts in the right-hand 3rd pane (`ui.position: "third-pane"`) of Precision Studio using just `plugin.json` and a single self-contained `index.html` (**no bundler required**).
- Runs inside a restricted `iframe` sandbox communicating strictly over `aerotest-plugin-v1`, supporting live UI-tree snapshots, screenshot/network inspection, and canvas bounding-box highlights (`aerotest:plugin:highlight-bounds`).

### 2.4 `automation-step` (Composite Steps, Assertions & Presets)

- **`custom-step` & `custom-assert`**: Define reusable parameterized action or assertion macros under `tools[].compositeSteps` (supporting `${arg}` placeholder interpolation and `durationMs` overrides on `waitMs` steps; requires target `serial` at execution time).
- **`presets[]`**: Register 1-click AI Workbench prompt templates (`id`, `title`, `description`, `prompt`, `suggestedMaxSteps`).
- **Automatic MCP Exposure**: Set `"exposeToMcp": true` to expose plugin tools automatically as `plugin_<pluginSlug>__<toolName>` (`pluginSlug` converts hyphens in `plugin.id` to underscores).

### 2.5 `integration` (Outbound Webhooks & Lifecycle Hooks)

- **Callable Webhook Tools (`tools[]`)**: Configure HTTPS `endpointUrl`, `method` (default `POST`), `headers`, and JSON Schema `inputSchema` for test-data seeders, environment switchers, or bug-tracker submissions (default timeout **`15s`**, response cap **`1 MiB`**).
- **5 Standard Lifecycle Hooks (`hooks[]`)**:

| Hook Event (`hooks[].event`) | Trigger Point | Common Integration Use Case |
| :--- | :--- | :--- |
| **`onTaskStart`** | When an AI patrol or automation run begins | Post run start alerts or reserve test accounts |
| **`onStepError`** | When an individual step or UI action fails | Stream failure context into an incident tracker |
| **`onCrashDetected`** | When an app crash or ANR trace is captured | File a high-priority ticket with device & stack summary |
| **`onThermalAlert`** | When a device exceeds thermal/health thresholds | Alert lab ops or pause heavy concurrency jobs |
| **`afterTaskComplete`** | After a run finishes with its final verdict | Push summary reports to Slack, Feishu, DingTalk, WeCom, or CI |

Hook callbacks enforce a **`10s`** timeout and include `X-AeroTest-Hook-Event: <event>`. When `hooks[].secret` is configured, AeroTest signs the JSON body using HMAC-SHA256 and attaches **`X-AeroTest-Signature: sha256=<hex>`** for receiver verification.

---

## 3. Authoring Standards & 3 Copy-Paste Starter Templates

### 3.1 Template A: `rom-quirks` Declarative JSON Rule Pack

Standards:
- Conform strictly to [`device-quirks/schema.json`](https://github.com/yingshuaichen/aerotest/blob/main/device-quirks/schema.json) (`additionalProperties: false` is enforced);
- Keep `titlePattern` valid Go/RE2 regex without catastrophic backtracking, and list localized `buttonTexts` carefully so destructive buttons ("Cancel", "Deny", "Uninstall") are never clicked;
- Always assign **`"action": "warn_manual"`** as a safety gate for vendor account passwords, security-settings countdowns, payments, or identity prompts that must require human intervention.

Save as `~/.aerotest/quirks/android-acme-os.json`:

```json
{
  "id": "android-acme-os",
  "name": "AcmeOS Custom ROM Compatibility Pack",
  "version": "1.0.0",
  "platform": "android",
  "brands": ["acme", "acme-sub"],
  "models": ["ACM-20*", "ACM-PRO*"],
  "osVersionPrefix": ["13", "14", "15"],
  "popupMatchers": [
    {
      "id": "acme-usb-install-confirm",
      "titlePattern": "(Install via USB|Continue installing|Security check passed)",
      "buttonTexts": ["Continue installing", "Install", "Allow"],
      "action": "tap_button",
      "packageNames": ["com.acme.securitycenter", "com.android.packageinstaller"],
      "notes": "Auto-confirms OEM USB install prompt so package installation does not time out."
    },
    {
      "id": "acme-account-password-gate",
      "titlePattern": "(Enter.*account password|USB debugging \\(Security settings\\)|Security verification)",
      "buttonTexts": ["OK", "Next"],
      "action": "warn_manual",
      "packageNames": ["com.acme.account", "com.android.settings"],
      "notes": "Safety gate: never auto-click password or security countdown dialogs; pause for manual operator confirmation."
    },
    {
      "id": "acme-runtime-permission",
      "titlePattern": "(Allow.*to access|Permission request)",
      "buttonTexts": ["While using the app", "Allow"],
      "action": "tap_button",
      "packageNames": ["com.android.permissioncontroller"]
    }
  ],
  "recommendedStream": {
    "maxSize": 1080,
    "maxFps": 60,
    "bitRateKbps": 6000,
    "codec": "h264",
    "audio": false,
    "notes": "Switch codec to mjpeg or pair with driver-android-mjpeg-fallback if hardware H.264 outputs black frames."
  },
  "notes": [
    "Enable both USB Debugging and Disable Permission Monitoring in Developer Options so touch injection succeeds.",
    "Brief black frames on password or payment screens reflect OS FLAG_SECURE protection."
  ]
}
```

Hot-reload and test locally:

```bash
# 1. Hot-reload local <dataDir>/quirks/ (default ~/.aerotest/data/quirks/) without restarting the server
curl -s -X POST http://127.0.0.1:8080/api/v1/quirks/reload

# 2. Verify rule matching against a target device profile
curl -s "http://127.0.0.1:8080/api/v1/quirks/match?platform=android&brand=acme&model=ACM-2026&os=15"
```

---

### 3.2 Template B: `studio-panel` Zero-Build `plugin.json` + Single-File `index.html`

Standards:
- **Zero build step & zero external CDN**: Keep CSS/JS inline in a single `index.html` so air-gapped labs load instantaneously;
- **Precision Studio visual discipline**: React to `aerotest:plugin:init` and `aerotest:plugin:theme-changed` for Paper Light (`#FAFAFA`/`#FFFFFF`) and Matte Dark (`#0C0C0D`/`#111113`), use monochrome inline SVGs, **never use decorative emojis**, and keep `ui.title` **`<= 14` characters**;
- **`hostOrigin` locking**: Only accept `aerotest-plugin-v1` messages where `event.source === window.parent`; lock the first verified non-`"null"` `event.origin` during `aerotest:plugin:init`, enforce it on subsequent messages, and target `hostOrigin` on outgoing `postMessage` calls;
- **XSS safety**: Always render device UI-tree text via `textContent`, never raw `innerHTML`.

Directory layout:

```text
~/.aerotest/plugins/locator-quick-audit/
├── plugin.json
└── index.html
```

`plugin.json`:

```json
{
  "id": "locator-quick-audit",
  "name": "Locator Stability Quick Auditor",
  "version": "1.0.0",
  "author": "QA Team",
  "kind": "ui-panel",
  "category": "studio-panel",
  "trustTier": "sandbox",
  "description": "Scans the live UI tree to flag clickable elements missing stable resourceId or accessibilityId attributes with canvas highlights.",
  "enabled": true,
  "exposeToMcp": false,
  "permissions": [
    "device:read",
    "ui-tree:read",
    "clipboard:write"
  ],
  "diagnosticTriggers": [
    "ELEMENT_NOT_FOUND",
    "CROSS_PLATFORM_LOCATOR"
  ],
  "ui": {
    "position": "third-pane",
    "title": "Locator Audit",
    "entry": "index.html",
    "defaultFlex": 1
  }
}
```

`index.html` (ready to run in Studio or preview standalone):

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AeroTest Plugin — Locator Stability Quick Auditor</title>
  <style>
    :root {
      --bg-canvas: #FAFAFA; --bg-surface: #FFFFFF; --bg-elevated: #F4F4F5;
      --border-subtle: #E4E4E7; --border-strong: #D4D4D8;
      --text-primary: #18181B; --text-secondary: #52525B; --text-muted: #71717A;
      --action-ink: #18181B; --action-ink-text: #FFFFFF;
      --status-ok: #16A34A; --status-warn: #D97706;
      color-scheme: light;
    }
    html.dark {
      --bg-canvas: #0C0C0D; --bg-surface: #111113; --bg-elevated: #18181B;
      --border-subtle: #222226; --border-strong: #323238;
      --text-primary: #F4F4F5; --text-secondary: #A1A1AA; --text-muted: #8E8E98;
      --action-ink: #F4F4F5; --action-ink-text: #09090B;
      --status-ok: #22C55E; --status-warn: #F59E0B;
      color-scheme: dark;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg-canvas); color: var(--text-primary);
      font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 12px; line-height: 1.5; padding: 12px;
    }
    .mono { font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid var(--border-subtle); }
    .title { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
    .sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
    .actions { display: flex; gap: 6px; }
    button {
      height: 28px; padding: 0 10px; border-radius: 6px; font-size: 11px; font-weight: 500;
      border: 1px solid var(--border-subtle); background: var(--bg-surface); color: var(--text-secondary);
      display: inline-flex; align-items: center; gap: 5px; cursor: pointer;
    }
    button:hover { border-color: var(--border-strong); color: var(--text-primary); }
    button.primary { background: var(--action-ink); color: var(--action-ink-text); border-color: transparent; }
    .list { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
    .card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px 10px; }
    .card:hover { border-color: var(--border-strong); }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--border-subtle); }
    .badge.ok { color: var(--status-ok); }
    .badge.warn { color: var(--status-warn); }
    .meta { margin-top: 4px; font-size: 11px; color: var(--text-muted); word-break: break-all; }
    svg { width: 13px; height: 13px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>Locator Stability Audit</span>
      </div>
      <div id="deviceLabel" class="sub mono">Waiting for host handshake...</div>
    </div>
    <div class="actions">
      <button id="scanBtn" class="primary" type="button">Scan UI Tree</button>
      <button id="copyBtn" type="button">Copy JSON</button>
    </div>
  </div>
  <div id="list" class="list"></div>

  <script>
    (function () {
      const CHANNEL = "aerotest-plugin-v1";
      const PLUGIN_ID = "locator-quick-audit";
      let hostOrigin = null; // Locked on first verified init handshake
      let reqSeq = 0;
      const pending = new Map();
      let items = [
        { refId: "#E1", text: "Pay Now", resourceId: "com.demo:id/btn_pay", accessibilityId: "pay_submit", bounds: { x: 80, y: 1800, width: 920, height: 120 } },
        { refId: "#E4", text: "Promo Details", resourceId: "", accessibilityId: "", bounds: { x: 640, y: 520, width: 280, height: 64 } }
      ];

      function postToHost(payload) {
        if (window.parent === window) return;
        const target = hostOrigin && hostOrigin !== "null" ? hostOrigin : "*";
        window.parent.postMessage(payload, target);
      }

      function callHostRpc(method, params) {
        return new Promise(function (resolve, reject) {
          if (window.parent === window) return reject(new Error("standalone"));
          const requestId = PLUGIN_ID + "_" + (++reqSeq);
          const timer = setTimeout(function () {
            pending.delete(requestId);
            reject(new Error("rpc-timeout"));
          }, 5000);
          pending.set(requestId, { resolve: resolve, reject: reject, timer: timer });
          postToHost({ channel: CHANNEL, type: "aerotest:plugin:rpc-request", requestId: requestId, method: method, params: params || {} });
        });
      }

      function collectClickable(node, acc) {
        if (!node || typeof node !== "object") return acc;
        if (node.clickable) {
          acc.push({
            refId: node.refId || "#E?",
            text: String(node.text || node.contentDesc || node.className || "").trim(),
            resourceId: String(node.resourceId || "").trim(),
            accessibilityId: String(node.accessibilityId || "").trim(),
            bounds: node.bounds || { x: 0, y: 0, width: 0, height: 0 }
          });
        }
        if (Array.isArray(node.children)) node.children.forEach(function (c) { collectClickable(c, acc); });
        return acc;
      }

      function render() {
        const box = document.getElementById("list");
        box.textContent = "";
        items.forEach(function (it) {
          const stable = Boolean(it.resourceId || it.accessibilityId);
          const card = document.createElement("div");
          card.className = "card";
          card.addEventListener("mouseenter", function () {
            postToHost({ channel: CHANNEL, type: "aerotest:plugin:highlight-bounds", payload: { bounds: it.bounds } });
          });
          card.addEventListener("mouseleave", function () {
            postToHost({ channel: CHANNEL, type: "aerotest:plugin:highlight-bounds", payload: { bounds: null } });
          });

          const top = document.createElement("div");
          top.className = "row";
          const title = document.createElement("span");
          title.className = "mono";
          title.textContent = it.refId + " · " + (it.text || "(no label)");
          const badge = document.createElement("span");
          badge.className = "badge " + (stable ? "ok" : "warn");
          badge.textContent = stable ? "Stable ID" : "Missing ID";
          top.appendChild(title);
          top.appendChild(badge);

          const meta = document.createElement("div");
          meta.className = "meta mono";
          meta.textContent = "id=" + (it.resourceId || "-") + " · a11y=" + (it.accessibilityId || "-");

          card.appendChild(top);
          card.appendChild(meta);
          box.appendChild(card);
        });
      }

      window.addEventListener("message", function (event) {
        if (event.source !== window.parent) return;
        if (hostOrigin && event.origin !== hostOrigin) return;
        const msg = event.data;
        if (!msg || msg.channel !== CHANNEL) return;

        if (msg.type === "aerotest:plugin:init") {
          if (!hostOrigin && typeof event.origin === "string" && event.origin && event.origin !== "null") {
            hostOrigin = event.origin;
          }
          document.documentElement.classList.toggle("dark", msg.payload && msg.payload.theme === "dark");
          const dev = msg.payload && msg.payload.activeDevice;
          document.getElementById("deviceLabel").textContent = dev ? (dev.alias || dev.model || dev.serial) + " (" + dev.platform + ")" : "No active device";
        } else if (msg.type === "aerotest:plugin:theme-changed") {
          document.documentElement.classList.toggle("dark", msg.payload && msg.payload.theme === "dark");
        } else if (msg.type === "aerotest:plugin:device-changed") {
          const dev = msg.payload && msg.payload.device;
          document.getElementById("deviceLabel").textContent = dev ? (dev.alias || dev.model || dev.serial) + " (" + dev.platform + ")" : "No active device";
        } else if (msg.type === "aerotest:plugin:rpc-response") {
          const entry = pending.get(msg.requestId);
          if (!entry) return;
          clearTimeout(entry.timer);
          pending.delete(msg.requestId);
          if (msg.ok) entry.resolve(msg.result);
          else entry.reject(new Error((msg.error && msg.error.message) || "rpc-failed"));
        }
      });

      document.getElementById("scanBtn").addEventListener("click", function () {
        callHostRpc("uiTree.capture", { includeInvisible: false })
          .then(function (snap) {
            const found = collectClickable(snap && snap.root, []);
            if (found.length > 0) items = found;
            render();
          })
          .catch(render);
      });

      document.getElementById("copyBtn").addEventListener("click", function () {
        const btn = document.getElementById("copyBtn");
        callHostRpc("clipboard.writeText", { text: JSON.stringify(items, null, 2) })
          .then(function () {
            btn.textContent = "Copied";
            setTimeout(function () { btn.textContent = "Copy JSON"; }, 1800);
          })
          .catch(function () {});
      });

      postToHost({ channel: CHANNEL, type: "aerotest:plugin:ready", payload: { pluginId: PLUGIN_ID, sdkVersion: "1.0" } });
      render();
    })();
  </script>
</body>
</html>
```

---

### 3.3 Template C: `device-driver` (`ATDP v1` Manifest + Python / Go / TypeScript SDK Entrypoints)

Standards (full wire spec in [`drivers/ATDP-v1-SPEC.md`](https://github.com/yingshuaichen/aerotest/blob/main/drivers/ATDP-v1-SPEC.md)):
- **Channel A (Control Plane)**: Line-delimited JSON-RPC 2.0 (NDJSON) on `stdin`/`stdout`. Flush `stdout` after every line; **write all diagnostic logs strictly to `stderr`**.
- **Channel B (Media Plane)**: Upon `session.start`, verify `streamAddr` resolves to loopback (`127.0.0.1` / `localhost` / `::1`), open TCP, immediately write **`4B BE FrameLength + 12B BE AeroTest Header + Raw Payload`** (starting with `FrameScreenMeta 0x04`, followed by `FrameVideoJPEG 0x07` or H.264 `0x01`/`0x02`/`0x03`, max `16 MiB` per frame), and return `{"accepted": true}`.

Directory layout:

```text
~/.aerotest/drivers/driver-custom-stream/
├── plugin.json
└── driver.py          # or compiled Go binary / Node.js entrypoint
```

`plugin.json` (single-capability `stream` override):

```json
{
  "id": "driver-custom-stream",
  "name": "Custom MJPEG Fallback Stream Driver",
  "version": "1.0.0",
  "author": "Device Team",
  "kind": "device-driver",
  "category": "device-driver",
  "trustTier": "native-process",
  "description": "Overrides only the stream capability slot over ATDP v1 loopback TCP when hardware H.264 encoding is unavailable.",
  "enabled": true,
  "exposeToMcp": false,
  "capabilities": ["stream"],
  "deviceMatcher": {
    "platforms": ["android"],
    "brands": ["acme"],
    "models": ["*"],
    "priority": 60
  },
  "diagnosticTriggers": [
    "H264_ENCODER_FAILED",
    "BLACK_SCREEN",
    "STREAM_DISCONNECTED"
  ],
  "driver": {
    "protocol": "atdp/1",
    "runtime": "python3",
    "entry": {
      "default": "driver.py",
      "darwin-arm64": "driver.py",
      "darwin-amd64": "driver.py",
      "linux-amd64": "driver.py",
      "windows-amd64": "driver.py"
    },
    "args": ["-u"],
    "sha256": {
      "default": "<replace-with-64-char-lowercase-hex-from-shasum-a-256>"
    }
  }
}
```

#### Zero-Dependency Python 3 Entrypoint (`driver.py`)

```python
#!/usr/bin/env python3
"""Minimal runnable ATDP v1 stream-only driver (zero third-party dependencies)."""

from __future__ import annotations
import json, os, socket, struct, subprocess, sys, threading, time
from typing import Any, Dict

DRIVER_ID, DRIVER_NAME, DRIVER_VERSION = "driver-custom-stream", "Custom MJPEG Stream Driver", "1.0.0"
CAPABILITIES = ["stream"]
PROTOCOL_VERSION, FRAME_SCREEN_META, FRAME_VIDEO_JPEG = 1, 0x04, 0x07
_LEN = struct.Struct(">I")       # 4B BE FrameLength
_HDR = struct.Struct(">BBHQ")    # 12B BE AeroTest Header: Version(1) Type(1) Flags(2) TimestampUs(8)
_META = struct.Struct(">HHHH")   # 8B BE ScreenMeta: CodedW CodedH PhysW PhysH


def log_err(msg: str) -> None:
    sys.stderr.write(f"[{DRIVER_ID}] {msg}\n")
    sys.stderr.flush()


class CustomStreamDriver:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self.sessions: Dict[str, threading.Event] = {}

    def _stream_loop(self, serial: str, addr: str, w: int, h: int, stop: threading.Event) -> None:
        host, _, port_s = addr.rpartition(":")
        if host.strip("[]").lower() not in ("127.0.0.1", "localhost", "::1"):
            log_err(f"rejected non-loopback streamAddr: {addr}")
            return
        try:
            with socket.create_connection((host.strip("[]"), int(port_s)), timeout=5.0) as sock:
                sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
                meta = _HDR.pack(PROTOCOL_VERSION, FRAME_SCREEN_META, 0, time.time_ns() // 1_000) + _META.pack(w, h, w, h)
                sock.sendall(_LEN.pack(len(meta)) + meta)
                while not stop.is_set():
                    proc = subprocess.run(["adb", "-s", serial, "exec-out", "screencap", "-p"], capture_output=True, timeout=4.0)
                    if proc.returncode == 0 and proc.stdout:
                        pkt = _HDR.pack(PROTOCOL_VERSION, FRAME_VIDEO_JPEG, 0, time.time_ns() // 1_000) + proc.stdout
                        sock.sendall(_LEN.pack(len(pkt)) + pkt)
                    stop.wait(0.2)
        except OSError as exc:
            log_err(f"stream loop ended ({serial}): {exc}")

    def dispatch(self, method: str, p: Dict[str, Any]) -> Any:
        if method == "handshake":
            return {"protocol": "atdp/1", "driverId": DRIVER_ID, "driverName": DRIVER_NAME, "version": DRIVER_VERSION, "capabilities": CAPABILITIES, "pid": os.getpid()}
        if method == "health":
            return {"ok": True, "status": "healthy", "timestamp": int(time.time() * 1000), "activeSessions": len(self.sessions), "uptimeSec": int(time.monotonic() - self.started_at)}
        if method == "session.start":
            sid = str(p["sessionId"])
            serial = str(p["serial"])
            addr = str(p.get("streamAddr") or f"{p.get('streamHost', '')}:{p.get('streamPort', '')}")
            w, h = int(p.get("physicalWidth") or 720), int(p.get("physicalHeight") or 1280)
            stop = threading.Event()
            self.sessions[sid] = stop
            threading.Thread(target=self._stream_loop, args=(serial, addr, w, h, stop), daemon=True).start()
            return {"accepted": True, "sessionId": sid, "codec": "png", "width": w, "height": h}
        if method == "session.stop":
            ev = self.sessions.pop(str(p.get("sessionId") or ""), None)
            if ev:
                ev.set()
            return {"ok": True}
        if method in ("session.quality", "session.keyframe"):
            return {"ok": True}
        raise NotImplementedError(f"unsupported method: {method}")


def main() -> None:
    drv = CustomStreamDriver()
    for line in sys.stdin:
        if not line.strip():
            continue
        req = json.loads(line)
        rid = req.get("id")
        try:
            res = drv.dispatch(str(req.get("method") or ""), req.get("params") or {})
            if rid is not None:
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "result": res}) + "\n")
        except Exception as exc:  # noqa: BLE001
            if rid is not None:
                code = -32601 if isinstance(exc, NotImplementedError) else -32603
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "error": {"code": code, "message": str(exc)}}) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
```

#### Go & TypeScript Zero-Dependency SDK Entrypoints

Reuse the zero-dependency SDKs published in [`drivers/sdk/`](https://github.com/yingshuaichen/aerotest/tree/main/drivers/sdk):

::: code-group
```go [Go (drivers/sdk/atdp_sdk.go)]
srv := NewATDPServer("driver-custom-go", "Custom Go Driver", "1.0.0", []string{"stream"})
srv.Handle("session.start", func(raw json.RawMessage) (any, error) {
    var p struct {
        SessionID  string `json:"sessionId"`
        StreamAddr string `json:"streamAddr"`
    }
    _ = json.Unmarshal(raw, &p)
    go func() {
        cli, err := DialLoopbackStream(p.StreamAddr, 5*time.Second)
        if err != nil { return }
        defer cli.Close()
        _ = cli.SendFrame(EncodeScreenMetaFrame(uint64(time.Now().UnixMicro()), ScreenMeta{CodedWidth: 720, CodedHeight: 1280, PhysicalWidth: 720, PhysicalHeight: 1280}))
        // Stream frames continuously with cli.SendFrame(EncodeJPEGFrame(uint64(time.Now().UnixMicro()), jpegBytes))
    }()
    return map[string]any{"accepted": true, "sessionId": p.SessionID, "codec": "jpeg"}, nil
})
_ = srv.ServeStdio()
```

```ts [TypeScript / Node.js (drivers/sdk/atdp_sdk.ts)]
import { ATDPDriverHost, ATDPStreamClient } from "./atdp_sdk";

const host = new ATDPDriverHost({
  driverId: "driver-custom-ts",
  name: "Custom TS Driver",
  version: "1.0.0",
  capabilities: ["stream"],
});

host.register("session.start", async (params) => {
  const client = await ATDPStreamClient.connect(String(params.streamAddr));
  client.sendScreenMeta(720, 1280, 0);
  // Stream frames continuously with client.sendJpeg(jpegBytes)
  return { accepted: true, sessionId: params.sessionId, codec: "jpeg" };
});

host.serve();
```
:::

#### Standalone CLI Smoke Test & SHA-256 Digest

```bash
# 1. Smoke-test Channel A handshake and health without starting AeroTest Server
printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n{"jsonrpc":"2.0","id":2,"method":"health","params":{}}\n' \
  | python3 -u ~/.aerotest/drivers/driver-custom-stream/driver.py

# 2. Compute the real entrypoint SHA-256 and record it under plugin.json -> driver.sha256.default
shasum -a 256 ~/.aerotest/drivers/driver-custom-stream/driver.py
```

---

## 4. Hard Limits & Three-Tier Security Guardrails

AeroTest enforces strict validation, archive bounds, network SSRF controls, and runtime isolation across every extension lifecycle stage.

### 4.1 Identifier, Manifest & UI Hard Constraints

| Target | Hard Constraint | Notes |
| :--- | :--- | :--- |
| Plugin `id` | Regex `^[a-z0-9][a-z0-9_-]{1,62}$` | 2–63 chars, starts with lowercase letter or digit, allows lowercase letters, digits, `_`, `-`; enforced for both offline archives and `registry.json` entries |
| Tool `tools[].name` | Regex `^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$` | 1–64 chars; exposed over outbound MCP as `plugin_<pluginSlug>__<toolName>` |
| Standalone `rom-quirks` `id` | Regex `^[a-z0-9][a-z0-9._-]{1,63}$` (no `..`) | Matches filename `<id>.json` under `~/.aerotest/quirks/`; marketplace `registry.json` IDs still follow the plugin `id` regex above |
| Panel tab `ui.title` | **`<= 14` characters, no decorative emojis** | Prevents tab truncation in narrow panes; use monochrome inline SVG icons |
| Manifest file size | **`<= 1 MiB`** | Maximum size for `plugin.json` / `plugin.yaml` / `plugin.yml` |

### 4.2 Path Safety, Offline Archive Limits & Remote Fetch SSRF Controls

1. **Strict Relative Path Hygiene** (enforced on `ui.entry`, `driver.entry[*]`, `tools[].scriptPath`, `hooks[].scriptPath`, and every archive entry):
   - **Forbidden**: absolute paths starting with `/` or `\`;
   - **Forbidden**: Windows drive prefixes (e.g. `C:\...`);
   - **Forbidden**: `..` traversal segments or paths resolving outside the plugin root;
   - **Forbidden**: `NUL` (`\x00`) bytes;
   - **Forbidden**: symlinks and non-regular files (blocked during archive scan and re-checked via `EvalSymlinks` at runtime).
2. **Offline `.atplugin` / `.zip` Import Limits**:
   - Compressed archive cap: **`<= 50 MiB`**;
   - Total uncompressed extraction cap: **`<= 50 MiB`** (checked against declared sizes and enforced dynamically during streaming copy to defeat zip bombs);
   - Entry count cap: **`<= 500` files**;
   - Must contain exactly one root (or single top-level wrapper folder) `plugin.json` / `plugin.yaml` / `plugin.yml`; extracted into an isolated staging directory and committed via **atomic rename** with automatic rollback on failure.
3. **Remote Fetch Limits & Outbound SSRF Blocking**:
   - Remote `registry.json` and quirk `syncUrl` downloads are capped at **`<= 2 MiB`** and remain **100% offline by default** (fetched only on explicit user refresh/sync);
   - **Mandatory SSRF guard**: only `http://` and `https://` without URL userinfo credentials, ambient `HTTP_PROXY`/`HTTPS_PROXY` disabled (`Proxy: nil`), and resolved IP validation at dial time (prevents DNS rebinding):
     - **Unconditionally blocked**: link-local & cloud metadata endpoints (`169.254.0.0/16`, `fe80::/10`, `100.100.100.200`, `metadata.google.internal`, `metadata.goog`, `metadata`, `instance-data`), unspecified addresses (`0.0.0.0`, `::`), and multicast addresses;
     - **Blocked by default**: loopback (`127.0.0.0/8`, `::1`, `localhost`, `*.local`), RFC1918 private ranges, IPv6 ULA, and CGNAT (`100.64.0.0/10`)—only webhook integrations may opt in to specific corporate CIDRs via `AEROTEST_WEBHOOK_ALLOW_PRIVATE_CIDRS`;
     - Redirects capped at **`<= 3` hops**, `HTTPS -> HTTP` downgrades blocked, and sensitive headers stripped on cross-origin redirects.

### 4.3 Three-Tier Runtime Isolation (Tier A / Tier B / Tier C)

#### Tier A · `declarative` (Zero-Code JSON/YAML)
- Applies to `rom-quirks` and `automation-step` (`preset-skill`).
- Strictly parsed as data with zero code execution and immediate hot-reload.

#### Tier B · `sandbox` (Restricted `iframe` + 7 Least-Privilege Permissions + Isolated Storage)
- Applies to `studio-panel` (`ui-panel`) and `integration` (`webhook-tool`).
- Studio panels run strictly inside **`<iframe sandbox="allow-scripts">`** (no `allow-same-origin`, zero access to host cookies, DOM, or host storage).
- Every RPC call is checked against the **7 standard permissions** declared in `plugin.json` (unlisted calls fail with `PERMISSION_DENIED`):

| Permission | Allowed RPC Method(s) | Guardrail |
| :--- | :--- | :--- |
| `device:read` | `device.getActive` | Read-only active device metadata |
| `ui-tree:read` | `uiTree.capture` | Read-only live UI hierarchy snapshot |
| `screenshot:read` | `screenshot.capture` | Read-only live device screenshot |
| `device:act` | `device.act` | Prefer `refId` + `snapshotId` guard; blocked in readonly or screen-locked sessions |
| `network:read` | `network.listRecent` | Read-only recent captured requests (up to 100 entries) |
| `clipboard:write` | `clipboard.writeText` | Host-mediated safe clipboard copy (works on LAN HTTP) |
| `storage:plugin` | `storage.get` / `storage.set` | Per-plugin isolated KV storage scoped by `workspaceId + pluginId` |

- **Isolated Plugin Storage Quotas**: key length `<= 128` chars, single value `<= 64 KiB`, max **`64`** keys per plugin, total quota **`<= 256 KiB`**.

#### Tier C · `native-process` (`ATDP v1` Supervised Child Process)
- Applies to `device-driver`. Communicates exclusively over `stdin/stdout` and local loopback `127.0.0.1` TCP (frame size `12 B .. 16 MiB`).
- **4-State Integrity & Trust Chain**:
  1. **`official_verified`**: Entrypoint SHA-256 matches the manifest and passes built-in **Ed25519 official public key** verification;
  2. **`user_authorized`**: Administrator reviews the computed SHA-256 and explicitly authorizes the driver in Studio (or `POST /api/v1/drivers/{id}/trust`), persisted atomically with mode `0600` in `<dataDir>/trusted-drivers.json` (`{"<driver-id>": "<64-char-sha256>"}`);
  3. **`untrusted`**: Discovered on disk without signature or approval—**strictly blocked from launching**;
  4. **`hash_mismatch`**: On-disk SHA-256 differs from declared or authorized digest—**immediately blocked from launching or binding**.
- **Pre-Launch TOCTOU Re-Verification**: Before every process launch, `extdriver.Manager` recomputes the on-disk entrypoint SHA-256 and re-evaluates trust state, preventing post-authorization file swap (TOCTOU) attacks.
- **Heartbeat Watchdog & 3-Failure Automatic Circuit Breaker**:
  - Startup `handshake` timeout: **`5s`**; periodic `health` check every **`15s`** (`3s` timeout; consecutive failure count resets after **`30s`** of healthy uptime);
  - After **3 consecutive startup crashes or heartbeat failures**, the driver trips to **`degraded: true`** and AeroTest automatically falls back to built-in native drivers so live device control stays uninterrupted.

---

## 5. Fault-Driven 30-Second Creation & Open Marketplace PR Workflow

AeroTest closes the loop from real-device failure to reusable community plugin in minutes:

### Step 1: Automatic + AI-Assisted Plugin Discovery on Error Cards

Whenever a real-device operation fails (black screen, empty UI tree, OEM install popup, WDA/HDC error, API failure), the 3-tier `<DiagnosticErrorCard>` runs three discovery layers together:

1. **0ms Local Rule Match**: Instant offline recommendation for known device/ROM failure signatures;
2. **Silent Marketplace Matching**: Calls `GET /api/v1/plugins/recommend` using `errorCode`, message keywords, and device `platform` / `brand` / `model`, displaying `Installed` or `Available` status badges;
3. **AI Auto-Diagnose Fusion**: Clicking **AI Auto-Diagnose** combines deep stack/log analysis with `AI Tailored` plugin recommendations and custom scaffolding guidance.

### Step 2: Generate a Custom Plugin Draft in 30 Seconds

If no existing plugin matches, expand **Find / Create Custom Plugin** right inside the error card:

1. Click **Search Marketplace by Keyword** to double-check existing community packages;
2. Click **Copy AI Plugin Prompt** (already pre-populated with sanitized error context, target category, suggested ID, and protocol constraints) and paste it into Cursor, Claude Code, Codex, Trae, Antigravity, or AeroTest AI Workbench to generate complete source files;
3. Or click **Prefill Draft & Create Plugin** to jump straight to Extensions with a valid manifest draft preloaded.

### Step 3: Local Hot-Reload or Drag-and-Drop `.atplugin` Import

Verify locally using any of these three paths:

- **Local Directory Hot-Reload**:
  - `rom-quirks` -> `~/.aerotest/quirks/<id>.json`, then `POST /api/v1/quirks/reload`;
  - `studio-panel` / `automation-step` / `integration` -> `~/.aerotest/plugins/<plugin-id>/`, then open **Extensions (`Cmd+6` / `Alt+6`)** and click **Reload Local Plugins**;
  - `device-driver` -> `~/.aerotest/drivers/<driver-id>/`, review the entrypoint SHA-256 under **External Drivers**, authorize it, and bind the desired capability slot to your test device.
- **Drag-and-Drop Offline Archive**: Package your plugin folder as `.atplugin` or `.zip` (`<= 50 MiB`, `<= 500` files) and drag it onto the Extensions import zone—AeroTest validates every security guardrail, routes `device-driver` to `drivers/` and all other categories to `plugins/`, and hot-reloads automatically.

### Step 4: Submit a PR to `yingshuaichen/aerotest` & Register in `registry.json`

Once verified on physical hardware, contribute your general-purpose extension back to [`yingshuaichen/aerotest`](https://github.com/yingshuaichen/aerotest) so every user hitting the same error code gets an automatic 1-click recommendation:

1. Fork and clone `https://github.com/yingshuaichen/aerotest`;
2. Place your sanitized extension under the matching folder:
   - Device drivers: `drivers/<id>/` (`plugin.json`, entrypoint script/source, `README.md`)
   - ROM rule packs: `device-quirks/<platform>-<vendor>.json` (and update `device-quirks/index.json`)
   - Studio panels / other plugins: `plugins/<id>/` (`plugin.json`, `index.html`)
3. Compute the real SHA-256 digest (`shasum -a 256 <file>`);
4. Add an entry to root **`registry.json`** under `plugins`, paying special attention to **`diagnosticTriggers`** and **`deviceMatcher`** so AeroTest's error cards automatically recommend it:

```json
{
  "id": "driver-acme-stream-fallback",
  "name": "AcmeOS Compatible Stream Fallback Driver",
  "version": "1.0.0",
  "author": "Your Name or Team",
  "category": "device-driver",
  "kind": "device-driver",
  "trustTier": "native-process",
  "description": "Overrides the stream slot for AcmeOS Android devices when hardware H.264 encoding outputs black frames.",
  "platforms": ["android"],
  "capabilities": ["stream"],
  "diagnosticTriggers": [
    "H264_ENCODER_FAILED",
    "BLACK_SCREEN",
    "STREAM_DISCONNECTED"
  ],
  "deviceMatcher": {
    "platforms": ["android"],
    "brands": ["acme"],
    "models": ["*"],
    "priority": 60
  },
  "downloadUrl": "https://raw.githubusercontent.com/yingshuaichen/aerotest/main/drivers/driver-acme-stream-fallback/plugin.json",
  "repoPath": "drivers/driver-acme-stream-fallback",
  "sha256": "<64-char-lowercase-hex-sha256>",
  "official": false
}
```

### Pre-PR Verification Checklist

- [ ] `id`, `tool.name`, and `ui.title` pass regex/length limits with zero decorative emojis;
- [ ] Zero hardcoded internal domains, tokens, API keys, phone numbers, or proprietary secrets;
- [ ] `studio-panel` uses zero external CDNs, supports Light & Dark themes, and enforces `hostOrigin` locking;
- [ ] `device-driver` logs strictly to `stderr`, passes standalone `handshake`/`health` CLI smoke tests, and lists an accurate `sha256`;
- [ ] `registry.json` includes accurate `diagnosticTriggers` and `deviceMatcher`, and the PR description documents verified device models, OS versions, and reproduction steps.
