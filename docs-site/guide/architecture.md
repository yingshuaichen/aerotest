# Architecture Overview

For engineers curious about what runs under the hood: AeroTest is designed for **zero runtime bloat**, **bounded memory under long sessions**, and **graceful compatibility on legacy hardware**.

---

## 1. Single-Binary Design

- **Pure Go (`CGO_ENABLED=0`)**: Compiles into a single unified `aerotest` binary (plus lightweight `aerotest-agent` for `Team` worker nodes and multi-host `Enterprise` racks) with zero external runtime dependencies (no Java, Node.js, Python, MySQL, or `libimobiledevice`). Internally, it embeds the three open-source **Trident hardware engines** ([`aero-android v0.3.2`, `aero-ios v0.3.3`, `aero-harmony v0.3.2`](/guide/open-source-engines)) as its single source of truth.
- **Embedded Web Studio & SQLite**: The React frontend and pure-Go SQLite database are bundled directly inside the server executable.
- **In-Process Local Bridge vs. Distributed Nodes**: `Personal` runs the device agent in-process over zero-copy memory channels (up to 5 local USB devices); `Team` extends local capture with 1 remote `aerotest-agent` worker node (up to 2 nodes and 15 online devices total); `Enterprise` connects unlimited remote `aerotest-agent` nodes outbound via multiplexed WebSockets.

---

## 2. Low-Latency Media & Transport Pipeline (Trident Engines)

| Layer | Implementation (`v1.5.14`) |
| :--- | :--- |
| **Android (`aero-android v0.3.2`)** | Pure-Go ADB 5037 Smart Socket (`localabstract` direct dial) + embedded **`scrcpy-server v2.7`** hardware **H.264 up to 60fps + 48kHz audio** decoded via browser **WebCodecs GPU** (with **MSE/JMuxer** fallback on HTTP and pure-Go **WebRTC P2P**), zero-install **14 KB `aero-u2.dex`** (`waitIdle=0` fast UI tree & Toast stream), embedded CJK IME, and **Chrome WebView CDP** |
| **iOS (`aero-ios v0.3.3`, `15–27+` & Simulators)** | Pure-Go `usbmuxd`/`lockdownd` USB multiplexing; **macOS host** streams zero-signing **CoreMediaIO 60fps H.264 + 48kHz audio** into the multi-tab pool, while **Linux/Windows hosts** fall back to **WDA MJPEG (~20–30fps, no audio)** over `usbmuxd`/RSD; touch & UI control negotiate across managed macOS `WebDriverAgent`, **iOS 27+ CoreDevice `UniversalHID` / RSD / `axAuditDaemon`**, **Xcode Simulators**, or open-source zero-signing **ESP32-S3 USB HID** (`hardware/esp32-s3-hid/`, `aerotest-hid/1`), plus Safari/WKWebView CDP inspection |
| **HarmonyOS NEXT (`aero-harmony v0.3.2`, `API 12+ / 5.x+`)** | Pure-Go `hdc` auto-discovery & wireless switch, native **H.264 ~30fps** screen streaming (`startCaptureScreen` push stream + CLI auto-fallback), persistent **`uitest start-daemon` TCP `8012` RPC** UI hierarchy & foldable geometry adaptation, **ArkWeb WebView CDP**, `.hap`/`.hsp`/`.app` multi-module install & real-time `hilog` |
| **Multi-Tab Stream Pool & File Manager** | Shared underlying stream pooling across browser tabs and multi-viewer control coordination, paired with an integrated **Device File Manager** (browse, upload & download) |
| **Backpressure Control** | Bounded frame queues drop stale non-key frames under slow networks to keep latency and RAM flat |

---

## 3. 4+1 Legacy Device Compatibility Ladder

When a device rejects modern codecs or touch APIs, AeroTest degrades gracefully instead of showing a black screen:

1. **Level 1**: Hardware H.264 60fps + native WebCodecs / WebRTC
2. **Level 2**: Resolution / bitrate step-down (`1080p → 720p → 540p`)
3. **Level 3**: MSE / JMuxer fallback on non-HTTPS origins
4. **Level 4**: Legacy `screencap` JPEG stream for Android 4.4–6.0 devices
5. **+1 Touch Recovery**: Automatic hot-fallback to ADB shell touch input on restricted Xiaomi / vivo / OPPO ROMs

---

## 4. Extensible Runtime: `ATDP v1` Drivers, `device-quirks` & Diagnostic Plugin Loop

- **External `ATDP v1` Device Drivers (`<dataDir>/drivers/`)**: Both the embedded agent and standalone `aerotest-agent --data-dir <dir>` can load external child-process drivers over dual channels (Stdio NDJSON JSON-RPC 2.0 + loopback TCP 12-byte binary frames), taking over individual capabilities (`stream`, `ui-tree`, `control`, `discover`, `install`, `logs`) under an explicit SHA-256 trust chain (`trusted-drivers.json`).
- **Declarative `device-quirks` Rule Engine (`<dataDir>/quirks/`)**: Loads 8 official ROM/OS compatibility packs completely offline with local hot-reload, automatically powering **pre-failure playback popup dismissal retries** and the **install-time popup guard**.
- **Proactive Diagnostic & AI Plugin Loop**: Every 3-Tier Error Card queries `GET /api/v1/plugins/recommend` and `POST /api/v1/ai/diagnose-error` to recommend matching marketplace plugins/drivers (`recommendedPlugins`) or return a tailored `pluginCreationGuide` (1-click AI prompt copy + prefilled plugin draft in **Extensions**).
