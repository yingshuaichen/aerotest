# Changelog

Track official AeroTest releases, new capabilities, and reliability hardening. Upgrade in place anytime with `aerotest upgrade`, or download offline archives and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases).

---

## v1.5.14

**Theme: Updater Archive Bomb & TOCTOU Hardening, CLI / Server Symlink-Safe File IO, and Desktop External URL & Config/Log Safety**

### Security & Integrity Hardening
- **Self-Updater Archive Extraction Hardening**: Opened `.tar.gz` and `.zip` release archives using non-blocking no-follow descriptors (`O_NOFOLLOW | O_NONBLOCK` on Unix with open-descriptor `SameFile` verification across platforms), enforced entry-count limits (2,048 entries), capped `.tar.gz` decompressed stream and cumulative payload sizes (512 MiB), and rejected oversized zip-bomb payloads before extracting the binary.
- **CLI & Server Symlink / FIFO / TOCTOU Reader Hardening**: Eliminated check-then-open TOCTOU windows and FIFO hang risks across CLI config loading, MCP config inspection, multipart package uploads, and bounded YAML file reading; hardened server device-media metadata/file serving and agent transfer artifact downloads to refuse symlinks and non-regular files with `403 Forbidden`.
- **Desktop External URL & Config/Log Symlink Safety**: Upgraded external link navigation and window-open handling to strict URL parsing (`http:`/`https:` only, rejecting embedded credentials, ASCII control characters, and leading/trailing whitespace); hardened Desktop config loading/saving and rotating log appends with symlink/regular-file guards, random exclusive atomic temp files (`O_CREAT|O_EXCL` + `fsync`), and strict `http:` validation before health probes.
- **Regression Coverage**: Added unit and regression tests covering updater symlink/FIFO/bomb archive rejection, CLI/server non-regular file rejection, desktop external URL validation, and desktop symlinked config/log refusal.

---

## v1.5.13

**Theme: MCP Stdio Redirect & Auto-Start Symlink/TOCTOU Hardening, Plugin Archive Collision Guards, and CLI / Updater File-Safety Checks**

### Security & Integrity Hardening
- **MCP Stdio Proxy Redirect & Auto-Start Symlink/TOCTOU Hardening**: Added redirect enforcement on the MCP stdio HTTP client (5-hop cap, blocking HTTPS-to-HTTP downgrade redirects, and stripping sensitive and workspace headers across cross-origin redirects). Added platform-aware `O_NOFOLLOW` descriptor opening (`syscall.O_NOFOLLOW` on Unix) across remote inline file reads and auto-start log handling, switched stale-lock checks to `os.Lstat` (failing fast on symlink or non-regular lock files), and added leaf-component symlink/regular-file/`os.SameFile` checks plus `O_CREATE|O_EXCL` log creation.
- **Plugin Archive Extraction Duplicate, Collision & Exclusive-Write Hardening**: Offline `.atplugin`/`.zip` imports now reject case-insensitive duplicate file/directory entries (including after single wrapper-folder stripping) and file-vs-directory prefix collisions before touching disk, extract files with `O_CREATE|O_WRONLY|O_EXCL`, and re-verify the destination directory is not a symlink immediately before replacement rename.
- **CLI Bounded File IO TOCTOU & Updater Zip Entry Guards**: Hardened multipart package uploads and bounded YAML bundle reads with regular-file enforcement, `f.Stat()` + `os.SameFile` TOCTOU rechecks, post-open size checks, and streaming `io.LimitReader` caps; updated self-upgrade zip extraction to skip non-regular entries (`f.Mode()&os.ModeType != 0`) so symlink or special entries cannot be extracted as executables.
- **Regression Coverage**: Added unit and regression tests covering MCP stdio redirect/symlink/FIFO guards, plugin archive duplicate/collision rejection, CLI non-regular upload/YAML rejection, and updater zip symlink entry skipping.

---

## v1.5.12

**Theme: Agent Root CA & External Driver Symlink-Safe Bounded IO, Transfer Redirect Blocking, and CLI Downgrade / Atomic Writer Hardening**

### Security & Integrity Hardening
- **Agent Root CA & External Driver TOCTOU / Symlink-Safe File IO**: Hardened local Diagnostics Root CA locking, certificate/key loading, and atomic writes (`os.Lstat` symlink and directory rejection on data/lock/file paths, open-descriptor `os.SameFile` checks, 64 KiB read caps, fd-level `0600` key permission tightening, and `os.CreateTemp` staging without post-rename symlink-following `Chmod`), and applied bounded symlink-safe reading/atomic writing across external driver trust stores, manifests, and device-driver bindings (primary and legacy paths).
- **Agent Transfer Redirect Blocking**: Explicitly blocked HTTP redirects on Agent artifact transfer downloads (`http.ErrUseLastResponse`), safely cloning caller-supplied HTTP clients when `CheckRedirect` is unset without mutating caller state and failing closed on unexpected `3xx` responses.
- **CLI Downgrade Redirect & Atomic Writer Hardening**: Upgraded the CLI HTTP client to block HTTPS-to-HTTP redirect downgrades and strip sensitive headers (including workspace, cookie, and auth headers) across cross-origin redirects; added 4 MiB read caps and `os.SameFile` checks on MCP config parsing, rejected symlinked `SKILL.md` targets, preserved safe atomic symlink replacement on `.bak` backups without modifying symlink targets, and migrated JUnit XML exports to symlink-safe atomic writes.
- **Regression Coverage**: Added unit and regression tests covering symlinked CA directories/keys/locks, oversized manifests and configs, external driver trust-store/binding symlink rejection, transfer redirect blocking, HTTPS→HTTP downgrade blocking, and JUnit XML atomic symlink guards.

---

## v1.5.11

**Theme: Sentinel/Thermal/SSO Outbound SSRF & Downgrade Hardening and TOCTOU Symlink-Safe Bounded File IO**

### Security & Integrity Hardening
- **Unified Outbound SSRF, Proxy & Downgrade Guards**: Issue-sentinel webhook notifications, thermal/smart-PDU webhooks, and enterprise SSO outbound HTTP clients now share the unified outbound safety layer—unconditionally blocking cloud metadata (`169.254.169.254`, `100.100.100.200`, `metadata.google.internal`), link-local, unspecified, and multicast targets even when private networks are enabled (while preserving on-prem RFC1918/ULA smart PDU and internal corporate IdP connectivity), disabling ambient proxy bypass, blocking HTTPS-to-HTTP redirect downgrades, and stripping sensitive signature/auth headers across cross-origin redirects.
- **TOCTOU Symlink-Safe Bounded File IO**: Hardened local file reading and atomic persistence across sentinel state checkpoints, remote MCP stdio uploads, Diagnostics Root CA bundles, device media metadata indexes, and plugin driver trust/binding stores with `os.Lstat` symlink rejection, open-descriptor `os.SameFile` checks, `O_CREATE|O_EXCL` atomic staging, and strict byte-size caps.
- **Regression Coverage**: Added backend security tests covering unconditional metadata blocking, smart PDU RFC1918 compatibility, cross-origin signature stripping, HTTPS→HTTP redirect downgrade rejection, symlinked CA bundle rejection, and oversized trust-store rejection.

---

## v1.5.10

