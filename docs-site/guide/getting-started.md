# 30-Second Quick Start

AeroTest ships as both **native Desktop App installers** (`.dmg` / `.exe` / `.AppImage` / `.deb`) and a **single zero-dependency binary** (`aerotest`) across macOS, Linux, and Windows — no Java, Python, Node.js, or external database required.

::: tip Zero-Config Local Database
Both `Personal` and `Team` control nodes include a **built-in, single-file SQLite database** with zero setup. All test cases, suites, run histories, screenshots, screen recordings, and settings are stored locally under **`~/.aerotest/`** (or inside the mounted `/data` volume for Docker deployments) — no external database needed.
:::

::: info Privacy & Security Commitment: 100% Offline · Zero Telemetry · Packet-Capture Verifiable
- **100% Offline & Air-Gapped Ready**: Device connections, 60fps remote streaming, UI-tree inspection, recording/playback, and test reports all run strictly on your local host or private intranet — fully usable even with zero internet access (pair with local `Ollama` / `vLLM` for air-gapped AI).
- **Zero Outbound Telemetry & Zero Silent Phone-Home**: No device serials, package names, screenshots, UI trees, captured traffic, or usage analytics are collected or uploaded, and no cloud account login is required.
- **Verifiable by Packet Capture**: Audit outbound traffic directly with Wireshark, Charles, or your corporate firewall — unless you explicitly configure an external LLM API or manually run `aerotest upgrade`, AeroTest initiates zero outbound internet requests.
:::

---

## 1. Install & Launch (Choose Any One Option Below)

### Option 1: Download Native Desktop App (Recommended, Double-Click to Launch)

Download the installer for your OS and launch AeroTest Desktop directly — zero CLI setup required:

