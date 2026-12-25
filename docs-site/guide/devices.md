# Connect Devices (Android · iOS · HarmonyOS NEXT)

AeroTest automatically discovers connected USB devices across all three mobile platforms — no manual daemon juggling required — unlocking sub-40ms remote control, **multi-tab seamless stream pooling & multi-viewer control arbitration**, **built-in Device File Manager** (browse, upload & download), **persistent screenshot & screen-recording capture with 1-click sharing**, concurrent installs with **install-time popup guard**, and an **adaptive multi-device live wall (2/3/4-column switch, not capped at 2×2) with 1-to-N semantic sync**.

![Multi-Platform Device Hub](/screenshots/en/03-device-hub.png)

---

## Android (4.4 – 15+)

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

## iOS (iOS 17–26 Native Sessions, Physical Devices & Xcode Simulators)

AeroTest natively discovers USB-connected iPhones/iPads — covering legacy models through **iOS 17–26 native sessions** (`xcrun devicectl` Xcode-free WDA launch) — and also supports **macOS Xcode iOS Simulators** alongside a **1-click managed WebDriverAgent (WDA) launcher** on macOS.

1. Connect your iPhone/iPad via USB and tap **Trust This Computer** (or boot an Xcode Simulator on macOS to have it discovered automatically in **Devices (`⌘1`)**).
2. On iOS 16+, enable **Settings → Privacy & Security → Developer Mode**.
3. Click **WDA Setup** on the iOS device card in AeroTest:
   - **Recommended (macOS with Xcode)**: Click **Launch WDA via Local Xcode** to build/sign and start `WebDriverAgentRunner` automatically.
   - **iOS 17–26 Xcode-Free Native Session / Custom WDA**: Launch pre-signed WDA over the native iOS 17–26 RSD/`devicectl` channel without opening Xcode each time, or point AeroTest to a remote Mac WDA endpoint.

::: info Why doesn't AeroTest list nearby Wi-Fi iPhones by default?
Only physically USB-attached iOS devices are listed by default so nearby macOS Continuity devices never pollute your lab pool. Set `AEROTEST_IOS_INCLUDE_WIFI_PAIRED=true` if you explicitly want Wi-Fi paired devices included.
:::

---

## HarmonyOS NEXT (`hdc`)

1. Enable **Developer Options → USB Debugging** on the HarmonyOS NEXT device.
2. Ensure `hdc` (from Command Line Tools / DevEco Studio) is available in your host `PATH`, then plug in the phone over USB.
3. AeroTest automatically discovers the device and unlocks:
   - Live screen control & touch/key injection
   - `.hap` / `.hsp` package installation & app launching
   - Unified UI hierarchy inspection (`uitest`)
   - ArkWeb WebView CDP inspection, Browser F12 DevTools & AI/MCP H5 automation
   - Transparent remote HDC port tunneling (`aerotest connect <udid> --target harmony_hdc`)
   - Real-time `hilog` logs and interactive `hdc shell`

---

## Device File Manager, Multi-Tab Stream Pool & Custom Driver Overrides

- **Built-in Device File Manager (`Remote · ⌘3`)**: Browse device directories (`GET /api/v1/devices/{serial}/files/list`), upload test fixtures/media (`POST /api/v1/devices/{serial}/files`), and download logs or app artifacts (`GET /api/v1/devices/{serial}/files/pull`) directly inside the remote workspace.
- **Multi-Tab Seamless Stream Pooling & Multi-Viewer Control Coordination**: Opening the same phone across multiple browser tabs (or viewing collaboratively with `Team` teammates) reuses the same low-latency device stream without fighting over encoders, while arbitrating active touch control cleanly.
- **Per-Device `ATDP v1` Driver Overrides**: For legacy/restricted Android handsets with broken H.264 encoders or Unity/game-engine apps with opaque `SurfaceView` trees, bind an authorized external driver (`driver-android-mjpeg-fallback`, `driver-unity-poco`, etc.) to just `stream` or `ui-tree` via **Extensions (`⌘6`)** or `PUT /api/v1/devices/{serial}/driver`.

---

## Tri-Platform Technical Capability & Prerequisites Matrix

| Dimension | Android (`4.4 – 15+`) | iOS (`15 – 26` & Simulators) | HarmonyOS NEXT (`5.x+`) |
| :--- | :--- | :--- | :--- |
| **Video Stream & Target FPS** | Hardware **H.264 up to 60fps** (sub-40ms; automatic JPEG fallback or `driver-android-mjpeg-fallback` for restricted ROMs) | **WDA MJPEG ~20–30fps** over USB `usbmuxd` / iOS 17–26 RSD tunnel (Xcode Simulators stream natively on macOS) | **H.264 ~30fps** via native Harmony screen service over `hdc` |
| **External OS Tooling Prerequisites** | Zero-config on macOS/Linux (native ADB protocol / `adb`); Windows requires OEM or Google USB driver | macOS + Xcode required for 1-click WDA signing & launch; iOS 17–26 supports `xcrun devicectl` Xcode-free sessions (Linux/Windows hosts connect to a macOS WDA worker) | Huawei Command Line Tools / DevEco Studio **`hdc`** available in host `PATH` |
| **UI Tree & WebView CDP** | Accessibility / UIAutomator2 + Chrome WebView CDP | WDA XCTest hierarchy + Safari / WKWebView Inspector | `uitest` hierarchy + ArkWeb WebView CDP |
| **Flutter / Unity / Canvas Fallback** | Flutter `Semantics` widgets appear in native UI trees when enabled; opaque `SurfaceView` / Unity / game canvases fall back to **`driver-unity-poco`** (`ATDP v1` `ui-tree` over TCP `5001`), Pure-Go **Element Snapshot Image Matching** (`locator_first` / `image_only`), or **`assertVisual`** | Same fallback chain (`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`) | Same fallback chain (`Semantics` → `driver-unity-poco` / `locator_first` / `image_only` / `assertVisual`) |
| **Package Install & Traffic Capture** | `.apk` (with install-time `device-quirks` popup guard) · USB zero-config reverse proxy | `.ipa` / `.app` (signed for physical devices) · LAN Wi-Fi proxy | `.hap` / `.hsp` · LAN Wi-Fi proxy |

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