**Theme: Sentinel & License Outbound SSRF/Proxy Hardening, Disk Plugin & Driver Manifest Symlink Guards, and Web Sandbox DOM Hygiene**

### Security & Integrity Hardening
- **Sentinel & License Outbound SSRF, Proxy & Redirect Guards**: Outbound issue scanning and online subscription gateway clients now enforce HTTPS-only requests by default via unified SSRF policies (blocking cloud metadata, link-local, multicast, unspecified, private, and loopback targets unless explicitly opted in), disable ambient proxy bypass by default, block HTTPS-to-HTTP downgrades, and strip `Authorization` headers across cross-origin redirects (with redirects strictly disabled on subscription gateway calls).
- **Disk Plugin & External Driver Manifest Symlink / Size-Cap Containment**: Local plugin and external driver manifest discovery now inspects paths via `os.Lstat`, rejects symlinked `plugins/` and `drivers/` root directories and non-regular manifest files, re-verifies opened file descriptors against TOCTOU swaps, and enforces a strict manifest size limit instead of unbounded reads.

### Web Studio Security Hygiene
- **Sandbox DOM Sink Hygiene & External Link Parity**: Replaced `innerHTML` string interpolation inside the sandboxed test-data helper iframe with safe `textContent` DOM nodes, and standardized `rel="noopener noreferrer"` across external `target="_blank"` anchors.
- **Regression Coverage**: Added backend security tests covering sentinel and license gateway SSRF/redirect policies, plugin/driver manifest symlink and oversized-file rejection, and frontend security hygiene tests.

---

## v1.5.9

**Theme: Updater SSRF/Symlink Hardening, Device-Quirks & Plugin Trust-Store Symlink Guards, and `<DiagnosticErrorCard>` Wave 7**

### Security & Integrity Hardening
- **Updater Outbound SSRF, Redirect & Symlink Containment**: Default update checks and self-upgrades now enforce HTTPS-only outbound requests via hardened SSRF policies (blocking cloud metadata, link-local, multicast, unspecified, private, and loopback targets unless explicitly opted in), strip `Authorization` headers across cross-origin redirects, reject oversized `Content-Length` responses before streaming, and verify every segment under the AeroTest home directory with `os.Lstat` to reject symlink targets before staging or atomic replacement.
- **Device-Quirks & Plugin Trust-Store Symlink Guards**: Device-quirk remote sync now enforces unified outbound URL/SSRF validation (including metadata hostname and userinfo credential rejection and redirect header stripping), blocks symlinked quirk directories and pack files on both reload and atomic sync, and bounds reads with `io.LimitReader` against TOCTOU file growth. Plugin driver trust and binding stores (`trusted-drivers.json` and `driver-bindings.json`) now reject symlinked paths on both read and atomic write.

### Web Studio UX & Diagnostics
- **Unified 3-Tier `<DiagnosticErrorCard>` Wave 7**: Upgraded the workspace default entry-mode save error banner in **Extensions → Enterprise** and the rule validation banner in the **Diagnostics Lab Mock Rules Drawer** to `<DiagnosticErrorCard>` with raw error forwarding, retry/dismiss actions, copyable diagnostics, and AI error diagnosis.
- **Regression Coverage**: Added backend security regression tests for updater SSRF/symlink/oversized-length guards, quirks symlink and metadata blocking, plugin trust/binding symlink rejection, and frontend Wave 7 diagnostic card tests verifying retry, dismiss, and zero CJK leaks in English mode.

---

## v1.5.8

**Theme: Media Store Symlink/Atomic/CSP Sandbox Hardening & Unified `<DiagnosticErrorCard>` Completion Wave 6**

### Security & Sandbox Hardening
- **Media Store Symlink Containment & Atomic Temp Files**: Every segment inside the device media store is now checked via `os.Lstat` to reject symlinks (including dangling symlinks) before read, list, upload, delete, or shared-link access, preventing path escape outside the media root.
- **Collision-Free Atomic Media Writes & Inline CSP Sandbox**: Replaced fixed `.tmp` staging filenames with unique `os.CreateTemp` + `fsync` + `chmod` + atomic rename (with error cleanup) to eliminate concurrent write collisions and symlink-overwrite hazards, and added `Content-Security-Policy: sandbox` alongside `X-Content-Type-Options: nosniff` on direct and shared media responses.

### Web Studio UX & Diagnostics
- **Unified 3-Tier `<DiagnosticErrorCard>` Wave 6 Completion**: Upgraded the remaining 5 interactive error banners across **Device Hub** (batch app installation modal & device borrow request modal) and **AI Workbench** (AI test-case preview generation, high-risk confirmation execution, and package preflight install errors) to `<DiagnosticErrorCard>` with raw error forwarding, target device metadata for ROM quirk/plugin recommendations, retry/dismiss actions, copyable diagnostics, and AI error diagnosis.
- **Regression Coverage**: Added backend symlink/concurrency/CSP media tests and frontend Wave 6 diagnostic card tests verifying retry, dismiss, and zero CJK leaks in English mode.

---

## v1.5.7

**Theme: End-to-End Security Hardening, ATDP & Runtime Stability, Commercial Tier Alignment & Unified `<DiagnosticErrorCard>` Wave 6**

### Security & Sandbox Hardening
- **Unified Outbound SSRF Protection**: Added unified outbound dial/HTTP safeguards across automation `httpRequest` steps, alert webhooks, AI gateways, and device-quirk sync, blocking cloud metadata, link-local, multicast, unspecified, CGNAT, and private/loopback targets unless explicitly allowed, disabling implicit proxy traversal by default, stripping cross-origin auth headers on redirects, and requiring `https://` for remote device-quirk sync URLs.
- **RBAC, Archive Import & Sandbox Controls**: Restricted HTTP plugin archive imports from registering executable `script-runner` plugins (disk-only provisioning), elevated device file listing/download (`PermShellAccess`) and admin governance/driver trust/stdio MCP endpoints (`PermSystemAdmin`), constrained inline file downloads to a safe MIME allowlist with `nosniff` and `CSP: sandbox`, and enforced borrow-approval / `BUSY` lease checks and session ownership checks.
- **ATDP v1 Driver & Desktop/Web Sandbox Hardening**: Enforced strict ATDP external driver runtime allowlists (`node`, `python3`, `python`, `binary`), stripped host secrets from driver subprocess environments, added process-group isolation with bounded teardown, tightened Electron Desktop navigation/IPC origin checks (`0o600` config permissions, `will-attach-webview` block, permission guard, crash recovery), and narrowed Web Studio custom plugin sandbox URLs and capabilities.

### Reliability, Reporting & Edition Alignment
- **ATDP Driver Convergence & Runtime Resilience**: Unified external driver bindings onto `driver-bindings.json` with live disk reload, wired agent health monitors and clean teardown into runtime lifecycle, stabilized iOS Simulator sessions and WebRTC disconnect grace windows (5s), synchronized install-time ROM popup guards to prevent missed auto-dismiss telemetry, and added SQLite/PostgreSQL cascade deletes with ordered graceful shutdown draining.
- **4-Tier Quota Alignment & Standalone HTML Triage Reports**: Aligned `Personal` tier engineering suite execution with the published free guarantee while enforcing `Pro+` gates consistently across AI self-heal, `assertAI`, subflows, and multi-row data-driven imports; fixed standalone HTML triage report status badge classes and auto-expanded/filtered `ERROR` & `TIMEOUT` steps alongside `FAIL`.
- **Web Studio Stream Pool, Wave 6 Localization & Packaging**: Fixed concurrent `deviceStreamPool` ref-count and takeover leaks, eliminated remaining hardcoded Chinese strings in English mode, migrated remaining primary error banners to 3-tier `<DiagnosticErrorCard>`, added macOS `aerotest-ios-cmio` helper support to `install.sh` and `npx aerotest`, and aligned binary archive EULA & hardened Docker/Helm deployment defaults.

