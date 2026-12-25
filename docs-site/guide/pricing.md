# Pricing & Plans

AeroTest ships all four editions inside **one unified single-file binary**. Start with `Personal` for free forever, evaluate `Team` in one click with the built-in **14-day local trial**, or upgrade in place with either a pure-offline Ed25519 `AERO1` key or an opt-in online subscription code (`AERO-SUB-...`) — zero reinstallation and zero data migration.

---

## 4-Tier Overview & Pricing

| Dimension | `Personal` *(Free Forever)* | `Pro` *(Personal Pro)* | `Team` *(Agile Team)* | `Enterprise` *(Enterprise HA)* |
| :--- | :--- | :--- | :--- | :--- |
| **Global Pricing** | **$0 Free Forever** (+ 14-day Team trial) | **$19/mo** or **$180/yr** | **$79/mo** or **$790/yr** | **$499/mo+** or **$4,990/yr+** |
| **China Domestic Pricing** | **¥0 Free Forever** (+ 14-day Team trial) | **¥49/mo** or **¥499/yr** | **¥399/mo** or **¥3,999/yr** | **¥29,800/yr+** (Standard 5 nodes / 50 devices)<br />**¥68,000–¥150,000+/yr** (HA Cluster)<br />**¥98,000–¥280,000** (OEM Appliance) |
| **Network Access & Seats** | Local loopback (`127.0.0.1`) | Local loopback (`127.0.0.1`) | LAN (`0.0.0.0`) · **Unlimited Seats** | Multi-region / Private VPC / Air-Gapped · **Unlimited Seats** |
| **Nodes & Devices Quota** | **1 node** · **5 USB devices** | **1 node** · **10 devices** | **2 nodes / 15 devices** base *(expandable)* | **Unlimited** distributed cluster *(5 nodes / 50 devices standard entry)* |
| **Machine Activations** | No activation required | Up to **2 personal computers** (`maxActivations = 2`) | **1 LAN server instance** (`maxActivations = 1`) | Unbound HA cluster key or hardware-bound OEM appliance key |
| **Scheduled Patrols & Alerts** | Manual execution | Up to **5** patrols · **2** alert channels | **Unlimited** patrols & alert channels | **Unlimited** patrols, alert channels & cross-host sharding |
| **Licensing & Network Model** | 100% pure offline (`offline`) | Offline `AERO1` key or opt-in online subscription | Offline `AERO1` key or opt-in online subscription | 100% air-gapped offline Ed25519 delivery & enterprise SLA |

---

## Personal — Free Forever {#personal}

- **Price**: **$0 / ¥0 Free Forever** + built-in 1-click **14-day Team free trial** (no credit card or account required).
- **Scope**: Local loopback (`127.0.0.1`), **1 node**, up to **5 USB devices** (Android, iOS, and HarmonyOS NEXT).
- **Activation**: Zero setup, 100% offline with zero outbound calls.

### Ironclad Non-Rollback Commitment

All free local workbench capabilities in `Personal` remain **100% free forever** and will never be gated behind a paywall:

- Full 60fps real-device remote control, recording, and deterministic playback.
- Complete **Page & Multi-Modal Element Library** (structured locators + pure-Go image snapshots).
- **Test Suites & Multi-Device Concurrent Runs** within the 5-device local quota.
- Full **BYOK AI Workbench** plus built-in free text fallback.
- Local **CLI (`aerotest --json`)** and **Mobile MCP** integration.
- Manual **Deep Diagnostics Lab** tools (USB HTTP/HTTPS capture, API Mock, weak-network profiles, performance oscilloscope, and manual exports).

---

## Pro — Personal Pro {#pro}

- **Price**:
  - **Global**: **$19/month** or **$180/year** (save ~21%)
  - **China Domestic**: **¥49/month** or **¥499/year**
