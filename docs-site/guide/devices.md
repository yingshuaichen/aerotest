# Connect Devices (Android · iOS · HarmonyOS NEXT)

AeroTest automatically discovers connected USB devices across all three mobile platforms — no manual daemon juggling required — unlocking sub-40ms remote control, **multi-tab seamless stream pooling & multi-viewer control arbitration**, **built-in Device File Manager** (browse, upload & download), **persistent screenshot & screen-recording capture with 1-click sharing**, concurrent installs with **install-time popup guard**, and an **adaptive multi-device live wall (2/3/4-column switch, not capped at 2×2) with 1-to-N semantic sync**.

![Multi-Platform Device Hub](/screenshots/en/03-device-hub.png)

---

## Android (`4.4 – 16+` · `aero-android v0.3.2`)

Powered by the embedded pure-Go **`aero-android v0.3.2`** engine (ADB 5037 Smart Socket, `scrcpy-server v2.7` hardware **H.264 up to 60fps + 48kHz audio**, zero-install 14 KB resident **`aero-u2.dex`** with `waitIdle=0` fast UI trees & Toast stream, embedded CJK IME, and **Chrome WebView CDP**):

1. Open **Settings → Developer Options** and enable **USB Debugging**.
2. Connect the phone via USB and tap **Always allow from this computer**.
3. The device appears automatically in **Devices (`⌘1`)**.

::: tip Xiaomi / HyperOS, vivo & OPPO Touch Permission & Install-Time Popup Guard
If screen streaming works but touch taps do not respond:
- **Xiaomi / HyperOS**: Enable **USB Debugging (Security Settings)** in Developer Options.
- **vivo / iQOO / OPPO / OnePlus**: Enable **Disable Permission Monitoring** / allow simulated clicks.
- Even if restricted, AeroTest automatically falls back to ADB shell touch input, applies built-in **`device-quirks` install-time popup guards** during APK installation, and recommends matching ROM plugins (`rom-compat-doctor` / `popup-guard`) directly on the diagnostic card.
:::

---

## iOS (`15 – 27+` · `aero-ios v0.3.3`, CoreMediaIO 60fps, ESP32-S3 HID & Xcode Simulators)

Powered by **`aero-ios v0.3.3`**, AeroTest natively discovers USB-connected iPhones/iPads across **iOS 15–27+** as well as **macOS Xcode Simulators**:

- **Zero-Signing 60fps H.264 + 48kHz Audio on macOS**: On macOS hosts, AeroTest's built-in **CoreMediaIO** hardware capture streams **60fps H.264 video + 48kHz audio** into the multi-tab stream pool immediately upon USB plug-in — zero Apple Developer signing or WDA required for live view, audio, and screenshots.
- **Linux/Windows Host Fallback**: On Linux and Windows hosts, video streaming automatically falls back to **WDA MJPEG (~20–30fps, no audio)** over `usbmuxd` / CoreDevice RSD.
- **Flexible Touch & Automation Control**: Choose the control path that fits your lab:
  1. **Managed WDA (macOS with Xcode / iOS 17–27+ `xcrun devicectl`)**: Click **WDA Setup** → **Launch WDA via Local Xcode** to build/sign and start `WebDriverAgentRunner`, launch pre-signed WDA over iOS 17–27+ native CoreDevice RSD/`devicectl` sessions without opening Xcode each time, or point AeroTest to a remote Mac WDA endpoint.
  2. **iOS 27+ Native CoreDevice Channel**: Automatically leverages **iOS 27+ CoreDevice `UniversalHID` / RSD / `axAuditDaemon`** for native input and accessibility inspection.
  3. **Zero-Signing Open-Source Hardware HID (`hardware/esp32-s3-hid/`)**: Pair an inexpensive **ESP32-S3 USB HID** bridge (`aerotest-hid/1` NDJSON protocol, enabling **Settings → Accessibility → Touch → AssistiveTouch → Perform Touch Gestures** on iOS) for 100% zero-Apple-ID, zero-7-day-re-signing touch and key control.