---

## v1.5.6

**Theme: Stability & HTML Report `ERROR`/`TIMEOUT` Convergence, AI Smoke Patrol Polling Hygiene, Helper EN Localization & Unified `<DiagnosticErrorCard>` Wave 5**

### Reliability & Reporting Accuracy
- **Stability Analytics & HTML Report Terminal-Status Convergence**: Updated stability analytics aggregation to classify `ERROR` and `TIMEOUT` alongside `FAILED` across overall, daily-trend, per-case, and per-device metrics (while keeping `CANCELLED`/`CANCELED` out of failure counts), and updated standalone HTML triage report badges so `ERROR` and `TIMEOUT` render with failure styling instead of neutral skip styling.
- **AI Smoke Patrol Polling Hygiene**: Replaced loop-local timers with a properly stopped ticker during AI smoke patrol polling and captured session lookup errors in the patrol summary instead of dropping them silently.

### Internationalization & Unified Diagnostic Experience
- **Helper & Store English Localization Parity**: Localized fallback error messages and status labels across video decoder fallback modes, WebView CDP connections, authentication store fallbacks, and client package preflight checks so English sessions emit zero hardcoded Chinese strings.
- **Unified 3-Tier `<DiagnosticErrorCard>` Rollout (Wave 5 Final)**: Upgraded the remaining authenticated operation error banners across iOS WDA Connect, AI Model Config, First-Run Onboarding, Upgrade Prompt, and License & Plan to `<DiagnosticErrorCard>` with raw error forwarding, module/device context, retry/dismiss actions, copyable diagnostics, and AI error diagnosis.

---

## v1.5.5

**Theme: Result Oracle `ERROR`/`TIMEOUT` Convergence, Patrol Graceful-Shutdown Guard & Unified `<DiagnosticErrorCard>` Wave 4**

### Reliability & Automation Accuracy
- **Result Oracle Terminal-Status Convergence**: Updated test run and test suite run verdict evaluators (and legacy backfill helpers shared by SQLite and PostgreSQL) to treat `ERROR` and `TIMEOUT` alongside `FAILED`, preventing runs that terminated abnormally after passing earlier steps from falsely reporting `passed`. Zero-step `ERROR`/`TIMEOUT` terminations remain `not_tested` with explicit status-specific reasons.
- **Scheduled Patrol Graceful-Shutdown Guard**: Converged in-flight patrol executions aborted during server shutdown or restart cleanly to `skipped` with an empty error, preventing spurious failure notifications and preserving the previous real `LastRunStatus` for accurate failure/recovery tracking.

### Unified Diagnostic Experience
- **Unified 3-Tier `<DiagnosticErrorCard>` Rollout (Wave 4)**: Upgraded the remaining authenticated raw error banners across Page Capture, UI Inspector, Updater & Diagnostics, Desktop Engine Console, Page & Element Library, Unified Run Details, and External Access Governance to `<DiagnosticErrorCard>` with raw error forwarding, module/device context, context-aware retry (`capture`/`save`, `check`/`diag`, `load`/`save`) and dismiss actions, copyable diagnostics, and AI error diagnosis. Also fixed retry clearing in External Access Governance on policy reload.

---

## v1.5.4

**Theme: Patrol Terminal-Status Convergence, Accurate iOS Preflight Probing, Full EN Diagnostic Guidance & Unified `<DiagnosticErrorCard>` Wave 3**

### Reliability & Hardware Diagnostics
- **Scheduled Patrol Terminal-Status Convergence**: Aligned scheduled patrol polling loops with all terminal run states (`PASSED`, `FAILED`, `ERROR`, `CANCELLED`, `CANCELED`, `TIMEOUT`) and propagated request cancellation context so cancelled or errored sub-runs never wait until the 20–30 minute timeout. Empty device-run dispatches now return immediately.
- **Accurate iOS First-Run Preflight Probing**: Fixed physical iOS preflight checks so failed control-status probes downgrade video/control readiness to `warn` and surface the underlying error and remediation guidance rather than showing a false green light from stale cached URLs.

### Internationalization & Unified Diagnostic Experience
- **Full English Diagnostic Localization**: Localized all 15 built-in hardware and connectivity diagnostic classification branches inside `<DiagnosticErrorCard>` (WebSocket proxy/Origin, WebCodecs HTTP fallback, empty UI tree / custom engines, screen stream encoding, HarmonyOS `.hap`/HDC, iOS Developer Mode / pairing / WDA, Android USB debugging, APK install codes, OEM ROM dialogs, offline/busy/approval states) so English sessions show zero hardcoded Chinese error text.
- **Unified 3-Tier `<DiagnosticErrorCard>` Rollout (Wave 3)**: Upgraded error banners across iOS Preflight Wizard, Environment Doctor, Bug Forensics Bundle, Device File Manager, 1-to-N Sync Group Panel, and AI Log Diagnostics with raw error forwarding, module/device context, retry/dismiss actions, copyable diagnostics, and AI error diagnosis.

---

## v1.5.3

**Theme: Recorder & Authoring Full English Parity, Unified 3-Tier `<DiagnosticErrorCard>` Wave 2 & Transfer Transport Hardening**

### Internationalization & Diagnostic Experience
- **Complete Recorder & Authoring English Parity**: Made recorder step summaries, swipe direction labels, touch/long-press/permission-dialog step builders, and starter script templates fully locale-aware (`zh` / `en`), eliminating leftover Chinese text in English authoring and recording sessions.
- **Unified 3-Tier `<DiagnosticErrorCard>` Rollout (Wave 2)**: Upgraded error banners across WebView Inspection, Scheduled Patrols, Live Recorder, Dual-Habitat Skills Library, and Alert Channels to unified 3-tier diagnostic cards with module/device context, retry/dismiss controls, copyable diagnostics, and AI error diagnosis.

### Reliability & Maintenance
- **Bounded Transfer Transport**: Replaced the default HTTP client fallback in the distributed agent file-transfer bridge with bounded dial, TLS handshake, response-header, and idle timeouts (while keeping streaming downloads uncapped for large packages).
- **Regression Coverage**: Added dedicated unit tests covering Wave 2 `<DiagnosticErrorCard>` retry/dismiss/EN zero-CJK guarantees, EN/ZH recorder helper parity, and agent transfer transport/cancellation resilience.

---

## v1.5.2

**Theme: Hardened 8-Pack Built-in `device-quirks` Safety Guards, Web Studio Modular API Architecture, Unified 3-Tier `<DiagnosticErrorCard>` & Expanded UI Test Coverage**

