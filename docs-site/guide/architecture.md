# Architecture Overview

For engineers curious about what runs under the hood: AeroTest is designed for **zero runtime bloat**, **bounded memory under long sessions**, and **graceful compatibility on legacy hardware**.

---

## 1. Single-Binary Design

- **Pure Go (`CGO_ENABLED=0`)**: Compiles into a single unified `aerotest` binary (plus lightweight `aerotest-agent` for `Team` worker nodes and multi-host `Enterprise` racks) with zero external runtime dependencies (no Java, Node.js, Python, MySQL, or `libimobiledevice`).
- **Embedded Web Studio & SQLite**: The React frontend and pure-Go SQLite database are bundled directly inside the server executable.
- **In-Process Local Bridge vs. Distributed Nodes**: `Personal` runs the device agent in-process over zero-copy memory channels (up to 5 local USB devices); `Team` extends local capture with 1 remote `aerotest-agent` worker node (up to 2 nodes and 15 online devices total); `Enterprise` connects unlimited remote `aerotest-agent` nodes outbound via multiplexed WebSockets.

---

## 2. Low-Latency Media & Transport Pipeline

| Layer | Implementation |
| :--- | :--- |
| **Android Video** | Built-in hardware H.264 stream decoded via browser **WebCodecs GPU**, with **MSE/JMuxer** fallback on HTTP and **pure-Go WebRTC P2P** option |
| **iOS Video & Control** | Pure-Go `usbmuxd` USB multiplexing + **iOS 17–26 native sessions (`xcrun devicectl`)**, **Xcode Simulators** & managed macOS `WebDriverAgent` (MJPEG + WDA touch/UI) |
| **HarmonyOS NEXT** | Native `hdc` discovery, screen stream, `.hap` install, `uitest` hierarchy & `hilog` |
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
- **Declarative `device-quirks` Rule Engine (`<dataDir>/quirks/`)**: Loads 5 official ROM/OS compatibility packs completely offline with local hot-reload, automatically powering **pre-failure playback popup dismissal retries** and the **install-time popup guard**.
- **Proactive Diagnostic & AI Plugin Loop**: Every 3-Tier Error Card queries `GET /api/v1/plugins/recommend` and `POST /api/v1/ai/diagnose-error` to recommend matching marketplace plugins/drivers (`recommendedPlugins`) or return a tailored `pluginCreationGuide` (1-click AI prompt copy + prefilled plugin draft in **Extensions**).