Quick setup:
1. Connect your iPhone/iPad via USB and tap **Trust This Computer** (or boot an Xcode Simulator on macOS to have it discovered automatically in **Devices (`⌘1`)**).
2. On iOS 16+, enable **Settings → Privacy & Security → Developer Mode** when using managed WDA or CoreDevice debug channels.
3. Click **iOS Setup / WDA** on the device card to select **auto**, **Managed WDA**, **iOS 27+ CoreDevice**, or **ESP32-S3 HID (`hid-hybrid`)**.

::: info Why doesn't AeroTest list nearby Wi-Fi iPhones by default?
Only physically USB-attached iOS devices are listed by default so nearby macOS Continuity devices never pollute your lab pool. Set `AEROTEST_IOS_INCLUDE_WIFI_PAIRED=true` if you explicitly want Wi-Fi paired devices included.
:::

---

## HarmonyOS NEXT (`API 12+ / 5.x+` · `aero-harmony v0.3.2`, `hdc`)

1. Enable **Developer Options → USB Debugging** on the HarmonyOS NEXT device.
2. Ensure `hdc` (from Command Line Tools / DevEco Studio) is available in your host `PATH`, then plug in the phone over USB.
3. AeroTest (`aero-harmony v0.3.2`) automatically discovers the device and unlocks:
   - Native **H.264 ~30fps** screen streaming (`startCaptureScreen` push mode with CLI auto-fallback) & touch/key injection
   - Persistent **`uitest start-daemon` TCP `8012` RPC** unified UI hierarchy inspection, semantic recording & foldable/tri-fold geometry adaptation
   - `.hap` / `.hsp` / `.app` multi-module package installation & app launching
   - **ArkWeb WebView CDP** inspection, Browser F12 DevTools & AI/MCP H5 automation
   - Transparent remote HDC port tunneling (`aerotest connect <udid> --target harmony_hdc`)
   - Real-time `hilog` logs and interactive `hdc shell`

---

## Device File Manager, Multi-Tab Stream Pool & Custom Driver Overrides

- **Built-in Device File Manager (`Remote · ⌘3`)**: Browse device directories (`GET /api/v1/devices/{serial}/files/list`), upload test fixtures/media (`POST /api/v1/devices/{serial}/files`), and download logs or app artifacts (`GET /api/v1/devices/{serial}/files/pull`) directly inside the remote workspace.
- **Multi-Tab Seamless Stream Pooling & Multi-Viewer Control Coordination**: Opening the same phone across multiple browser tabs (or viewing collaboratively with `Team` teammates) reuses the same low-latency device stream without fighting over encoders, while arbitrating active touch control cleanly.
- **Per-Device `ATDP v1` Driver Overrides**: For legacy/restricted Android handsets with broken H.264 encoders or Unity/game-engine apps with opaque `SurfaceView` trees, bind an authorized external driver (`driver-android-mjpeg-fallback`, `driver-unity-poco`, etc.) to just `stream` or `ui-tree` via **Extensions (`⌘6`)** or `PUT /api/v1/devices/{serial}/driver`.

---

## Tri-Platform Technical Capability & Prerequisites Matrix

Powered by the shipped **`v1.5.13` Trident engines** ([Open-Source Mobile Control Engines](/guide/open-source-engines)): **`aero-android v0.3.2`**, **`aero-ios v0.3.3`**, and **`aero-harmony v0.3.2`**.