### Built-in `device-quirks` Safety & Platform Coverage
- **All 8 Official Platform & ROM Rule Packs Embedded**: Upgraded AeroTest's built-in offline `device-quirks` rule library from 5 to all **8 official packs**, adding Samsung One UI, Transsion HiOS/XOS, and Google Pixel / AOSP alongside Xiaomi HyperOS, Huawei HarmonyOS/EMUI & Honor MagicOS, OPPO/vivo/OnePlus/Realme, HarmonyOS NEXT, and iOS 17–26.
- **Anti-False-Tap Safety Guards (`excludeTitlePattern` & `caseInsensitive`)**: Added native Go runtime support and schema validation for `excludeTitlePattern` and `caseInsensitive` across rule loading, automated popup dismissal, and plugin creation templates — ensuring auto-tap matchers never misfire on payment, transfer, OAuth, or uninstall dialogs (guarded by a Go adversarial safety corpus and recall regression tests).
- **Strict Title Verification**: Enforced explicit title matching whenever a popup matcher declares `titlePattern` without resource-ID suffixes, eliminating install/uninstall dialog ambiguity on shared system packages.

### Web Studio Engineering, Error Diagnostics & Quality
- **Unified 3-Tier `<DiagnosticErrorCard>` Across Core Workspaces**: Upgraded top-level error banners across Automation Engineering, Enterprise Cloud Governance, Diagnostics Lab, Omni AI Workbench (Chat & Harness), and Visual Regression to unified 3-tier diagnostic cards with device context, 1-click retry/copy, and AI error diagnosis.
- **Modular Web Studio API Architecture & Expanded Regression Suite**: Decomposed the monolithic Web Studio API client into 8 cohesive domain modules with zero circular dependencies and 100% API compatibility, and added dedicated automated tests covering Enterprise Cloud RBAC/approvals/SSO/audit, Device File Manager drag-and-drop & dark-mode text preview, and 1-Click AI Page Capture.

---

## v1.5.1

**Theme: WebRTC Local Connectivity Hardening, Complete English Web Studio Parity, Unified Destructive Confirmation & Open-Source Trident Convergence**

### Connectivity, Stability & Self-Upgrade
- **WebRTC Loopback & Local ICE Hardening**: Configured loopback host candidate discovery and immediate `control` DataChannel flush in the pure-Go WebRTC bridge, eliminating intermittent local/VPN connection timeouts.
- **Self-Upgrade & Deployment Hygiene**: Removed defunct CN fallback mirrors from `aerotest upgrade`, aligned HA Docker Compose & Kubernetes Helm manifests with `ghcr.io/yingshuaichen/aerotest:v1.5.1`, and wired deployment manifests into automated version drift verification.

### Web Studio Internationalization, Safety & Accessibility
- **Complete English i18n Coverage**: Completed English localization across Remote Studio, all 7 right-hand panels (Controls, Apps, UI Inspector, WebView, Files, Automation, 1-to-N Sync), bottom debug dock, Enterprise Cloud management, Recorder drawer, AI model configuration, and built-in default profile labels.
- **Unified Confirmation, Drag-and-Drop & A11y Polish**: Routed all destructive actions (deleting cases, suites, projects, patrols, baselines, alert channels, MCP connectors, skills, members, media files, uninstalling apps, and clearing WebView storage) through the unified bilingual confirmation dialog with keyboard focus trap; added drag-and-drop upload zones to Device Files, Visual Baselines, and Page Element Library; refined dark-mode text preview contrast and keyboard navigation semantics.

### Open-Source Driver Trident Upgrade
- **Trident Engine Updates (`aero-ios@v0.3.3`, `aero-android@v0.3.2`, `aero-harmony@v0.3.2`)**: Added `push_file` MCP tool (24 tools total) and `input --ref/--snapshot` CLI parity to `aero-ios`, aligned `pull_file` Base64 response fields across all three platforms, unified iOS WebKit CDP command execution inside `aero-ios`, and added independent `AERO_IOS_*` / `AERO_ANDROID_*` environment variable aliases with full backward compatibility.

---

## v1.5.0

**Theme: AI Self-Healing Write-Back Closed Loop, AI Visual Semantic Assertion (`assertAI`), Per-Step Recorder Live Tryout, CSV/JSON Data-Driven Execution, 3-in-1 Lightweight HTML Triage Reports, Flaky Governance Dashboard, 1-Click Wireless Debug & iOS 5-Step Preflight Wizard**

### AI-Powered Automation Closed Loop
- **1-Click AI Self-Heal Write-Back to Case & Element Library**:
  - Whenever automated playback heals a drifted UI locator via semantic fallback or pure-Go image template matching, AeroTest now synthesizes a structured `HealedLocatorSuggestion` (resolved strategy, selector, semantic fingerprint, and cropped snapshot) directly inside the run timeline.
  - Click **Apply & Save to Assets** (`POST /api/v1/test-runs/{id}/steps/{order}/apply-heal`) to persist the healed locator back into both the test case step and the shared page/element library in one click — turning one-time healing into permanent asset hygiene.
- **AI Visual Semantic Assertion (`assertAI`)**:
  - Added the new `assertAI` step type across the authoring editor and live recorder. Describe expected visual or business state in plain language (with `${VAR}` variable interpolation), and AeroTest's multimodal vision verifier evaluates the live screenshot — degrading cleanly to deterministic text verification in offline environments.

### Recording, Data-Driven Regression & Quality Governance
- **Per-Step Live Tryout & Resume in the Recorder**:
  - Added `POST /api/v1/test-cases/ad-hoc-run` and inline per-step **Run Step** / **Resume from Here** controls inside the Recorder drawer so QA engineers can verify or debug any recorded step directly on the connected phone without saving or re-running from step 1.
- **CSV / JSON Data-Driven Parameterization**:
  - Test cases now persist structured `dataRows` across both SQLite and PostgreSQL with click + drag-and-drop CSV/JSON import and inline table editing (`${column}` references).
  - Playback schedules multiple data rows sequentially per device (and concurrently across distinct devices) with automatic credential scrubbing for sensitive columns (`password`, `token`, `secret`).
- **3-in-1 Lightweight HTML Triage Report & Flaky Governance Analytics**:
  - Export standalone single-file HTML triage reports (`GET /api/v1/test-runs/{id}/report.html`) featuring pure-Go JPEG thumbnails for passed steps, full-resolution lightbox screenshots for failed/healed steps, and automatically correlated 4xx/5xx network errors captured during the failure window.
  - Runs that recover on retry are automatically tagged `FLAKY` with retry counts, powering the new **Flaky Governance & Quality Trend** dashboard (`GET /api/v1/projects/{id}/analytics/stability`) with 7/14/30-day pass-rate charts, Top Flaky Cases, and per-device stability matrices.

### Hardware Ergonomics, Performance & Multi-Channel Ecosystem
- **1-Click Wireless Switch (Wi-Fi ADB / HDC) & iOS 5-Step Preflight Wizard**:
  - USB Android and HarmonyOS NEXT device cards now offer a 1-click **Wi-Fi** switch (`POST /api/v1/devices/{serial}/wireless`) so you can unplug the cable immediately after pairing.
  - iOS device cards add a 5-step traffic-light **Preflight Wizard** (`GET /api/v1/devices/{serial}/ios-preflight`) checking USB trust, Developer Mode, Developer Disk Image (DDI), RSD tunnel, and active control channel with one-click remediation.
