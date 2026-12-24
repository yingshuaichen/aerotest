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
- **Smart AI MCP (`mcp` & `mcp install`)**: Auto-attaches to a running `up` server (sharing hardware streams with zero contention) or runs headless over `stdio`; one-line registration for **16 global & Chinese AI clients** (**Codex, Claude Code, Claude Desktop, Antigravity, Cursor, Trae, Trae CN, Windsurf, VS Code, Cline, Roo Code, Kiro, Gemini CLI, Qwen Code, OpenCode, Cherry Studio**) — including `--npx` zero-install portable mode and universal `~/.agents/skills/` skill installation.
- **`#E1..#En` Compact Refs + `STALE_SNAPSHOT` Popup Guard**: Prevents AI agents from burning vision tokens on blind screenshots or mis-clicking when an unexpected system permission popup appears.
- **Importable Pure-Go SDKs**: AeroTest's own `apps/agent` consumes these exact open-source engines as its single source of truth — every community hardware/ROM fix directly strengthens AeroTest.

## Quick Install (`npx`, Homebrew, Scoop, or Shell)

All three engines (`aero-android@v0.3.1`, `aero-harmony@v0.3.1`, `aero-ios@v0.3.2`) ship prebuilt binaries across **npm (`npx`)**, **npmmirror (China CDN)**, **Homebrew Tap**, **Windows Scoop**, and direct shell scripts:

```bash
# Option 1: Zero-install via npx (global / China npmmirror)
npx -y aero-android@latest up
npx -y aero-harmony@latest up
npx -y aero-ios@latest up
# China CDN: add --registry=https://registry.npmmirror.com

# Option 2: macOS / Linux Homebrew Tap
brew tap yingshuaichen/tap
brew install aero-android aero-harmony aero-ios

# Option 3: Windows Scoop Bucket
scoop bucket add aerotest https://github.com/yingshuaichen/scoop-bucket
scoop install aerotest/aero-android aerotest/aero-harmony aerotest/aero-ios

# Option 4: 1-line shell installer (macOS / Linux)
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-android/main/scripts/install.sh | sh
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-harmony/main/scripts/install.sh | sh
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aero-ios/main/scripts/install.sh | sh

# Register MCP into 16 AI clients (use --npx for portable config)
aero-android mcp install --client cursor --npx
aero-harmony mcp install --client trae-cn --npx
aero-ios mcp install --client claude-code --npx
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