| Dimension | Android (`4.4 – 16+`) | iOS (`15 – 27+` & Simulators) | HarmonyOS NEXT (`API 12+ / 5.x+`) |
| :--- | :--- | :--- | :--- |
| **Shipped Engine (`v1.5.13`)** | `aero-android v0.3.2` | `aero-ios v0.3.3` | `aero-harmony v0.3.2` |
| **Video Stream, Audio & Target FPS** | Hardware **H.264 up to 60fps + 48kHz audio** (`scrcpy-server v2.7`, sub-40ms; automatic JPEG fallback or `driver-android-mjpeg-fallback` for restricted ROMs) | **macOS host**: zero-signing **CoreMediaIO 60fps H.264 + 48kHz audio** multi-tab stream pool (Xcode Simulators stream natively); **Linux/Windows host fallback**: **WDA MJPEG ~20–30fps** (no audio) over `usbmuxd` / RSD | Native **H.264 ~30fps** (`startCaptureScreen` push stream over `hdc` with CLI auto-fallback) |
| **Control & External OS Tooling Prerequisites** | Zero-config on macOS/Linux (pure-Go ADB 5037 Smart Socket / `adb`); Windows requires OEM or Google USB driver | **macOS live view/audio**: zero signing via CoreMediaIO; **Touch/control**: managed WDA (macOS + Xcode 1-click signing or iOS 17–27+ `xcrun devicectl` RSD), **iOS 27+ CoreDevice `UniversalHID` / RSD / `axAuditDaemon`**, or zero-signing open-source **ESP32-S3 USB HID** (`hardware/esp32-s3-hid/`); Linux/Windows hosts use WDA / remote Mac WDA or ESP32-S3 HID | Huawei Command Line Tools / DevEco Studio **`hdc`** available in host `PATH` |
| **UI Tree & WebView CDP** | Zero-install 14 KB **`aero-u2.dex`** (`waitIdle=0` fast UI tree + Toast stream) / UIAutomator2 + **Chrome WebView CDP** | WDA XCTest hierarchy & iOS 27+ `axAuditDaemon` + **Safari / WKWebView CDP Inspector** | Persistent **`uitest start-daemon` TCP `8012` RPC** hierarchy + **ArkWeb WebView CDP** |
| **Flutter / Unity / Canvas Fallback** | Flutter `Semantics` widgets appear in native UI trees when enabled; opaque `SurfaceView` / Unity / game canvases fall back to **`driver-unity-poco`** (`ATDP v1` `ui-tree` over TCP `5001`), Pure-Go **Element Snapshot Image Matching** (`locator_first` / `image_only`), or **`assertVisual`** | Same fallback chain (`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`) | Same fallback chain (`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`) |
| **Package Install & Traffic Capture** | `.apk` (with install-time `device-quirks` popup guard) · USB zero-config reverse proxy | `.ipa` / `.app` (signed for physical devices) · LAN Wi-Fi proxy | `.hap` / `.hsp` / `.app` · LAN Wi-Fi proxy |

::: tip Multi-Device Live Wall: Hardware Decoder & Powered USB Hub Guidance
- **Browser Hardware Decoder Budget**: The 2/3/4-column Live Wall decodes concurrent H.264 streams via browser WebCodecs/GPU hardware slots. Most desktop GPUs smoothly sustain **8–16 simultaneous high-bitrate 60fps H.264 feeds** per browser window; when monitoring larger walls, lower tile bitrate/FPS or rely on multi-tab stream pooling.
- **Powered Industrial USB 3.0 Hubs**: Unpowered USB hubs cause voltage drops and periodic `offline` flaps. Use externally powered industrial USB 3.0 hubs (≥ 2.4A/port) and scale across distributed worker nodes when exceeding ~10–15 handsets per host xHCI USB controller (see [Device Lab Hardware BOM](/guide/hardware-lab-bom)).
:::

---

## Quick Troubleshooting

| Symptom | Quick Fix |
| :--- | :--- |
| Device not appearing | Re-plug USB cable, check cable supports data transfer, and confirm trust prompt on phone |
| Black screen on banking/payment page | App set `FLAG_SECURE` — see [Financial App Testing](/guide/financial-security) |
| Older / restricted Android won't stream H.264 | Built-in JPEG fallback activates automatically, or install **`driver-android-mjpeg-fallback`** directly from the 3-Tier Error Card's plugin recommendation |
| Unfamiliar device / ROM anomaly | Click **AI Auto-Diagnose** on the 3-Tier Error Card for joint plugin recommendations, or copy the **AI Plugin Prompt** / prefilled draft to build a tailored driver or rule pack |