- **Faster First Paint & Expanded Distribution Channels**:
  - Enabled route-level `React.lazy` code splitting in Web Studio, wired `AllowPDUGuard` enforcement into thermal protection, and added official **Homebrew Tap** (`brew install yingshuaichen/tap/aerotest`) and **Windows Scoop Bucket** (`scoop bucket add aerotest https://github.com/yingshuaichen/scoop-bucket`) alongside `npx` and `npmmirror`.
  - Upgraded the standalone open-source mobile driver engines (`aero-ios@v0.3.2`, `aero-harmony@v0.3.1`, `aero-android@v0.3.1`) with native `npx` packages, `npmmirror` CN sync, Homebrew/Scoop formulas, and 16 global & Chinese MCP client integrations (`--npx` portable mode).

---

## v1.4.3

**Theme: Four-Tier Edition Architecture (Personal / Pro / Team / Enterprise), Dual-Mode Ed25519 Licensing (Air-Gapped Offline & 35-Day Subscription Lease), System Auto-Locale Detection & Open-Source Mobile Driver Unification**

### Four-Tier Commercial Architecture & Dual-Mode Licensing
- **New `Pro` Tier & Zero-Rollback `Personal` Free Commitment**:
  - Introduced the individual **Pro** tier (1 node, up to 10 devices, 2 bound personal computers, 5 scheduled patrols, 2 alert channels, AI self-healing test diagnosis, one-click AI bug forensics bundles in UI & MCP, and natural-language Mock generation) alongside **Personal** (Free Forever, 1 node / 5 local USB devices), **Team** (LAN `0.0.0.0`, unlimited seats, 2 nodes / 15 devices base + capacity add-ons), and **Enterprise** (HA cluster, RBAC/SSO/approvals/audit, white-label embed, air-gapped offline delivery).
  - Every local Personal Free capability shipped in v1.3.x–v1.4.2 remains 100% free forever with zero data lockout upon license expiry.
- **Dual-Mode Ed25519 Licensing (`AERO1 v2`) & License Management UI**:
  - Supports both **100% Offline** mode (zero outbound HTTP requests, optional hardware-independent instance fingerprint binding, 14-day grace period) and opt-in **Online Subscription** mode (activation code exchange for a 35-day offline lease with automatic 7-day background refresh and self-serve remote machine unbinding).
  - Upgraded **Extensions → License & Plan** with a topbar tier indicator, dual-currency (`USD / CNY`) plan matrix, one-click 14-day Team trial, drag-and-drop `.lic` import, and direct links to the bilingual Pricing guide and Self-Serve Customer Portal.

### Global Localization, Auto-Locale & Driver Engine Unification
- **Automatic System Locale Detection & Full English UI Coverage**:
  - Web Studio, Desktop Client, and the VitePress documentation portal now automatically match your OS/browser language (`English` / `简体中文`) with one-click switching at any time, paired with refreshed Retina screenshots and new bilingual **Pricing** documentation pages (`/guide/pricing` & `/zh/guide/pricing`).
  - Added Linux AppStream desktop metadata for cleaner Linux desktop integration.
- **Unified Open-Source Mobile Driver Engines**:
  - Consolidated Android, iOS, and HarmonyOS NEXT low-level device drivers onto the standalone open-source driver releases (`aero-ios` v0.3.1, `aero-harmony` v0.3.0, `aero-android` v0.3.0) via thin adapters.

---

## v1.4.2

**Theme: macOS All-Version iOS 60fps Hardware H.264 Video + 48kHz Audio Mirroring (Native CoreMediaIO), Zero-WDA Plug-and-View Mirror Mode, Boundary Swipe & 2GB-RAM SpringBoard UI-Tree Anti-OOM Hardening**

### macOS All-Version iOS 60fps H.264 + 48kHz Audio Streaming (CoreMediaIO Engine 0)
- **Native Hardware 60fps H.264 + 48kHz Stereo Audio Capture**:
  - Shipped a zero-CGO universal macOS (`arm64` + `x86_64`) CoreMediaIO capture helper (`aerotest-ios-cmio`, automatically bundled with macOS Desktop installers, CLI archives, and `npx` darwin packages). Captures USB iPhone video and system audio directly through public macOS media frameworks and encodes zero-B-frame, ultra-low-latency 60fps H.264 via VideoToolbox alongside 48kHz stereo PCM audio — with zero encoding CPU/thermal overhead on the iPhone.
  - **All-Version Compatibility & Zero-WDA Plug-and-View Mirroring (`cmio-mirror`)**: Works across iOS 12–26 physical devices (including iOS 26.5). On devices without a touch runner installed yet, AeroTest seamlessly opens a zero-signing 60fps read-only video/audio mirror with live screenshots; when a touch runner is available, it automatically pairs CoreMediaIO 60fps A/V with low-latency touch control and UI hierarchy inspection.
  - **Automatic WebCodecs GPU Decoder Upgrade**: `AdaptiveVideoDecoderEngine` now automatically upgrades from MJPEG Canvas to `WebCodecs GPU` / `JMuxer MSE` as soon as H.264 frames arrive and falls back cleanly on JPEG streams.

### iOS Real-Device Touch, UI Tree & Connection Stability Hardening
- **Reliable Out-of-Bounds Swipes & Snappy Flick Timing**:
  - Added window-level `pointerup` / `pointercancel` listeners, automatic cancel-to-up promotion after drag travel, duplicate edge-move suppression, safe logical-point boundary clamping, and active flick duration clamping (`<= 280ms`), eliminating dropped or sluggish swipes when dragging past the phone frame border.
- **2GB-RAM SpringBoard UI-Tree Anti-OOM & USB Re-Enumeration Resilience**:
  - Routed SpringBoard UI hierarchy inspection to lightweight bounded accessibility snapshots to prevent Jetsam OOM kills on 2GB-RAM iPhones.
  - Added a 4-second USB Configuration 4↔5 transition grace window and idle `usbmuxd` connection reset to eliminate transient offline flickers and connection resets when starting or stopping CoreMediaIO streams.
  - Fixed a `lockdownd` `EscrowBag` edge case on `com.apple.afc` that caused premature EOF during pure-Go `.ipa` installation and iOS file browsing, and hardened `AeroTestAgentRunner`'s main RunLoop and ARC-safe event synthesis.

---

## v1.4.1

**Theme: Next-Gen Adaptive Multi-Engine iOS Control Architecture, Zero-Signing HarmonyOS NEXT Deep Optimizations (Persistent Daemon Control / Smart FPS / Foldable Geometry / File Browser / Multi-Module `.app` Install) & Automatic Port Conflict Shifting**

### Next-Gen Adaptive Multi-Engine iOS Control
- **Unified `IOSController` Capability Router & Zero-WDA `CompositeSession`**:
  - Delivered a tiered capability router that negotiates the fastest available control and streaming path per iOS device: pure-Go `axAuditDaemon` / `screenshotr` / `DVT`, iOS 27+ CoreDevice native screen & HID, zero-signing external HID touch bridge (`TCP` / `WebSocket` / `Serial` NDJSON v1), upgraded ATIA v2 agent (fast foreground UI hierarchy + priority discovery), and WDA fallback.
  - Wired end-to-end across `agentcore`, HTTP `/api/v1/devices/{serial}/ios/control`, `aerotest doctor` checks, and the Web Studio iOS control engine selector modal.
  - Paired with the MIT open-source ESP32-S3 zero-signing iOS HID hardware bridge firmware and guide in the public ecosystem repository.

