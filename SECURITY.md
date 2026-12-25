# Security & Privacy Policy

AeroTest is engineered for **100% local, zero-telemetry real-device verification** across Android, iOS, and HarmonyOS NEXT. This document describes supported versions, private vulnerability reporting, packet-capture verification of our offline guarantee, supply-chain hardening, and the 3rd-pane plugin sandbox security model.

---

## Supported Versions

Security fixes and advisory updates are actively maintained for the current minor release line:

| Version | Security Support | Notes |
| :--- | :---: | :--- |
| **`v1.5.x`** | Supported | Active security fixes for ecosystem assets and pre-built releases |
| `<= v1.4.x` | Unsupported | Upgrade to the latest `v1.5.x` release via `aerotest upgrade` or [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases) |

---

## Reporting a Vulnerability

**Please do NOT disclose unpatched security vulnerabilities in public GitHub Issues or Pull Requests.**

Report vulnerabilities privately through either of the following channels:

1. **GitHub Security Advisories (Preferred)**: Open a private draft advisory at [github.com/yingshuaichen/aerotest/security/advisories/new](https://github.com/yingshuaichen/aerotest/security/advisories/new).
2. **Direct Email**: Send details to **yingshuai.chen@gmail.com** with subject prefix `[AeroTest Security]`.

### What to Include

- Affected component and version (e.g., `aerotest v1.3.0`, `scripts/install.sh`, `plugins/<id>`, `sdk/plugin-client.ts`, or `device-quirks/<pack>.json`).
- Step-by-step reproduction instructions or minimal proof of concept.
- Potential security impact and any suggested remediation.

### Response SLA

- **Initial acknowledgment**: Within **48 hours**.
- **Triage & severity confirmation**: Within **5 business days**.
- **Remediation & coordinated disclosure**: Patches are prioritized by severity and coordinated with the reporter (typically within **30–90 days** before public advisory publication).

### Scope

AeroTest follows a **Core-Closed, Ecosystem-Open** distribution model (see [`LICENSE`](./LICENSE)):

| Asset Scope | License | Remediation Path |
| :--- | :--- | :--- |
| **Open Ecosystem Repository** (`sdk/`, `plugins/`, `skills/`, `device-quirks/`, `scripts/`, `examples/`, `docs-site/`) | MIT | Patched directly in `yingshuaichen/aerotest` with automated regression tests (`npm test`). |
| **Pre-built Core Binaries, Desktop Apps & Container Images** (`aerotest`, `aerotest-server`, `aerotest-agent`, Desktop `.dmg`/`.exe`/`.AppImage`/`.deb`, `ghcr.io/yingshuaichen/aerotest`) | Proprietary Binary EULA | Patched in official GitHub Releases with updated `SHA256SUMS.txt` and security advisory notes. |

Good-faith security research and responsible disclosure are welcome across both scopes. Please do not redistribute modified core binaries or tamper with Ed25519 offline license verification.

---

## Verifying the Offline / Zero-Telemetry Guarantee

AeroTest stores all test cases, UI snapshots, run histories, and recordings locally under `~/.aerotest/` (embedded SQLite) and makes **zero background outbound internet requests** by default. No device serials, package names, screenshots, UI hierarchies, captured traffic, or usage analytics are collected or uploaded.

Security and network engineers can independently verify this guarantee with packet capture while running `aerotest up --no-open` with external LLM and update checks disabled:

### 1. Capture Non-Loopback Outbound Connections (`tcpdump`)

**macOS** (replace `en0` with your active uplink interface from `route get default`):

```bash
sudo tcpdump -i en0 -n \
  'not net 127.0.0.0/8 and not host ::1 and (tcp[tcpflags] & tcp-syn != 0 or udp port 53)'
```

**Linux** (monitors external DNS lookups and outbound TCP SYN handshakes across non-loopback interfaces):

```bash
sudo tcpdump -i any -n \
  'not net 127.0.0.0/8 and not host ::1 and not net 10.0.0.0/8 and not net 192.168.0.0/16 and (tcp[tcpflags] & tcp-syn != 0 or udp port 53)'
```

**Air-Gapped Container Smoke Check (Linux)**:

```bash
docker run --rm --network=none \
  -v aerotest-airgap:/data \
  ghcr.io/yingshuaichen/aerotest:v1.3.0 --help
```

### 2. Wireshark Display Filter

When auditing in Wireshark, apply the following display filter to isolate any non-loopback DNS, TLS ClientHello, or outbound TCP SYN packets:

```text
!(ip.addr == 127.0.0.0/8) && !(ipv6.addr == ::1) && (tcp.flags.syn == 1 || dns || tls.handshake.type == 1)
```

During normal local operation (device discovery, 60fps streaming, UI-tree inspection, recording/playback, local skills, and sandboxed plugins), **zero outbound packets** are emitted.

### Explicit List of Opt-In Outbound Features

Outbound network traffic occurs **only** when an operator explicitly invokes one of these opt-in capabilities:

1. **BYOK External LLM API** (OpenAI, DeepSeek, Qwen, Gemini, or custom HTTPS gateway): Contacted only when you configure a remote provider and run an AI Workbench / self-healing action. For **100% air-gapped AI**, point AeroTest at a local `Ollama` or `vLLM` server on `127.0.0.1` or your private intranet.
2. **Optional Built-In Free Fallback AI Quota**: Contacted only if you trigger an AI action without configuring your own local or BYOK model.
3. **Manual Self-Upgrade (`aerotest upgrade`) / Update Check**: Contacted only when explicitly invoked by the operator.
4. **Optional On-Demand Device Quirks Sync**: `POST /api/v1/quirks/reload` only fetches an external rule pack when you explicitly pass `{"syncUrl":"https://..."}`. By default it strictly loads built-in rules plus local `~/.aerotest/quirks/*.json`.

---

## Supply-Chain & Installer Security

### Authoritative `SHA256SUMS.txt` Verification

Every official GitHub Release publishes a `SHA256SUMS.txt` manifest covering all 6-platform single-file archives and native Desktop installers. Both [`scripts/install.sh`](./scripts/install.sh) and [`scripts/install.ps1`](./scripts/install.ps1):

- Compute the downloaded archive's SHA-256 digest and reject mismatches before extraction or binary replacement.
- Support strict offline/out-of-band pinning via `AEROTEST_EXPECTED_SHA256=<64-hex-sha256>`.
- Extract archives defensively (`tar --no-same-owner --no-same-permissions` when supported) and validate repository, semver tag, and `https://` URL inputs before executing requests.

### Why `AEROTEST_ALLOW_MIRROR_CHECKSUM=0` Is Enforced by Default

In regions with slow GitHub connectivity, the installers may download large binary archives from an accelerated mirror (`AEROTEST_CN_MIRROR` or `AEROTEST_MIRROR`). However, **the integrity anchor (`SHA256SUMS.txt`) is NEVER fetched from a mirror by default** (`AEROTEST_ALLOW_MIRROR_CHECKSUM=0`):

- **Trust Boundary**: If both the binary archive and its checksum file came from the same untrusted mirror, a compromised mirror could forge both simultaneously.
- **Recommended Air-Gap / Restricted-Network Pattern**: Pin the expected digest from an authoritative source via `AEROTEST_EXPECTED_SHA256=<64-hex-sha256>` rather than opting in to `AEROTEST_ALLOW_MIRROR_CHECKSUM=1`.

### HTTPS TLS 1.2+ Enforcement

- **`scripts/install.sh`**: Enforces `curl --proto '=https' --tlsv1.2` on every download and probe, blocking plaintext HTTP downgrades and deprecated TLS 1.0/1.1 handshakes.
- **`scripts/install.ps1`**: Bitwise-ORs `[Net.SecurityProtocolType]::Tls12` (`-bor`) into `SecurityProtocol`, ensuring TLS 1.2+ without disabling OS-negotiated TLS 1.3.

### macOS & Windows Code-Signing & Verification Note

Always verify downloaded Desktop installers and archives against the official GitHub Release `SHA256SUMS.txt` before execution:

```bash
# macOS / Linux
shasum -a 256 AeroTest-Desktop-1.3.0-mac-arm64.dmg
```

```powershell
# Windows (PowerShell)
Get-FileHash -Algorithm SHA256 .\AeroTest-Desktop-1.3.0-win-x64.exe
```

If macOS Gatekeeper or Windows SmartScreen displays an unidentified-developer prompt on a freshly published or community-mirrored installer before platform notarization / EV reputation propagates, **verify the SHA-256 hash matches the authoritative `SHA256SUMS.txt` on `github.com/yingshuaichen/aerotest/releases` first** before approving execution.

---

## Plugin Sandbox Security Model

3rd-pane UI plugins in [`plugins/`](./plugins/) operate under defense-in-depth constraints enforced by both the AeroTest Studio host and the automated test suite (`tests/plugins.test.mjs`, `tests/sdk.test.mjs`):

1. **Zero-CDN Offline Execution**: Plugins run inside a restricted `iframe` (`sandbox="allow-scripts"`) and must not load external `<script src="https://...">` or `<link href="https://...">` assets. All CSS, inline monochrome SVG icons, and logic stay self-contained so plugins function in air-gapped labs without external tracking or supply-chain drift.
2. **Strict `postMessage` Source & Origin Locking**: Both [`sdk/plugin-client.ts`](./sdk/plugin-client.ts) and inline plugins enforce `event.source === window.parent` on every incoming message and lock `lockedOrigin` from the first legitimate `aerotest:plugin:init` handshake (or strictly enforce an explicit `targetOrigin`, rejecting mismatches and opaque `"null"` origins). Subsequent outbound messages target the locked origin rather than `"*"`.
3. **Least-Privilege Manifest Permissions**: Every `plugin.json` declares only the minimum host capabilities required from: `device:read`, `ui-tree:read`, `screenshot:read`, `device:act`, `network:read`, `clipboard:write`, `storage:plugin`. Any undeclared RPC call is rejected by the host with `PERMISSION_DENIED`.
4. **DOM XSS Prevention**: Untrusted device, UI-tree, storage, and captured network fields (`node.text`, `node.bounds`, `route.status`, URLs, package names, headers) must be rendered via `document.createElement` + `textContent` / `createTextNode` — never interpolated into `innerHTML` or `outerHTML`.
5. **POSIX Double-Layer Shell Quoting for Copied CLI Commands**: Plugins that generate copyable commands (`adb shell am start ...`, `hdc ...`, `curl ...`) must reject control characters/newlines, allowlist safe verbs/HTTP methods, and apply POSIX single-quote escaping (`'` → `'\''`). For `adb shell`, plugins must apply **double-layer POSIX quoting** (quoting once for the remote Android `/system/bin/sh` and once for the local host shell) so metacharacters like `&`, `;`, `` ` ``, and `$(...)` remain literal data and cannot inject shell commands.
6. **Credential & Token Hygiene Across Ecosystem Assets**:
   - Dual-Habitat `SKILL.md` parameters marked `secret: true` are redacted (`***REDACTED***`) by the host and must never be interpolated into step `name:` fields.
   - Embedded views (`examples/iframe-dual-mode-embed.html`) must use short-lived scoped `embedToken` values (`at_emb_...`), mask tokens in UI previews, and set `referrerpolicy="no-referrer"`.
