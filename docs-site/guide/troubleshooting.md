# Troubleshooting Overview & `aerotest doctor` Guide

When you run into an unrecognized device, a black screen, UI hierarchy timeouts, or failing automation gates, follow the 4-step workflow — **Diagnose → Isolate Layer → Capture Evidence → Fix & Verify** — to pinpoint root causes in under a minute.

---

## 1. Jump to a Guide by Symptom

| Symptom | First Layer to Check | Dedicated Guide |
| :--- | :--- | :--- |
| Android `unauthorized`, OEM ROM clicks not registering, APK install errors, emulators | USB / `adb` / OEM ROM permissions | [Android & OEM ROM Troubleshooting](/guide/troubleshooting-android) |
| iOS untrusted host, legacy DDI mount, iOS 16+ Developer Mode, WDA signing expiry | `usbmuxd` / DDI / WDA channel | [iOS Devices & WDA Troubleshooting](/guide/troubleshooting-ios) |
| HarmonyOS `hdc` missing, 64-char UDID profile mismatch, `.hap`/`.hsp` install failure | `hdc` driver / signing profile | [HarmonyOS NEXT Troubleshooting](/guide/troubleshooting-harmony) |
| Black screen, stream lag, LAN / HTTPS reverse proxy WebSocket errors, `FLAG_SECURE` | Video encoder / WebSocket / reverse proxy | [Streaming, Black Screen & Reverse Proxy](/guide/troubleshooting-stream) |
| UI tree timeout, splash popups, Chinese IME input, "Untested" gate, LLM Key switching | UI engine / popup guard / AI config | [Automation, UI Tree & AI Workbench](/guide/troubleshooting-automation) |
| Single binary vs. desktop installer, offline upgrades, `aerotest upgrade`, OS security bypass | Installation, upgrades & licensing | [Frequently Asked Questions (FAQ)](/guide/faq) |

---

## 2. 1-Minute Root-Cause Check: `aerotest doctor`

`aerotest doctor` is AeroTest v1.5.10's built-in environment health inspector. It scans the host and all connected physical devices for drivers, ports, toolchains, and device health, and prints copy-pasteable fix commands.

```bash
# Human-readable terminal report with actionable fix suggestions
aerotest doctor

# Structured JSON output (ideal for CI pre-flight checks or issue reports)
aerotest doctor --json
```

### What `aerotest doctor` Checks

| Category | Checks Performed | Typical Actionable Hint |
| :--- | :--- | :--- |
| **Host & Ports** | Listen port availability (default `8080`), data directory permissions, free disk space | Suggests `--listen 127.0.0.1:8090` if port `8080` is occupied |
| **Android Toolchain** | Bundled/system `adb` version, USB authorization state, battery temperature (`≥ 42°C` alert) | Prompts to authorize USB debugging or resolve conflicting `adb` binaries |
| **iOS Toolchain** | USB device discovery, Developer Mode status, macOS Xcode & managed WDA readiness | Prompts to trust computer, enable Developer Mode, or launch managed WDA |
| **HarmonyOS Toolchain** | `hdc` PATH resolution, connected targets, `uitest` availability | Prompts to add `hdc` to `PATH` or accept USB debugging prompt |
| **Network & Service Health** | `/api/v1/health` responsiveness, storage backend status, license validity | Highlights firewall rules or reverse proxy misconfigurations |

---

## 3. 3-Tier Error Cards, Automatic Plugin Lookup & AI Authoring Loop

Whenever a missing driver, device disconnect, black screen, empty UI tree, app install error, or script failure occurs in the Web UI or desktop app, AeroTest renders a unified **3-Tier Error Card** wired directly into the open plugin marketplace and AI diagnostics:

1. **Tier 1 (Plain-Language Cause + Automatic Plugin Recommendation)**: Explains clearly what went wrong (e.g., Xiaomi "USB debugging (Security settings)" is disabled, black screen H.264 failure, or Unity empty UI tree) and automatically queries `GET /api/v1/plugins/recommend` to surface matching official plugins or `ATDP v1` drivers (e.g., `driver-android-mjpeg-fallback`, `driver-unity-poco`, `rom-compat-doctor`, `ios-harmony-bridge-helper`) with a 1-click jump to **Extensions → Plugin Center (`⌘6`)**.
2. **Tier 2 (Collapsible Raw Context & 1-Click Copy)**: Expand to inspect raw exit codes, command output, and scoped logs, then click **Copy Sanitized Context** to share safely with your team.
3. **Tier 3 (1-Click AI Auto-Diagnosis + Custom Plugin Creation Guide)**: Click **AI Auto-Diagnose** (`POST /api/v1/ai/diagnose-error`) to get root-cause analysis, runnable fix commands, **`recommendedPlugins`**, and a tailored **`pluginCreationGuide`** (works out of the box with the built-in free fallback quota or on-prem Ollama / vLLM). When no off-the-shelf plugin matches yet, click **Copy AI Plugin Prompt** or open a **prefilled plugin draft** directly in **Extensions → Plugin Center** to build a tailored solution alongside the [Plugin & Driver Authoring Guide](/guide/plugin-authoring).

```bash
# You can also query matching plugins/drivers from the terminal anytime:
aerotest plugin recommend --error-code BLACK_SCREEN --platform android --json
```

---

## 4. Exporting Sanitized Diagnostics & Forensics Bundles

When escalating an issue or filing a bug report, use the built-in sanitized exporters instead of manually collecting log files:

- **System Diagnostics Bundle**: Export from **Settings → System Diagnostics**, or fetch directly:
  ```bash
  curl -o aerotest-diagnostics.zip http://127.0.0.1:8080/api/v1/diagnostics/bundle.zip
  ```
- **Per-Device Forensics Bundle**: Click **Export Forensics Bundle** in the remote control toolbar or on any red-pulsing 1-to-N sync card (`POST /api/v1/devices/{serial}/forensics-bundle?format=zip`). It automatically packages screenshots, live logs, network HAR summary, performance metrics, and a UI hierarchy snapshot.

::: warning Privacy & Redaction Guarantee
All diagnostics and forensics bundles exported by AeroTest pass through a built-in redaction filter that strips JWT tokens, cookies, passwords, `AERO1` license keys, and LLM API keys. If you capture manual browser Network screenshots or terminal logs, still replace `Authorization`, `ticket`, and API keys with `***`.
:::

---

## 5. Checklist Before Filing an Issue

1. AeroTest version (`aerotest --version`, e.g., `v1.5.10`) and OS/arch (e.g., `macOS arm64`, `Linux amd64`, `Windows amd64`).
2. Output of `aerotest doctor --json`.
3. Target device model, OS version (e.g., `Android 14`, `iOS 17.5`, `HarmonyOS NEXT 5.0`), and redacted device serial/UDID.
4. Minimal reproduction steps and blast radius (single device, single view, or all devices).
5. The exported sanitized diagnostics bundle or the copied context from the 3-Tier Error Card.