### Zero-Signing HarmonyOS NEXT Deep Optimizations
- **Persistent `uitest start-daemon` TCP RPC Control & Fast UI Tree**:
  - Automatically probes and attaches a persistent `uitest start-daemon` channel over `hdc fport` for low-latency touch, key, clipboard UTF-8 text injection, and fast layout retrieval — enabling 16ms-coalesced real-time drag tracking with automatic zero-downtime fallback to stateless CLI commands, **100% zero-signing with no companion app required**.
- **True Quality Scaling, Smart FPS & Foldable Geometry Adaptation**:
  - Wired `540p / 720p / 1080p` aspect-preserving downscaling and tiered JPEG compression into HarmonyOS capture sessions, paired with a **Smart FPS scheduler** (2.5s high-FPS interaction bursts, idle down-clocking, and duplicate-frame skipping to cut bandwidth and device thermals).
  - Distinguished 90° rotation from foldable / tri-fold aspect-ratio changes so unfolding or folding updates `ScreenMeta` and touch coordinates with zero offset.
- **Full Engineering & Diagnostics Parity**:
  - Unlocked HarmonyOS device file browsing and bounded file downloads (up to 20 MiB) in the File Manager panel.
  - Added multi-module `.app` ZIP unpacking and atomic directory `bm install -p` for `.hap` + `.hsp` bundles, alongside tailored self-healing diagnostics for common HarmonyOS install error codes (`9568289`, `9568347`, `9568260`, `9568332`, `9568320`).
  - Added `RenderService` FPS / Jank / BigJank collection and consolidated 5 serial profiler shell calls into a single batched probe.
  - Added wireless HDC helpers, `hdc rport` reverse forwarding, automatic `hdc kill -r` recovery watchdog after consecutive poll failures, and ArkUI layout-wrapper semantic promotion in the automation recorder.

### Launch Ergonomics
- **Automatic Default Port Shifting**: When default port `8080` is already in use, `aerotest up` automatically shifts to the first free port in `8081..8099` and prints the exact reachable URL.

---

## v1.4.0

**Theme: Unified 5-Category Plugin Marketplace, `ATDP v1` External Device Driver Host Engine, Playback & Install `device-quirks` Popup Auto-Dismissal, Diagnostic/AI Plugin Lookup Loop & Official Plugin Authoring Guide**

### Open Plugin Ecosystem & `ATDP v1` Device Driver Engine
- **Unified 5-Category Plugin Center & Offline-First Marketplace**:
  - Reorganized **Extensions** navigation into two clear groups: **Ecosystem Core** (Plugin Center / Skill Library / MCP Gateway) and **Governance** (Alert Channels / Team Members / Enterprise Governance).
  - Unified the Plugin Center around **5 scenario categories** — **Device Drivers** (`device-driver`), **ROM Compatibility** (`rom-quirks`), **Diagnostics Panels** (`studio-panel`), **Automation Steps** (`automation-step`), and **Integrations** (`integration`) — backed by a **100% offline default marketplace catalog** (18 official MIT extensions) with live search, drag-and-drop `.atplugin` / `.zip` offline archive import, and the `aerotest plugin` CLI.
- **`ATDP v1` External Device Driver Host Engine & First 3 Open-Source Drivers**:
  - Shipped the **AeroTest Device Driver Protocol v1 (`ATDP v1`)** host runtime featuring a **dual-channel architecture** (Stdio NDJSON JSON-RPC 2.0 control plane + local loopback TCP socket raw binary media frames with zero Base64 overhead) and **per-capability partial takeover** (`discover`, `stream`, `control`, `install`, `ui-tree`, `logs`) so teams can onboard custom hardware or game engines without modifying core binaries.
  - Enforced **Tier C security and crash resilience**: external drivers require **Ed25519 signature verification or explicit SHA-256 operator authorization** before launch (with instant hash-drift blocking) and feature **automatic circuit-breaking after 3 consecutive crashes** that seamlessly falls back to AeroTest's built-in engine.
  - Published **3 working MIT reference drivers** — **`driver-android-mjpeg-fallback`** (stream fallback for legacy or H.264-restricted Android devices), **`driver-python-starter`** (~130-line zero-dependency full-capability template for automotive, POS, and IoT onboarding), and **`driver-unity-poco`** (game-engine TCP UI-tree adapter emitting standard `#E1..#En` refs) — alongside **zero-dependency Go, Python, and TypeScript Driver SDKs**.

### Real-Device Resilience & Diagnostic-to-Plugin Closed Loop
- **Automatic `device-quirks` Popup Dismissal During Playback & App Install**:
  - Before failing a step on element-lookup errors during automated playback, the runner now checks `device-quirks` rules to silently dismiss safe OEM/system dialogs and retry automatically — protected by a built-in **`warn_manual` safety gate** that halts auto-tapping on high-risk security prompts.
  - Wired a **non-blocking confirmation guard** into app installation flows to smooth out vendor install confirmation dialogs during batch deployments.
- **Proactive Diagnostic Plugin Lookup + AI Joint Lookup + 30-Second Plugin Creation**:
  - Site-wide 3-Tier Diagnostic Error Cards and 1-click AI Auto-Diagnosis now automatically query the marketplace and recommend matching drivers, ROM rule packs, or companion panels for black screens, empty UI trees, OEM popups, or bridge errors.
  - When no ready-made plugin matches yet, users get **1-click keyword marketplace search**, **1-click AI plugin-authoring prompt copy**, and **1-click prefilled manifest draft creation** to bootstrap a tailored extension in 30 seconds.

### Official Authoring Manual & Site-Wide Documentation Alignment
- **Bilingual Official Plugin Authoring Guide**: Launched the authoritative [Plugin Authoring Guide](/guide/plugin-authoring) covering the 4-step extension decision model, manifests across all 5 categories, 3-language `ATDP v1` driver walkthroughs, 3-tier trust verification, and offline packaging.
- **Site-Wide Docs & Protocol Alignment**: Calibrated MCP tool counts across all three safety profiles (`readonly` **14** / `standard` **35** / `full` **37**), local data & extension directory paths, and CLI/HTTP API references across the entire documentation site and READMEs.

---

## v1.3.1

**Theme: 6-Platform Native `npx` Binary Distribution, Actionable CLI Server-Not-Running Hints & Streamlined Onboarding Docs**

### Distribution & CLI Polish
- **Out-of-the-Box `npx aerotest up` Across All 6 Platforms**:
  - Published 6 native platform binary packages (`aerotest-darwin-arm64`, `aerotest-darwin-x64`, `aerotest-linux-x64`, `aerotest-linux-arm64`, `aerotest-win32-x64`, `aerotest-win32-arm64`) as `optionalDependencies` alongside `aerotest@1.3.1` and hot-synced all 7 packages to `npmmirror`, enabling fast CDN-backed `npx` launches worldwide and in China.
  - Added an **automatic SHA-256 verified download & local cache fallback** (`~/.aerotest/cache/`) so `npx` continues to work seamlessly even when `--omit=optional` is enabled.