- **Quota & Bindings**: **1 node**, up to **10 devices**, and up to **2 bound personal computers** (`maxActivations = 2`, e.g., office desktop + laptop).
- **Included Capabilities**:
  - Everything in `Personal`, expanded to 10 connected devices.
  - Up to **5 scheduled patrols** (Cron) and **2 alert channels** (Feishu, DingTalk, WeCom, Slack, Webhook).
  - **AI test-run analysis & locator self-healing** Diff recommendations.
  - **One-click AI bug forensics & triage bundle** available both in the Web/Desktop UI and via MCP.
  - **Natural-language API Mock generation** for rapid fault reproduction.
  - **CSV/JSON data-driven parameterization & offline 3-in-1 HTML triage reports**: parameterized multi-row test execution (`${column}` references with sensitive-column scrubbing), standalone single-file HTML triage reports correlating failure-window 4xx/5xx requests, **AI visual semantic assertions (`assertAI`)**, and 1-click self-heal write-back to cases & the element library.

---

## Team — Agile Team {#team}

- **Price**:
  - **Global**: **$79/month** or **$790/year**
  - **China Domestic**: **¥399/month** or **¥3,999/year**
- **Quota & Bindings**: LAN access (`0.0.0.0`), **Unlimited Seats** (create unlimited `admin` / `member` browser accounts with zero per-seat surcharge), **2 nodes / 15 online devices** base (for example, 1 primary controller + 1 macOS worker node for iOS devices), `maxActivations = 1`.
- **Included Capabilities**:
  - Everything in `Pro` with **LAN collaboration** and **LAN remote CLI / MCP** access.
  - **Unlimited scheduled patrols** and **unlimited alert channels**.
  - **Media & report share links** for screenshots, screen recordings, and test execution summaries.
  - **Intranet iframe embed** (full-site and chromeless single-device embed modes) for internal dev/QA portals.
  - **Shared team AI models and Dual-Habitat Skill library** across all workspace members.
  - Battery over-temperature auto-pause guard for unattended overnight runs.

---

## Enterprise — Enterprise HA {#enterprise}

- **Price**:
  - **Global**: **$499/month+** or **$4,990/year+**
  - **China Domestic**:
    - **Standard Cluster**: **¥29,800/year+** (5 nodes / 50 devices)
    - **Flagship HA Cluster**: **¥68,000–¥150,000+/year** (multi-replica HA & enterprise governance)
    - **OEM Appliance Delivery**: **¥98,000–¥280,000** (turnkey fixed-asset hardware + pre-configured software)
- **Included Capabilities**:
  - **Unlimited distributed cluster** scaling across Linux and macOS worker hosts.
  - **PostgreSQL + Redis High Availability** external storage and **Kubernetes Helm / Operator** deployment templates.
  - Pure-Go **W3C WebDriver (`/wd/hub`)** compatibility gateway for zero-rewrite migration of existing automation suites.
  - **5-role RBAC**, **OIDC / LDAP SSO**, device borrow approvals, **dynamic blind watermarks**, and immutable **audit logs**.
  - **External MCP / CLI governance** master switch and per-role capability ceilings.
  - **White-label frameless embed (`hideBranding`)** for seamless integration into enterprise engineering portals.
  - **Smart PDU physical power cutoff guard** for 7×24 unattended device racks.
  - **100% air-gapped offline delivery** (`AERO1` Ed25519 cluster license) and dedicated **Enterprise SLA**.

---

## Capacity Add-ons & Open-Source Driver Commercial Exception {#addons}

### Team Node Add-on Pack

Need more physical devices on `Team` without jumping straight to an Enterprise HA cluster? Add capacity on demand:

- **Quota Increment**: **+1 node & +10 online devices** per add-on pack.
- **Global**: **+$39/month** per pack.
- **China Domestic**: **+¥1,500/year** per pack.

### Independent Open-Source Engines Dual Licensing

AeroTest's three standalone pure-Go mobile control engines — [`aero-ios`](https://github.com/yingshuaichen/aero-ios), [`aero-harmony`](https://github.com/yingshuaichen/aero-harmony), and [`aero-android`](https://github.com/yingshuaichen/aero-android) — are dual-licensed:

