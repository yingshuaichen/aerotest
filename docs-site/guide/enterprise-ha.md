# Editions & Enterprise HA

AeroTest uses a transparent **Core-Closed, Ecosystem-Open** architecture: **one unified `aerotest` binary** ships all 4 tiers (`Personal`, `Pro`, `Team`, and `Enterprise`) and upgrades in place via dual-mode licensing (pure-offline Ed25519 `AERO1` keys or opt-in online subscription codes `AERO-SUB-...`) — no reinstallation or data migration required. All surrounding ecosystem packages — the **21-item official plugin marketplace** (3 `ATDP v1` device drivers + 8 `device-quirks` ROM rule packs + 10 zero-build sandbox panels), **Go / Python / TypeScript driver SDKs**, **TypeScript Panel Plugin SDK**, **12 Dual-Habitat `SKILL.md` workflows**, and CI/embed examples — are MIT open source at [`yingshuaichen/aerotest`](https://github.com/yingshuaichen/aerotest).

---

## 1. 4-Tier Edition Matrix (Personal / Pro / Team / Enterprise)

| Capability | `Personal` *(Free Forever)* | `Pro` *(Personal Pro)* | `Team` *(Agile Team)* | `Enterprise` *(Enterprise HA)* |
| :--- | :--- | :--- | :--- | :--- |
| **Pricing** | **$0 / ¥0 Free Forever** + built-in 1-click **14-day Team free trial** | **Global: $19/mo or $180/yr**<br />**CN: ¥49/mo or ¥499/yr** | **Global: $79/mo or $790/yr** (Add-on: `+$39/mo` per `+1 node & +10 devices`)<br />**CN: ¥399/mo or ¥3,999/yr** (Add-on: `+¥1,500/yr` per `+1 node & +10 devices`) | **Global: $499/mo+ or $4,990/yr+**<br />**CN: ¥29,800/yr+** (5 nodes / 50 devices standard cluster; ¥68,000–¥150,000+/yr flagship HA; ¥98,000–¥280,000 OEM appliance fixed-asset delivery) |
| **Licensing Mode** | Pure offline default (`offline`) · zero outbound calls | Pure offline `AERO1` key or opt-in online subscription (`AERO-SUB-...`, binds up to **2 personal machines**) | Pure offline `AERO1` key or opt-in online subscription in-place upgrade | Offline cluster license (`AERO1` Ed25519) · **100% air-gapped offline delivery** |
| **Data Storage** | Built-in zero-config single-file **SQLite** (`~/.aerotest/`) | Built-in zero-config single-file **SQLite** (`~/.aerotest/`) | Built-in zero-config single-file **SQLite** (`~/.aerotest/`, or Docker `/data` volume) | **PostgreSQL + Redis** HA external storage · **Kubernetes Helm** |
| **Access & Device Quota** | Localhost (`127.0.0.1`) · **1 node** · up to **5** local USB devices | Localhost · **1 node** · up to **10** devices · subscription binds up to **2** personal machines | LAN `0.0.0.0` collaboration · **unlimited team member accounts (Unlimited Seats)** (instant session revocation on disable & `aerotest auth reset-password` CLI reset) · **2 nodes / 15 online devices** base (e.g., host + 1 Mac worker for iOS; expandable via add-on packs) | Unlimited distributed `aerotest-agent` node clusters · PostgreSQL + Redis HA · Kubernetes Helm |
| **AI, CLI & MCP** | Full AI Omni-Workbench (free fallback + BYOK) · local `aerotest --json` CLI & MCP | AI test-run analysis & self-healing Diff · 1-click AI bug forensics & triage bundle · natural-language API Mock generation | Shared team models · team Dual-Habitat Skill library · LAN remote CLI / MCP | Private LLM gateway (`vLLM`/`Ollama`) · **external MCP/CLI governance master switch & role ceilings** |
| **Test Engineering** | **Full free access preserved**: recording, page & multi-modal element library, single/multi-device concurrent playback & test suite execution | Personal scheduled patrols (up to **5 Cron jobs**) · personal alert channels (up to **2**) · **CSV/JSON data-driven parameterization**, **offline 3-in-1 HTML triage reports**, **AI visual semantic assertions (`assertAI`)** & 1-click self-heal write-back | Unlimited scheduled patrols (Cron) & alert channels · strict 3-state release gates (`passed / failed / not_tested`) · media & report sharing links | Multi-workspace isolation · cross-host matrix sharding · pure-Go **W3C WebDriver `/wd/hub`** gateway |
| **Diagnostics, Embed & Safety** | Manual diagnostics, capture, mock, perf oscilloscope & manual exports · `aerotest doctor` · protected-screen interactive overlay | Everything in `Personal` diagnostics + AI bug forensics & natural-language API Mock | Intranet dual-mode iframe embed · team share links · battery over-temperature patrol auto-pause | **5-tier RBAC / OIDC & LDAP SSO / borrow approvals / dynamic blind watermark / immutable audit logs** · white-label frameless embed (`hideBranding`) · **smart PDU physical power cutoff guard** |

---

## 2. Dual-Mode Licensing, Zero-Telemetry & Never-Lock-Data Guarantees

AeroTest's licensing architecture is built on three strict commitments — **offline by default, explicit opt-in for online subscriptions, and never locking user data**:

- **Pure Offline Mode (`offline`, Default)**:
  - `Personal`, the built-in 14-day local trial, and air-gapped offline **`AERO1` Ed25519 keys** operate completely offline with **100% zero outbound requests**, verifiable anytime with Wireshark, `tcpdump`, or your corporate egress firewall.
  - Single-host and OEM appliance deployments can optionally bind an offline license to the anonymous instance fingerprint (`fp_...`), while Kubernetes HA cluster licenses leave the fingerprint unbound for elastic scaling and stateless failover.
- **Opt-In Online Subscription Mode (`subscription`)**:
  - Activated only when an administrator explicitly enters a subscription activation code (`AERO-SUB-...`) and accepts the privacy notice — instances without an activation code never initiate any licensing network call.
  - Issues a **35-day offline Ed25519 lease token** bound to the anonymous instance fingerprint (`fp_...`). Even if completely disconnected from the internet afterward, the instance continues operating for **35 days + a 14-day grace period**. While online, it silently refreshes every **7 days**, transmitting **only the activation code and anonymous fingerprint** with zero telemetry.
- **Never Lock User Data (14-Day Grace Period + Smooth Downgrade)**:
  - When any paid license or subscription expires, AeroTest provides a **14-day grace period** and then smoothly downgrades to `Personal`.
  - All historical projects, test cases, pages & element libraries, run records, screenshots/recordings, scheduled patrol configs, and alert configs retain **100% read, export, and delete access** forever.

::: warning Offline `AERO1` License Persistence in Docker & Kubernetes
- **Docker / Single-Host Deployments**: Always mount a persistent volume at `/data` (e.g., `-v aerotest-data:/data`) so the SQLite database, applied `AERO1` license file, and anonymous instance fingerprint seed survive container restarts and image upgrades. Recreating an ephemeral container without a persistent `/data` volume generates a new `fp_...` fingerprint, which invalidates fingerprint-bound single-host keys.
- **Kubernetes HA Clusters**: Enterprise HA cluster `AERO1` licenses leave the instance fingerprint unbound for multi-replica scaling and stateless failover. Inject the offline license via a Kubernetes `Secret` (mounted file or environment variable) and back shared cluster state with external **PostgreSQL + Redis** (plus shared PVC/object storage for artifacts).
:::

---

## 3. Zero-Config Local Storage & Enterprise HA

- **Zero-Config Embedded SQLite**: `Personal`, `Pro`, and `Team` control nodes all embed a single-file **SQLite** database with zero configuration. All test cases, suites, run histories, screenshots/recordings, and settings are stored locally under **`~/.aerotest/`** (data root `~/.aerotest/data`, or `/data` for Docker) — no external database setup required. `Team` supports **unlimited team member accounts (Unlimited Seats)** under **Extensions → Team Members** (disabling an account revokes active sessions immediately, and `aerotest auth reset-password` handles emergency local password resets) with **2 nodes / 15 online devices** out of the box (e.g., a Linux controller + 1 Mac worker for iOS devices, expandable via add-on packs). Pass `--data-dir <dir>` to `aerotest-agent` on worker nodes to share external `ATDP v1` drivers and trust state.
- **Multi-Host Agent Hub & Kubernetes HA**: Distribute USB device racks across Linux and Mac mini hosts (avoiding USB controller limits) connected over outbound WebSockets to stateless HA control planes backed by **PostgreSQL + Redis** and deployable with **Kubernetes Helm**.
- **100% Air-Gapped Delivery & Enterprise Governance**: Zero external phone-home dependencies; validated via signed **Ed25519 offline `AERO1` licenses**, compatible with intranet `vLLM` / `Ollama` LLM gateways, and equipped with **5-tier RBAC, OIDC & LDAP SSO, device borrow approvals, dynamic blind watermarks, immutable audit logs**, an **external MCP/CLI governance master switch & role ceilings**, and white-label frameless embed (`hideBranding`).
- **Zero-Disruption W3C WebDriver Transition**: Point existing Python/Java/JS W3C WebDriver test suites at `https://<aerotest-cluster>/wd/hub` while gradually adopting AeroTest's AI Omni-Workbench and 4-stage YAML CI gates.
- **7×24 Hardware Protection**: `Team` automatically pauses patrols on battery over-temperature, and `Enterprise` combines real-time battery thermal telemetry (`≥ 42°C`) with automated **smart PDU physical power cutoff guard** webhooks to prevent battery swelling in unattended labs.

### W3C WebDriver (`/wd/hub`) Compatibility Matrix *(Enterprise)*

| Capability Area | Support Status | Scope & Migration Notes |
| :--- | :--- | :--- |
| **W3C WebDriver Core** | **Supported** | Session lifecycle (`POST /session`, `DELETE /session/{id}`, `/status`, timeouts), element queries (`id`, `accessibility id`, `xpath`, `class name`, `GET /source`), click/clear/sendKeys, W3C Actions API touch/swipe gestures, screenshots, window/element rect & state inspection |
| **Standard `appium:` Capabilities & Mobile Helpers** | **Supported** | W3C-prefixed capabilities (`platformName`, `appium:udid`, `appium:deviceName`, `appium:app`, `appium:appPackage`/`appActivity`, `appium:bundleId`, `appium:noReset`), app install/launch/terminate, orientation, keycodes & clipboard |
| **Legacy JWP & Deprecated `TouchAction`** | **Not Supported** | Legacy Selenium 3 JSON Wire Protocol endpoints and deprecated `TouchAction` / `MultiAction` endpoints — upgrade clients to standard W3C WebDriver Actions API |
| **Appium Driver-Internal Vendor Extensions** | **Use Native AeroTest APIs** | Driver-specific `mobile:*` commands (`mobile: shell`, custom UiAutomator2/XCUITest/Espresso hooks), Appium Server plugins, and vendor-only locators (`-android uiautomator`, `-ios predicate string`, `-ios class chain`) — migrate to AeroTest REST/CLI/YAML/MCP APIs or `ATDP v1` drivers |

---

## 4. Open-Source Engines Dual Licensing

The independent open-source pure-Go mobile control engines ([`aero-ios`](https://github.com/yingshuaichen/aero-ios), [`aero-harmony`](https://github.com/yingshuaichen/aero-harmony), and [`aero-android`](https://github.com/yingshuaichen/aero-android)) are licensed under **AGPL-3.0**, with optional **Commercial Exception Licensing** available for closed-source SaaS platforms or public device cloud integration.

---

## Request a License or Enterprise POC

- **Instant Trial**: Click **Start 14-Day Team Trial** directly inside AeroTest.
- **Commercial Contact**: Email [yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com) with your approximate device count, deployment topology (LAN / on-prem / air-gapped / OEM appliance), and target platforms.
- **Community & Direct Contact**: Scan with Feishu (Lark) to join the permanent AeroTest Discussion Group, or scan with WeChat (note `AeroTest`):

<div class="at-qr-inline-grid">

<div class="at-qr-inline">

![AeroTest Feishu Discussion Group QR Code](/feishu-group-qr.png)

*Feishu Group (Permanent)*

</div>

<div class="at-qr-inline">

![AeroTest Author WeChat QR Code](/wechat-contact-qr.jpg)

*WeChat (Note: AeroTest)*

</div>

</div>