- **Friendly CLI Guidance When Server Is Not Running**: Commands like `aerotest devices --json` now emit structured `"code": "SERVER_NOT_RUNNING"` with an actionable `"hint"` (and a clear stderr hint in text mode) reminding users to start `aerotest up` or AeroTest Desktop first.
- **Streamlined Website & README Onboarding Flow**: Reordered the homepage and bilingual READMEs to guide new users through **30-Second Install & Launch** before **60-Second Mobile MCP Setup**, added 1-click copy buttons to homepage command cards, and synchronized all site-wide version references to `v1.3.1`.

---

## v1.3.0

**Theme: Major Edition Entitlement Upgrade, Enhanced Native iOS & File Manager, 10 Official MIT Plugins, 12 Dual-Habitat Skills & 5 Device-Quirks Rule Packs**

### Key Highlights & Capabilities
- **Major Edition Entitlement Upgrade**:
  - **`Personal` (Free Forever)**: Online physical device limit raised to **5 devices**, with **Test Suites and multi-device parallel execution permanently unlocked** so individual developers and QA engineers can run multi-device regression suites out of the box.
  - **`Team`**: Upgraded to support up to **2 nodes** (e.g., a primary host plus 1 heterogeneous secondary node such as a Mac hosting iOS devices) and up to **15 concurrent online devices**. Scheduled patrols, alert notifications, LAN collaboration, and team sharing continue to be unlocked in `Team` and above.
- **Native iOS & Simulator Enhancements, Device File Manager & Seamless Multi-Tab Stream Pooling**:
  - Strengthened native iOS 17–26 device session handling and iOS Simulator support for higher reliability and smoother responsiveness.
  - Added a built-in **Device File Manager & Transfer Panel** to browse, upload, and download device files directly inside the console.
  - Introduced **multi-tab seamless stream pooling**, smooth multi-viewer control arbitration, and low-latency rendering hardening so multiple browser tabs or teammates viewing the same device stay fluid without stream contention.
- **Open-Source Device Compatibility Rules (5 `device-quirks` Packs) & Hot-Reload Engine**:
  - Published 5 declarative compatibility rule packs in the public repository covering Xiaomi, Huawei/Honor, OPPO/vivo, HarmonyOS NEXT, and iOS 17–26.
  - Loaded **100% offline by default** on the server, with live local override support under `<dataDir>/quirks/` and optional safe on-demand sync to adapt quickly to OEM ROM and OS quirks.
- **10 Official Open-Source Plugins + Automatic `<dataDir>/plugins` Discovery**:
  - Expanded the official zero-build, dual-theme MIT plugin suite to **10 plugins**: **6 compatibility repair & audit plugins** (`rom-compat-doctor`, `popup-guard`, `foldable-dpi-guard`, `ios-harmony-bridge-helper`, `deeplink-scheme-runner`, `perf-thermal-guard`), **3 quality & network diagnostics plugins** (`i18n-inspector`, `a11y-touch-auditor`, `api-error-radar`), and **1 ecosystem rule collector** (`device-quirk-collector`).
  - Added native server support for `ui-panel` and `hybrid` plugin protocols alongside automatic directory scanning of `<dataDir>/plugins/` (default `~/.aerotest/data/plugins/`) for drop-in extensibility.
- **12 Official Dual-Habitat `SKILL.md` Workflows for Real-Device Compatibility & Triage**:
  - Shipped **12** MIT Dual-Habitat `SKILL.md` workflows covering **1 external coding-agent master skill** (`aerotest-cli-mcp`), **5 real-device compatibility & OS adaptation skills** (OEM ROM install & multi-layer permission popups, HarmonyOS NEXT migration audits, iOS 17–26 safe-area/permission/keyboard checklists, foldable & large-font scaling patrols, and `FLAG_SECURE` black-screen payment UI-tree verification), **4 release patrol & fault walkthrough skills** (multi-persona patrol, first-screen popup cleanup, weak-net & 502 resilience, and redacted env-switch login), and **2 forensics & 1-to-N CI regression triage skills** (joint crash-stack & API root-cause attribution and 3-in-1 1-to-N regression triage).
- **60-Second Mobile MCP Onboarding & 100% Offline Zero-Telemetry Pledge**:
  - Added a **60-second real-device MCP setup guide** on the homepage and docs for AI coding assistants (Cursor, Claude Code, Antigravity).
  - Published a transparent **100% offline, zero-telemetry, zero-silent-egress** security commitment with self-verification steps for air-gapped and privacy-sensitive environments.

---

## v1.2.1

**Theme: Project Page & Multi-Mode Element Library, Element-First Recorder Reuse, Global Font Size & Real-Device QA Polish**

> Supersedes `v1.2.0` — bundles all 28 real-device QA stability fixes and UX upgrades since `v1.1.0` together with `v1.2.1`'s new Page & Multi-Mode Element Library and Global Font Size capabilities.

### New Features
- **Project → Page Library → Multi-Mode Element Library**:
  - **Manual & One-Click AI Page Capture**: Organize reusable UI pages manually (create, edit, mark common pages, and safely delete pages by moving elements into **Ungrouped** without data loss) or capture an entire live screen in one click — automatically saving a page cover, filtering interactive elements, cropping element thumbnails, generating semantic names via AI (with zero-config heuristic fallback), previewing deduplication (`New / Existing / Update`), and batch-saving into the project.
  - **Multi-Mode Element Persistence & Execution**: Save elements as Structured Locators (`id` / `accessibilityId` / `text` / `xpath`), **Pure-Go Cropped Element Snapshot Image Matching** (`image_only`, zero CGo/OpenCV dependency), or **Dual-Mode Resilience** (`locator_first` with automatic cropped-snapshot image fallback before invoking the AI healer).
- **Automation Recorder Element-Library-First Reuse**: Automatically matches recorded taps and inputs against the active project's Element Library first (displaying a reuse badge inline), crops snapshots for unmatched new elements, and offers one-click batch-saving of newly captured elements into the Page Library when saving a test case.
- **Global Font Size Setting**: Added 3 global typography presets in the top bar — **Compact (`92%`)**, **Standard (`100%`)**, and **Large (`112%`)** — persisted locally without affecting remote-control canvas touch coordinates or split-pane layout ratios.

### Studio, UX & Stability Upgrades (since v1.1.0)
- **Simplified Chinese Default & Light/Dark Theme Polish**: Fresh startups now default to Simplified Chinese with a 1-click EN/ZH toggle in the top-right header, paired with refined Light/Dark contrast and readability across the console.
- **Upgraded Live Automation Recorder**: Expanded coverage to 15+ event types with **automatic app-launch detection**, **continuous text-input aggregation**, **drag-and-drop step reordering**, and **full assertion event recording**.
- **Live 60fps Device Canvas Linked in Test Studio**: The right-hand pane of the 4-Stage Test Engineering Studio stays linked to a live 60fps real-device screen for true WYSIWYG authoring, recording, and breakpoint debugging.
- **Persistent Screen Recording & Media History Library**: Capture screenshots and screen recordings directly from the remote-control canvas with automatic persistence under `~/.aerotest/` (or Docker `/data` volume), browsable history, and 1-click download/sharing.
- **Auto-Open Browser on `aerotest up` & 28 Real-Device QA Fixes**: Automatically opens your default browser once the local server is ready (pass `--no-open` in headless or CI environments), along with 28 real-device stability, streaming, and workflow fixes.