- **Open-Source License**: **AGPL-3.0** for open-source projects and internal evaluation in compliance with AGPL-3.0.
- **Commercial Exception License**: Optional commercial license available for embedding the engines inside closed-source commercial products, proprietary SaaS platforms, or public device clouds without AGPL-3.0 copyleft obligations.

---

## How to Purchase & Activate

### Global Self-Serve Subscription (USD)

1. **Online Checkout**: Choose `Pro` or `Team` (Monthly or Annual) directly from **Extensions → License & Plan** inside AeroTest (or request an invoice for `Enterprise`).
2. **Instant Activation Code**: After payment completes, an email is sent automatically containing your activation code (`AERO-SUB-...`).
3. **One-Step Activation in AeroTest**: Open **Extensions → License & Plan → Online Subscription**, paste your `AERO-SUB-...` code, review the zero-telemetry privacy notice, and click **Activate Subscription**.
4. **35-Day Offline Lease + 7-Day Silent Refresh**: Activation issues a **35-day offline Ed25519 lease token** bound to your machine's anonymous fingerprint (`fp_...`), with automatic **7-day silent renewal** when online.
5. **Customer Self-Serve Portal**: Visit **[https://license.aerotest.dev/portal](https://license.aerotest.dev/portal)** anytime to download invoices, update billing, or **remotely unbind an old/retired computer** to free up your activation slot.

### China Domestic Subscriptions, Corporate Invoices & Air-Gapped / OEM Delivery

- **Supported Channels**: WeChat Pay / Alipay subscriptions, corporate bank transfer, official VAT invoices, offline air-gapped Ed25519 `AERO1` licenses, and turnkey OEM appliance fixed-asset procurement.
- **Commercial & Procurement Email**: [yingshuai.chen@gmail.com](mailto:yingshuai.chen@gmail.com) (include your target tier, estimated node/device count, and deployment topology).
- **Direct Community & Sales Support**: Scan with **Feishu (Lark)** to join the permanent AeroTest Discussion Group, or scan with **WeChat** (note `AeroTest`):

<div class="at-qr-inline-grid">

<div class="at-qr-inline">

![AeroTest Feishu Discussion Group QR Code](/feishu-group-qr.png)

*Feishu Discussion Group (Permanent)*

</div>

<div class="at-qr-inline">

![AeroTest Author WeChat QR Code](/wechat-contact-qr.jpg)

*WeChat Contact (Note: AeroTest)*

</div>

</div>

---

## Frequently Asked Questions {#faq}

### How does the dual-mode zero-telemetry guarantee work?

- **Pure Offline Mode (`AERO1 v2`, Default)**: `Personal`, the built-in 14-day local trial, and air-gapped offline `AERO1` licenses make **0 outbound HTTP calls** — 100% verifiable at any time using Wireshark, `tcpdump`, or your corporate egress firewall.
- **Online Subscription Mode (`subscription`, Explicit Opt-In)**: Activated only when an administrator explicitly enters an `AERO-SUB-...` code and accepts the privacy consent. Activation and 7-day lease renewal transmit **only the activation code and anonymous instance fingerprint (`fp_<16hex>`)** — zero device serials, package names, screenshots, UI trees, captured traffic, or usage analytics are ever uploaded.

### What happens when a license or subscription expires?

1. **14-Day Grace Period**: Expired commercial licenses enter a **14-day grace period** that preserves your active commercial tier while reminding administrators to renew.
2. **Smooth Downgrade to `Personal`**: After the 14-day grace period ends, AeroTest smoothly returns to `Personal` Free.
3. **Zero Data Lockout, Zero Deletion**: Every historical project, test case, page & element library, execution history, screenshot/recording, patrol schedule, and alert configuration remains **100% accessible** for reading, exporting, and deletion.

### Do I need to reinstall AeroTest when upgrading tiers?

No. `Personal`, `Pro`, `Team`, and `Enterprise` all run from the **same single binary** (and the same Desktop App or Docker image). Applying an offline `AERO1` key or activating an `AERO-SUB-...` code unlocks the target tier **in place** with zero reinstallation and zero database migration. Download official binaries anytime from [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases).
