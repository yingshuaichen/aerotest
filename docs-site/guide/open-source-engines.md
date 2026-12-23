# Open-Source Mobile Control Engines

AeroTest extracts and open-sources its three single-binary, zero-CGO **Pure-Go mobile hardware control engines** under **AGPLv3 + commercial dual-licensing** — allowing developers, CI engineers, and AI coding agents to drive physical **Android**, **iOS**, and **HarmonyOS NEXT** devices with zero Python, zero Node.js, and zero Java runtimes.

## The Aero Open-Source Trident

| Engine | Target OS | Core Capabilities | Binary Size | Built-in MCP |
| :--- | :--- | :--- | :---: | :---: |
| **[aero-android](https://github.com/yingshuaichen/aero-android)** | **Android 5–16+** | Pure-Go ADB 5037 Smart Socket (`localabstract` direct dial), embedded `scrcpy-server v2.7` 60fps H.264 + 48kHz audio multi-tab WebCodecs pool, **zero-install resident `aero-u2.dex` (14 KB)** with `waitIdle=0` fast UI trees & Toast stream, embedded CJK IME, WebView/Chrome CDP | ~7.7 MB | **24 Tools** |
| **[aero-harmony](https://github.com/yingshuaichen/aero-harmony)** | **HarmonyOS NEXT (API 12+)** | Pure-Go `hdc` auto-discovery & wireless switch, persistent `uitest start-daemon` TCP `8012` RPC + push-mode `startCaptureScreen` streaming + CLI auto-fallback, **ArkWeb CDP H5 inspection**, foldable/tri-fold geometry adaptation, `.hap`/`.hsp`/`.app` multi-module install | ~7.4 MB | **23 Tools** |
| **[aero-ios](https://github.com/yingshuaichen/aero-ios)** | **iOS 15–27+ & Simulators** | Pure-Go `usbmuxd`/`lockdownd`, zero-WDA macOS CoreMediaIO 60fps H.264 + 48kHz audio multi-tab pool, iOS 27+ CoreDevice `UniversalHID`/RSD/`axAuditDaemon`, managed WDA, `.ips` crash triage, Safari/WKWebView inspection, ESP32-S3 USB-HID firmware | ~8.3 MB | **23 Tools** |

## Shared Design Across All Three Engines

Learn one CLI and immediately master all three platforms:

- **One-command Multi-Tab Web Remote (`up`)**: Opens an embedded dark/light remote studio with shared single-stream multi-tab pooling, multi-device **Grid Wall**, WebM recording, live `#E1` UI inspector, and hybrid WebView/ArkWeb CDP console.
- **Smart AI MCP (`mcp` & `mcp install`)**: Auto-attaches to a running `up` server (sharing hardware streams with zero contention) or runs headless over `stdio`; one-line registration for **Codex, Claude Code, Claude Desktop, Cursor, Trae, and Antigravity**.
- **`#E1..#En` Compact Refs + `STALE_SNAPSHOT` Popup Guard**: Prevents AI agents from burning vision tokens on blind screenshots or mis-clicking when an unexpected system permission popup appears.
- **Importable Pure-Go SDKs**: AeroTest's own `apps/agent` consumes these exact open-source engines as its single source of truth — every community hardware/ROM fix directly strengthens AeroTest.

## Quick Install

```bash
# Android
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-android/main/scripts/install.sh | sh
aero-android doctor && aero-android up

# HarmonyOS NEXT
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-harmony/main/scripts/install.sh | sh
aero-harmony doctor && aero-harmony up

# iOS
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-ios/main/scripts/install.sh | sh
aero-ios doctor && aero-ios up
```

## When to Upgrade to Full AeroTest

| Need | Standalone `aero-*` Engine | Full **AeroTest** Platform |
| :--- | :---: | :---: |
| Single-OS CLI, Go SDK, lightweight Web Remote & MCP | Included (AGPLv3) | Included |
| Unified Android + iOS + HarmonyOS NEXT 1:1:1 AI Workbench | — | Included |
| 4-State Human Takeover on CAPTCHAs, Biometrics & Secure Screens | — | Included |
| Zero-Code Natural Recording & Multi-Modal Page/Element Library | — | Included |
| Pure-Go Multi-Scale Image Template Matching Fallback | — | Included |
| Zero-Root Live Profiler, USB MITM Capture & Natural-Language API Mock | — | Included |
| 1-to-N Concurrent Suites, Scheduled Patrols, CI Gates & Team RBAC | — | Included |