| Platform | Primary Installer | Portable / Linux Package | Checksum |
| :--- | :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [AeroTest-Desktop-1.5.13-mac-arm64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-arm64.dmg) | [AeroTest-Desktop-1.5.13-mac-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **macOS Intel (`x64`)** | [AeroTest-Desktop-1.5.13-mac-x64.dmg](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-x64.dmg) | [AeroTest-Desktop-1.5.13-mac-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-mac-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows (`x64`)** | [AeroTest-Desktop-1.5.13-win-x64.exe](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-win-x64.exe) | [AeroTest-Desktop-1.5.13-win-x64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-win-x64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`x86_64` / `amd64`)** | [AeroTest-Desktop-1.5.13-linux-x86_64.AppImage](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-linux-x86_64.AppImage) | [AeroTest-Desktop-1.5.13-linux-amd64.deb](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/AeroTest-Desktop-1.5.13-linux-amd64.deb) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |

> Note: `.zip` is a portable archive (unzip and run, no installer required); `AppImage` is a universal single-file Linux format (mark executable and double-click to run); `.deb` is the standard Debian/Ubuntu system package.

### Option 2: 1-Line Install & Launch (`curl` / `irm`, Auto-Opens Browser)

Once `aerotest up` is ready, it **automatically opens your default browser** to the studio (pass `--no-open` on headless hosts or in CI to suppress opening a browser).

**macOS & Linux (`arm64` / `amd64`)**:

```bash
curl -fsSL https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.sh | sh
aerotest up
```

**Windows (PowerShell · `amd64` / `arm64`)**:

```powershell
irm https://raw.githubusercontent.com/yingshuaichen/aerotest/main/scripts/install.ps1 | iex
aerotest up
```

### Option 3: Zero-Install via `npx`, Homebrew, or Windows Scoop

Launch directly via `npx` without manually downloading a binary (ships native prebuilt binaries across all 6 macOS / Linux / Windows targets with fast `npmmirror` CDN delivery in China; auto-opens your browser, pass `--no-open` to disable):

```bash
npx aerotest@latest up

# Mainland China mirror:
npx --registry=https://registry.npmmirror.com aerotest@latest up

# macOS / Linux Homebrew Tap:
brew install yingshuaichen/tap/aerotest && aerotest up

# Windows Scoop Bucket:
scoop bucket add aerotest https://github.com/yingshuaichen/scoop-bucket
scoop install aerotest/aerotest && aerotest up
```

---

## Other Deployment Options (Standalone Binary / Docker)

### 6-Platform Single-File Binaries (`v1.5.13`)

| Platform | Binary Archive | Checksum |
| :--- | :--- | :--- |
| **macOS Apple Silicon (`arm64`)** | [aerotest-v1.5.13-darwin-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-darwin-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **macOS Intel (`amd64`)** | [aerotest-v1.5.13-darwin-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-darwin-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`amd64`)** | [aerotest-v1.5.13-linux-amd64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-linux-amd64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Linux (`arm64`)** | [aerotest-v1.5.13-linux-arm64.tar.gz](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-linux-arm64.tar.gz) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows x64 (`amd64`)** | [aerotest-v1.5.13-windows-amd64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-windows-amd64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |
| **Windows ARM64 (`arm64`)** | [aerotest-v1.5.13-windows-arm64.zip](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/aerotest-v1.5.13-windows-arm64.zip) | [SHA256SUMS.txt](https://github.com/yingshuaichen/aerotest/releases/download/v1.5.13/SHA256SUMS.txt) |

### Docker Container *(Linux Lab Hosts · `amd64` / `arm64`)*

```bash
docker run -d \
  --name aerotest \
  --privileged \
  -p 8080:8080 \
  -v /dev/bus/usb:/dev/bus/usb \
  -v aerotest-data:/data \
  ghcr.io/yingshuaichen/aerotest:v1.5.13
```

> **USB Passthrough Note**: `--privileged` and `-v /dev/bus/usb:/dev/bus/usb` enable direct USB device discovery on Linux hosts; Docker Desktop on macOS/Windows does not pass host USB devices directly into Linux containers, so use the native Desktop App or standalone binary (`aerotest up`) there.
>
> All release installers, binaries, and `SHA256SUMS.txt` are published on [GitHub Releases](https://github.com/yingshuaichen/aerotest/releases).

---

## 2. First-Run Onboarding & Free Model Fallback

When `aerotest up` starts (or when you launch AeroTest Desktop):

1. **Auto-Open Studio & Language Switch**: `aerotest up` automatically opens **`http://127.0.0.1:8080`** in your browser (use `--no-open` to disable). `Personal` mode binds safely to loopback without requiring a login screen. The UI **automatically follows your system language** (English by default outside Chinese locales; Simplified Chinese in Chinese locales) with **1-click switching** in the top bar at any time.
2. **Plug In Any Phone**: Connect an Android, iOS (including iOS 17–26 native sessions & Xcode Simulators), or HarmonyOS NEXT device via USB. The studio auto-detects devices, streams at up to 60fps via **multi-tab seamless stream pooling**, provides a built-in **Device File Manager** (browse/upload/download), supports **persistent screenshot & screen-recording capture with 1-click sharing**, offers **2/3/4-column multi-device wall switching**, and displays **in-canvas remote-control anomaly guidance** if USB authorization or streaming needs attention.
3. **Instant AI Workbench (Free Fallback + BYOK)**: New installations include a built-in free fallback model quota so you can test natural-language device control immediately, and you can switch to your own OpenAI-compatible key (OpenAI, DeepSeek, Qwen, Gemini, or local **Ollama / vLLM**) anytime.
4. **Single-Host LAN Deployment with Unlimited Team Member Accounts (`Team` / 14-Day Trial)**: Activate the 1-click **14-day Team trial** or apply an `AERO1` license, then run `aerotest up --listen 0.0.0.0:8080` on **one workstation** so the entire team collaborates directly from their browser.

---

## 2.5 One Host on LAN, Unlimited Team Member Accounts via Browser

Share a rack of office phones across your entire R&D and QA team with zero client installation for teammates and zero external databases:

1. **Listen on your LAN from a single host**: Plug Android, iOS, or HarmonyOS NEXT phones into one host machine (or Mac mini / Linux workstation) and launch:
   ```bash
   aerotest up --listen 0.0.0.0:8080
   ```
   > On first LAN launch, AeroTest guides you to initialize an admin password; all user accounts, test cases, media artifacts, and reports are stored locally in the built-in single-file SQLite database.
2. **Create unlimited team member accounts**: Under **Extensions → Team Members (`⌘6`)**, admins can create individual accounts (`admin` or `member` roles, bcrypt-hashed passwords, **no member headcount cap**) for every developer, QA engineer, and PM. Disabling a member **revokes active sessions immediately** (instant kick-offline), and if an admin ever forgets a password, run `aerotest auth reset-password --user admin --password-stdin` locally on the host for an emergency SQLite password reset.
3. **Zero-install browser access on the LAN**: Teammates simply open **`http://<host-lan-ip>:8080`** in any browser and sign in — no CLI, desktop app, or USB drivers required on their laptops:
   - Share up to **15** online phones across up to **2 nodes** (e.g., host + 1 Mac worker for iOS devices);
   - Exclusive device leases prevent two teammates from clicking the same phone simultaneously while supporting 1-click handover;
   - Unlocks Cron scheduled patrols, ChatOps alerts, team media/report share links, and intranet dual-mode iframe embedding.

---

## 3. Environment Diagnostics (`aerotest doctor`)

Run `aerotest doctor` anytime to verify USB connectivity, ADB / iOS / HDC toolchains, port availability, and host health:

```bash
# Human-readable diagnostic report with remediation hints
aerotest doctor

# Machine-readable JSON output (great for CI or GitHub Issues)
aerotest doctor --json
```

---

## 4. Connect Your AI Coding Agent (Mobile MCP & Dual-Habitat Skills)

::: tip Prerequisite
Before running `aerotest devices --json` or connecting over Streamable HTTP MCP, make sure AeroTest is already running using any option above (keep AeroTest Desktop open, or keep `aerotest up` running in another terminal) with a real phone connected over USB.
:::

Wire up Mobile MCP and teach **Cursor, Claude Code, OpenAI Codex, Trae, or Antigravity** how to drive real phones with compact button numbering and anti-popup protection:

```bash
# 1. Register the AeroTest MCP server (cursor / claude-code / antigravity / trae)
aerotest mcp install --client cursor

# 2. Install the official Dual-Habitat skill (cursor / claude-code / codex / trae / antigravity)
aerotest skill install --target cursor

# 3. With Desktop or `aerotest up` running, verify connected devices as JSON
aerotest devices --json
```

---

## Studio Navigation Shortcuts

| Shortcut | Main Nav | Purpose |
| :--- | :--- | :--- |
| `⌘1` / `Alt+1` | **Devices** | Unified Android, iOS (17–26 & Simulators) & HarmonyOS device hub, status filters, batch ops & adaptive live wall |
| `⌘2` / `Alt+2` | **AI** | Progressive `1:1:1` AI Omni-Workbench, natural-language driving, 4-state mutex human takeover & 3rd-pane plugin slot |
| `⌘3` / `Alt+3` | **Remote** | Sub-40ms 60fps remote control, multi-tab stream pooling, UI inspector, Device File Manager, recorder & 1-to-N sync |
| `⌘4` / `Alt+4` | **Engineering** | 4-Stage Test Engineering Studio — Page & Multi-Mode Element Library, YAML authoring with live preview, 3-state suites, Cron patrols & reports |
| `⌘5` / `Alt+5` | **Diagnostics** | Live zero-root profiler, HTTP/HTTPS capture, natural-language Mock, weak-network presets & 1-click Bug Forensics |
| `⌘6` / `Alt+6` | **Extensions** | **Ecosystem core** (Plugin Center across 5 categories + live marketplace search + offline `.atplugin`/`.zip` drag-and-drop + `ATDP v1` driver trust / 12-skill Library / 35-tool default MCP gateway) & **Governance** (Alert Channels / unlimited Team Members / Enterprise Governance) |
| `⌘K` | **Command Palette** | Jump to any device, preset, or action |

---

## Next Steps

- Connect physical hardware: [Connect Devices (Android / iOS / HarmonyOS)](/guide/devices)
- Master the tri-pane console: [AI Omni-Workbench](/guide/agent-workbench)
- Wire up AI IDEs & CLI: [CLI, MCP & Skills](/guide/mcp-server)
- Build plugins or embed into your R&D portal: [Plugins SDK & Seamless System Embedding](/guide/plugins-and-harness)