---

## v1.1.0

**Theme: Native Desktop App Distribution, `npx` Zero-Install, English-First i18n & Remote-Control UX Polish**

### New Features & Distribution
- **Native Desktop App Installers (macOS / Windows / Linux)**: Official signed-ready desktop bundles for macOS Apple Silicon (`AeroTest-Desktop-1.1.0-mac-arm64.dmg` / `.zip`), macOS Intel (`AeroTest-Desktop-1.1.0-mac-x64.dmg` / `.zip`), Windows x64 (`AeroTest-Desktop-1.1.0-win-x64.exe` / `.zip`), and Linux (`AeroTest-Desktop-1.1.0-linux-x86_64.AppImage` / `AeroTest-Desktop-1.1.0-linux-amd64.deb`).
- **6-Platform Single-File Binaries & `npx aerotest up`**: Unified versioned release archives (`aerotest-v1.1.0-{darwin,linux,windows}-{arm64,amd64}`) with `SHA256SUMS.txt`, plus official npm package `aerotest@1.1.0` for zero-install startup (`npx aerotest up` and `npx --registry=https://registry.npmmirror.com aerotest up`).
- **English-First UI with 1-Click Chinese Toggle**: Defaults to English on fresh startup for global teams, with a 1-click switch to Simplified Chinese in the top-right header.
- **In-Canvas Remote-Control Anomaly Guidance**: Detects stream stalls, unauthorized USB debugging, WDA/HDC disconnects, and secure-screen conditions directly inside the remote-control canvas and displays step-by-step recovery guidance.
- **Multi-Device Wall 2 / 3 / 4-Column Switching**: Added 1-click 2-column, 3-column, and 4-column density controls on the adaptive multi-device live wall so teams can inspect any number of physical phones comfortably across laptop and ultrawide screens.

### Fixes & Installer Improvements
- **Installer Script Alignment**: Updated `scripts/install.sh` and `scripts/install.ps1` to resolve the latest GitHub Release tag automatically, verify against authoritative `SHA256SUMS.txt`, and guarantee the unified `aerotest` CLI entry point.

---

## v1.0.1

**Theme: Production Reliability Hardening, Zero-Config AI Onboarding & Workbench Polish**

### New Features & Experience Upgrades
- **Progressive `1 → 2 → 3` Tri-Pane Workbench**: Starts in a clean, centered AI prompt view and smoothly expands into a 60fps device canvas and 3rd-column inspector/plugin slot on demand. Includes centered drag handles, double-click equal-split reset, edge-docked panel minimize, pop-out secondary window, and 1-click toggle between **AI Workbench Mode** and **Classic Mode**.
- **Built-In Free Fallback Model & First-Run Onboarding**: Start driving devices in natural language and using 1-click AI auto-diagnosis right after `aerotest up` without configuring an API key first, while retaining instant BYOK and on-prem `Ollama / vLLM` switching.
- **Site-Wide 3-Tier Error Cards & 1-Click AI Auto-Diagnosis**: Unified error experience across the entire platform — plain-language explanation & guidance, collapsible sanitized raw stack with 1-click copy, and 1-click AI root-cause diagnosis.
- **1-Click Health Check & Atomic Self-Update**: Added `aerotest doctor` (with `--json`) for full-stack host/device diagnostics and `aerotest upgrade` for SHA-256 verified, mirror-accelerated atomic in-place upgrades.
- **Built-In 14-Day Team Free Trial**: Activate a 14-day `Team` trial directly inside the UI to evaluate LAN multi-user sharing and the complete 4-Stage Studio.
- **Minimal Handle-Based Control & Popup Drift Guard**: Assigns compact numeric handles (`#E1`, `#E2`) to live UI trees and verifies `snapshotId` consistency before every tap so surprise ads or OS dialogs are intercepted before causing misclicks.
- **Unlimited Adaptive Multi-Device Live Wall & 1-to-N Sync**: Lifts fixed 2×2 grid limits to monitor arbitrary device counts with semantic 1-to-N control and red-pulse anomaly alerts on crashes or `5xx` errors.

### Stability & Hardening
- **1:1 Simulated Interactive Overlay for `FLAG_SECURE` Black Screens**: Automatically detects protected password/payment windows on Android and renders a clickable 1:1 transparent overlay (toggleable in settings).
- **Disconnect Debounce, Single-Device Self-Healing & Frontend Black-Screen Watchdog**: Silently absorbs brief USB jitter, recovers stalled single-device services without affecting sibling devices, and automatically revives suspended browser decoders with fresh IDR keyframes.
- **Automatic Plain-HTTP LAN Stream Fallback**: Automatically switches to a compatible streaming decoder on non-HTTPS LAN origins while unlocking full WebCodecs 60fps hardware decoding over HTTPS.
- **HarmonyOS NEXT Enhancements**: Hardened `hdc` discovery, ArkWeb WebView CDP inspection, transparent remote HDC tunnels, and latest-frame-first queue management.
- **3-State Release Gate Hardening**: Strictly separates `Pass / Fail / Untested` with automatic zero-traffic and all-skipped guards to eliminate false-green CI runs.

---

## v1.0.0 (Initial Unified Release)

**Theme: Single-Binary Multi-Platform Engine, AI-Native Workbench & Open Ecosystem**

### Core Capabilities
- **Unified Single-File Binary**: Native builds for macOS, Linux, and Windows (`arm64` / `amd64`) with zero external runtime dependencies, embedded local storage, and seamless Enterprise scaling to PostgreSQL + Redis HA clusters.
- **Unified Android, iOS & HarmonyOS NEXT Coverage**: Sub-40ms 60fps remote control, batch installs (`.apk` / `.ipa` / `.hap`), transparent remote device tunnels (`aerotest connect`), and macOS 1-click managed iOS WDA launch.
- **4-State Device Mutex Lock & Human Takeover**: Full `IDLE` / `AI_DRIVING` / `WAITING_HUMAN` / `HUMAN_MANUAL` state machine with seamless human intervention for OTPs, CAPTCHAs, and biometrics.
- **4-Stage Test Engineering Studio & CI Gates**: Visual + declarative YAML editing, manual + AI dual-track assertions, step disable & "Run From Here", pure-Go visual regression (`assertVisual`), Cron patrols, multi-channel ChatOps alerts (Feishu, DingTalk, WeCom, Slack, Webhook), and JUnit XML reporting.
- **Deep Diagnostics Lab**: Real-time performance curves (CPU, memory, FPS, battery temperature), zero-proxy network capture with natural-language Mock, network throttling, and 1-click sanitized forensics bundle export.
- **Open Plugin & Dual-Habitat Skill Ecosystem (MIT)**: TypeScript sandbox plugin SDK (`aerotest-plugin-v1`), Streamable HTTP & stdio MCP Server (12/32/34 tools across 3 permission profiles), dual-habitat `SKILL.md` installer (Cursor, Claude Code, Codex, Trae, Antigravity), and full-app/frameless system embedding.
- **Editions & Enterprise Security**: Single-binary in-place `Personal` / `Team` / `Enterprise` unlocking via offline Ed25519 `AERO1` licenses, 5-tier RBAC, pure-Go `/wd/hub` W3C WebDriver gateway, and `≥ 42°C` thermal battery protection.
