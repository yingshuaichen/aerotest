# Editions & Enterprise HA

AeroTest v1.4.0 uses a transparent **Core-Closed, Ecosystem-Open** architecture: **one unified `aerotest` binary** ships all tiers (`Personal`, `Team`, and `Enterprise`) and upgrades in place via offline licenses — no reinstallation or data migration required. All surrounding ecosystem packages — the **18-item official plugin marketplace** (3 `ATDP v1` device drivers + 5 `device-quirks` ROM rule packs + 10 zero-build sandbox panels), **Go / Python / TypeScript driver SDKs**, **TypeScript Panel Plugin SDK**, **12 Dual-Habitat `SKILL.md` workflows**, and CI/embed examples — are MIT open source at [`yingshuaichen/aerotest`](https://github.com/yingshuaichen/aerotest).

---

## 1. Personal vs. Team vs. Enterprise

| Capability | `Personal` *(Free Forever)* | `Team` *(LAN Collaboration)* | `Enterprise` *(Multi-Site HA)* |
| :--- | :--- | :--- | :--- |
| **Activation** | Free forever + **built-in 1-click 14-day Team trial** | Offline license in-place upgrade | Offline cluster license in-place upgrade |
| **Data Storage** | Built-in zero-config single-file **SQLite** (`~/.aerotest/`) | Built-in zero-config single-file **SQLite** (`~/.aerotest/`, or Docker `/data` volume) | **PostgreSQL + Redis** HA external storage |
| **Access & Device Quota** | Localhost (`127.0.0.1`) only · up to **5** local USB devices | LAN team collaboration · **unlimited team member accounts** (instant session revocation on disable & `aerotest auth reset-password` CLI emergency reset) · up to **2 nodes** (e.g., host + 1 Mac worker for iOS) · up to **15** online devices total | Unlimited distributed `aerotest-agent` node clusters · PostgreSQL + Redis HA · Kubernetes |
| **AI, CLI & MCP** | Full AI Omni-Workbench (free fallback + BYOK) · local `aerotest --json` CLI & MCP | Shared team models · team Dual-Habitat Skill library · LAN CLI/MCP | Private LLM gateway (`vLLM`/`Ollama`) · **5-tier RBAC / SSO** · immutable audit logs |
| **Test Engineering** | Full recording, page & multi-modal element library, single/multi-device concurrent playback & test suite execution | Unlocks Cron scheduled patrols, alerts/advanced notifications, 3-state gates (`passed / failed / not_tested`), media & report share links | Multi-workspace isolation · cross-host matrix sharding · pure-Go W3C WebDriver gateway |
| **Embed & Hardware Safety** | `aerotest doctor` · protected-screen interactive overlay (intranet embed & share links require `Team`+) | Intranet full-site & chromeless dual-mode embed · team share links · battery thermal patrol auto-pause | White-label seamless embed · **smart-PDU physical power cutoff watchdog** · OIDC/LDAP SSO & dynamic blind watermarks |

---

## 2. Zero-Config Local Storage & Enterprise HA

- **Zero-Config Embedded SQLite**: Both `Personal` and `Team` control nodes embed a single-file **SQLite** database with zero configuration. All test cases, suites, run histories, screenshots/recordings, and settings are stored locally under **`~/.aerotest/`** (data root `~/.aerotest/data`, or `/data` for Docker) — no external database setup required. `Team` supports **unlimited team member accounts** under **Extensions → Team Members** (disabling an account revokes active sessions immediately, and `aerotest auth reset-password` handles emergency local password resets) plus 1 remote `aerotest-agent` worker node (up to 2 nodes total, e.g., a Linux host + 1 Mac worker for iOS devices, up to 15 online devices total). Pass `--data-dir <dir>` to `aerotest-agent` on worker nodes to share external `ATDP v1` drivers and trust state.
- **Multi-Host Agent Hub**: Distribute USB device racks across Linux and Mac mini hosts (avoiding USB controller limits) connected over outbound WebSockets to stateless HA control planes backed by PostgreSQL and Redis.
- **Air-Gapped & Offline Ready**: Zero external phone-home dependencies; validated via signed **Ed25519 offline `AERO1` license** files and compatible with intranet `vLLM` / `Ollama` LLM gateways.
- **Zero-Disruption W3C WebDriver Transition**: Point existing Python/Java/JS W3C WebDriver test suites at `https://<aerotest-cluster>/wd/hub` while gradually adopting AeroTest's AI Omni-Workbench and 4-stage YAML CI gates.
- **7×24 Hardware Protection**: Combines real-time battery thermal telemetry (`≥ 42°C`) with automated smart-PDU port power cutoff webhooks to prevent battery swelling in unattended labs.

---

## Request a Team / Enterprise License or POC

- **Instant Trial**: Click **Start 14-Day Team Trial** directly inside AeroTest v1.4.0.
- **Commercial Contact**: Email [yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com) with your approximate device count, deployment topology (LAN / on-prem / air-gapped), and target platforms.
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
