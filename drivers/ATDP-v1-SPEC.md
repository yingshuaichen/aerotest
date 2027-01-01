# AeroTest Device Driver Protocol v1 (`ATDP v1`) Specification

**Status:** Stable (`atdp/1`) · **License:** MIT  
**Target:** External native-process device drivers for AeroTest (`aerotest` / `aerotest-agent`)

---

## 1. Overview & Design Goals

**ATDP v1** (`atdp/1`) is AeroTest's open, language-agnostic device driver protocol. It enables hardware vendors, game studios, automotive OEMs, POS/kiosk makers, and community contributors to plug any physical or virtual device into AeroTest **without touching or recompiling the closed-source AeroTest core binary**.

Core architectural principles:

1. **Process Isolation**: Every external driver runs as an independent child process managed by `aerotest-agent`, never in-process via FFI/DLL/CGo. A driver crash can never take down the host agent or other devices.
2. **Per-Capability Takeover**: A driver may claim **all** capabilities (`discover`, `stream`, `control`, `install`, `ui-tree`, `logs`) or override **just a single capability** (e.g. `["stream"]` only for legacy hardware-encoder fallback, or `["ui-tree"]` only for Unity/game-engine UI inspection) while built-in drivers keep handling everything else.
3. **Dual-Channel Architecture**:
   - **Channel A (Control Plane)**: Line-delimited JSON-RPC 2.0 over `stdin` / `stdout` (NDJSON). All driver logs MUST go to `stderr`.
   - **Channel B (Media Data Plane)**: High-throughput raw binary stream over a local loopback TCP socket (`127.0.0.1:<port>`) carrying the exact **12-byte big-endian AeroTest binary frame header** defined in AeroTest's core `protocol` package (`frame.go`).
4. **Strict Three-Tier Security & Trust Chain**: Native drivers are isolated under Tier C (`native-process`) with SHA-256 verification and explicit authorization before execution.

```text
+-------------------------------------------------------------------+
|  aerotest / aerotest-agent (Host Supervisor)                      |
|                                                                   |
|  1. Verify plugin.json + SHA-256 + Trust State (Tier C)           |
|  2. Spawn driver process with clean env                           |
|  3. Channel A: stdin / stdout  <--->  JSON-RPC 2.0 (NDJSON)       |
|  4. Channel B: 127.0.0.1:<port> <---  TCP Length + 12B Frame      |
+-------------------------------------------------------------------+
                 |                                 ^
        Control RPC (UTF-8)                Binary Media Frames
                 v                                 |
+-------------------------------------------------------------------+
|  External ATDP v1 Driver Process (Python / Go / TypeScript / ...) |
|  - Logs strictly to stderr                                        |
|  - Zero network exposure outside 127.0.0.1                        |
+-------------------------------------------------------------------+
```

---

## 2. Three-Tier Plugin Security & Trust Chain

AeroTest classifies all extensions into **3 security tiers** (`trustTier`) across **5 marketplace categories** (`category`):

| Trust Tier | `trustTier` Value | Applicable Categories | Isolation & Verification Policy |
| :--- | :--- | :--- | :--- |
| **Tier A · Declarative** | `"declarative"` | `rom-quirks`, `automation-step` (presets/YAML) | Pure declarative JSON/YAML data. Zero code execution; hot-reloaded safely on the fly. |
| **Tier B · Sandboxed** | `"sandbox"` | `studio-panel`, `integration` | Runs inside a restricted browser `iframe` (`sandbox="allow-scripts"`) or safe outbound HTTP webhook with strict permission allowlists (`device:read`, `ui-tree:read`, etc.). |
| **Tier C · Native Process** | `"native-process"` | `device-driver` | Runs as a supervised OS child process communicating only via `stdio` + `127.0.0.1` loopback TCP. Governed by 4 runtime trust states below. |

### Tier C Runtime Trust States (`DriverTrustState`)

| State | Meaning | Execution Behavior |
| :--- | :--- | :--- |
| `official_verified` | Official marketplace driver whose entrypoint SHA-256 matches its Ed25519 signature (`aerotest-atdp-v1\nid=...\nversion=...\nsha256=...\n`). | Ready to start upon enablement. |
| `user_authorized` | Community or custom local driver explicitly authorized by the local operator / workspace admin, persisted atomically in `<dataDir>/trusted-drivers.json` (`{id -> sha256}`). | Allowed to run until the file digest changes. |
| `untrusted` | Newly dropped local driver not yet explicitly authorized by the operator. | Discovered in UI, **blocked from executing** until explicitly authorized. |
| `hash_mismatch` | Entrypoint file on disk no longer matches the recorded SHA-256 checksum. | **Immediately blocked** with a tamper/drift alert until re-audited and re-authorized. |

---

## 3. Driver Manifest (`plugin.json`)

Each ATDP v1 driver resides in its own directory (installed under `<dataDir>/drivers/<driver-id>/`, default `~/.aerotest/data/drivers/driver-android-mjpeg-fallback/`) containing a `plugin.json` manifest:

```json
{
  "id": "driver-android-mjpeg-fallback",
  "name": "Android MJPEG Screencap Fallback Driver",
  "version": "1.0.0",
  "author": "AeroTest Ecosystem",
  "kind": "device-driver",
  "category": "device-driver",
  "trustTier": "native-process",
  "description": "Streams Android screens via adb screencap over ATDP v1 when hardware H.264 video encoding is blocked or renders black frames.",
  "enabled": true,
  "exposeToMcp": false,
  "capabilities": ["stream"],
  "deviceMatcher": {
    "platforms": ["android"],
    "brands": ["*"],
    "models": ["*"],
    "priority": 40
  },
  "diagnosticTriggers": [
    "H264_ENCODER_FAILED",
    "BLACK_SCREEN",
    "H264_DECODE_ERROR",
    "FLAG_SECURE",
    "STREAM_DISCONNECTED"
  ],
  "driver": {
    "protocol": "atdp/1",
    "runtime": "python3",
    "entry": {
      "default": "driver.py",
      "darwin-arm64": "driver.py",
      "darwin-amd64": "driver.py",
      "linux-amd64": "driver.py",
      "windows-amd64": "driver.py"
    },
    "args": ["-u"],
    "sha256": {
      "default": "<64-char-lowercase-hex-sha256>"
    }
  }
}
```

### Standard Capability Identifiers (`capabilities`)

| Capability | Responsibility | Relevant ATDP RPC Methods |
| :--- | :--- | :--- |
| `discover` | Enumerate attached physical, network, or virtual devices | `discover` |
| `stream` | Push real-time H.264 or JPEG/PNG screen frames over loopback TCP | `session.start`, `session.stop`, `session.quality`, `session.keyframe` |
| `control` | Inject touch, swipe, key events, UTF-8 text, clipboard, hardware shortcuts | `control` |
| `install` | Install application packages onto the device | `install_app` |
| `ui-tree` | Dump structured UI hierarchy trees (`UIHierarchyResult` + `#E1..#En`) | `dump_ui` |
| `logs` | Stream device diagnostics / engine logs | *(reserved / optional)* |

### Standard `diagnosticTriggers` Codes

When AeroTest detects a device anomaly on the canvas or in `aerotest doctor`, it matches the diagnostic trigger code against `registry.json` to guide the user to install the matching open-source driver, ROM rule pack, or companion panel:

| Trigger Code | Condition | Recommended Ecosystem Extension |
| :--- | :--- | :--- |
| `BLACK_SCREEN` / `H264_ENCODER_FAILED` | Hardware H.264 encoder fails, is blocked by ROM, or renders persistent black frames | `driver-android-mjpeg-fallback` |
| `H264_DECODE_ERROR` / `STREAM_DISCONNECTED` | Stream drops or fails to decode under restricted hardware/HTTP environments | `driver-android-mjpeg-fallback` |
| `EMPTY_UI_TREE` / `UI_TREE_EMPTY` | Native UI dump returns only a single `SurfaceView` / `GLSurfaceView` | `driver-unity-poco` |
| `GAME_CANVAS_ONLY` / `SURFACEVIEW_NO_NODES` | Foreground activity renders through a game engine canvas | `driver-unity-poco` |
| `DRIVER_NOT_FOUND` / `UNSUPPORTED_DEVICE` | Non-standard embedded / automotive / POS target connected | `driver-python-starter` |
| `INSTALL_CONFIRM_POPUP` / `USB_INSTALL_BLOCKED` | OEM ROM blocks silent package install with confirmation dialog | `quirks-*` / `rom-compat-doctor` |
| `TOUCH_INJECT_DENIED` / `PERMISSION_POPUP` | OEM ROM blocks input injection or triggers blocking system dialogs | `quirks-*` / `popup-guard` / `rom-compat-doctor` |
| `WDA_LAUNCH_FAILED` / `HDC_CONNECT_FAILED` | iOS 17–26 WDA/tunnel or HarmonyOS NEXT `hdc` setup requires guided repair | `ios-harmony-bridge-helper` |

---

## 4. Channel A — Control Plane (Stdio NDJSON JSON-RPC 2.0)

### Transport Framing

- **Encoding**: UTF-8 JSON objects terminated by `\n` (LF). One JSON-RPC message per line.
- **Request (`Host -> Driver`, on `stdin`)**:
  ```json
  {"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1","hostVersion":"1.5.11"}}
  ```
- **Success Response (`Driver -> Host`, on `stdout`)**:
  ```json
  {"jsonrpc":"2.0","id":1,"result":{"protocol":"atdp/1","driverId":"driver-python-starter","version":"1.0.0","capabilities":["discover","stream","control","ui-tree"]}}
  ```
- **Error Response (`Driver -> Host`, on `stdout`)**:
  ```json
  {"jsonrpc":"2.0","id":1,"error":{"code":-32601,"message":"method not supported: install_app"}}
  ```
- **Rule**: Drivers MUST write all debug logs to `stderr` and flush `stdout` after every JSON line.

### Standard JSON-RPC Error Codes

| Code | Meaning |
| :--- | :--- |
| `-32700` | Parse error (invalid JSON line) |
| `-32600` | Invalid request |
| `-32601` | Method not found / capability not implemented |
| `-32602` | Invalid params |
| `-32603` | Internal driver error |
| `-32001` | Device offline or unreachable |
| `-32002` | Stream socket connection failed |
| `-32003` | Session not found |
| `-32004` | Action or timeout exceeded |

---

### Method Reference (10 Standard RPC Methods)

#### 4.1 `handshake` *(Required)*

Called immediately after process launch to negotiate protocol version and confirm live capabilities.

- **Params**:
  ```json
  {
    "protocol": "atdp/1",
    "hostVersion": "1.5.11",
    "agentId": "local-agent"
  }
  ```
- **Result**:
  ```json
  {
    "protocol": "atdp/1",
    "driverId": "driver-android-mjpeg-fallback",
    "driverName": "Android MJPEG Screencap Fallback Driver",
    "version": "1.0.0",
    "capabilities": ["stream"],
    "pid": 48210
  }
  ```

#### 4.2 `discover` *(Required when `"discover"` in capabilities)*

Returns currently visible devices managed by this driver.

- **Params**: `{}`
- **Result**:
  ```json
  {
    "devices": [
      {
        "serial": "starter-sim-001",
        "platform": "custom",
        "connectionType": "virtual",
        "brand": "AeroTest",
        "model": "Starter Virtual Device",
        "osVersion": "1.0",
        "width": 720,
        "height": 1280,
        "battery": 100,
        "state": "IDLE"
      }
    ]
  }
  ```

#### 4.3 `session.start` *(Required when `"stream"` in capabilities)*

Starts streaming a device's screen to the host-allocated local loopback TCP listener (`streamAddr`).

- **Params**:
  ```json
  {
    "sessionId": "sess_01JABC...",
    "serial": "R5CT123456",
    "platform": "android",
    "physicalWidth": 1080,
    "physicalHeight": 2400,
    "streamHost": "127.0.0.1",
    "streamPort": 54321,
    "streamAddr": "127.0.0.1:54321",
    "quality": {
      "maxSize": 720,
      "bitRate": 3000000,
      "maxFps": 15
    }
  }
  ```
- **Result**:
  ```json
  {
    "sessionId": "sess_01JABC...",
    "accepted": true,
    "codec": "jpeg",
    "width": 720,
    "height": 1600
  }
  ```
- **Behavior**: The driver dials `streamAddr` (or `streamHost:streamPort`, which MUST resolve to loopback `127.0.0.1` / `::1`), immediately emits an initial length-prefixed `FrameScreenMeta` (`0x04`) frame, then continuously emits length-prefixed `FrameVideoJPEG` (`0x07`) or H.264 frames (`0x01`, `0x02`, `0x03`) until `session.stop` is received or the TCP socket closes. Returning `"accepted": true` is required by the host supervisor.

#### 4.4 `session.stop` *(Required when `"stream"` in capabilities)*

Gracefully terminates an active streaming session and closes its loopback TCP socket.

- **Params**:
  ```json
  {
    "sessionId": "sess_01JABC...",
    "serial": "R5CT123456"
  }
  ```
- **Result**: `{"ok": true}`

#### 4.5 `session.quality` *(Optional for `"stream"`)*

Adjusts streaming parameters dynamically without tearing down the session.

- **Params**:
  ```json
  {
    "sessionId": "sess_01JABC...",
    "serial": "R5CT123456",
    "quality": {
      "maxSize": 544,
      "bitRate": 1500000,
      "maxFps": 10
    }
  }
  ```
- **Result**: `{"ok": true}`

#### 4.6 `session.keyframe` *(Optional for `"stream"`)*

Requests an immediate keyframe (IDR for H.264, or immediate fresh capture for MJPEG) so newly attached viewers render immediately.

- **Params**:
  ```json
  {
    "sessionId": "sess_01JABC..."
  }
  ```
- **Result**: `{"ok": true}`

#### 4.7 `control` *(Required when `"control"` in capabilities)*

Executes a single interaction event on the target device.

- **Params**:
  ```json
  {
    "sessionId": "sess_01JABC...",
    "serial": "starter-sim-001",
    "action": "touch",
    "data": {
      "action": 0,
      "pointerId": 1,
      "x": 360,
      "y": 640,
      "screenWidth": 720,
      "screenHeight": 1280,
      "pressure": 65535
    }
  }
  ```
  Supported `action` values forwarded by the host: `"touch"`, `"scroll"`, `"key"`, `"text"`, `"clipboard"`, `"device_command"` (drivers may also accept high-level `"tap"` / `"swipe"` / `"long_press"` for direct CLI use).
- **Result**: `{"ok": true}`

#### 4.8 `install_app` *(Required when `"install"` in capabilities)*

Installs an application package located on the host filesystem.

- **Params**:
  ```json
  {
    "serial": "R5CT123456",
    "filePath": "/tmp/aerotest-uploads/app-release.apk",
    "reinstall": true,
    "grantPermissions": true
  }
  ```
- **Result**:
  ```json
  {
    "ok": true,
    "packageName": "com.example.app",
    "message": "installed"
  }
  ```

#### 4.9 `dump_ui` *(Required when `"ui-tree"` in capabilities)*

Captures the live UI hierarchy and returns an AeroTest `UIHierarchyResult` JSON payload.

- **Params**:
  ```json
  {
    "serial": "R5CT123456",
    "fallbackWidth": 1080,
    "fallbackHeight": 2400
  }
  ```
- **Result**: Strictly conforms to AeroTest `protocol.UIHierarchyResult`:
  ```json
  {
    "serial": "R5CT123456",
    "windowTitle": "UnityMainScene",
    "width": 1080,
    "height": 2400,
    "dumpSource": "driver-unity-poco",
    "capturedAt": 1766387761000,
    "snapshotId": "snap_9a1b2c3d4e5f6789",
    "compactElements": [
      {
        "ref": "#E1",
        "alias": "@e1",
        "nodeId": "0.0",
        "text": "Start Game",
        "contentDesc": "PlayButton",
        "resourceId": "Canvas/MainMenu/PlayButton",
        "className": "UnityEngine.UI.Button",
        "clickable": true,
        "editable": false,
        "scrollable": false,
        "bounds": { "left": 340, "top": 1080, "right": 740, "bottom": 1220 },
        "centerX": 540,
        "centerY": 1150,
        "recommendedStrategy": "id",
        "recommendedSelector": "Canvas/MainMenu/PlayButton",
        "recommendedUnique": true
      }
    ],
    "root": {
      "id": "0",
      "index": 0,
      "className": "hierarchy",
      "packageName": "com.example.game",
      "resourceId": "",
      "text": "",
      "contentDesc": "",
      "checkable": false,
      "checked": false,
      "clickable": false,
      "enabled": true,
      "focusable": false,
      "scrollable": false,
      "selected": false,
      "bounds": { "left": 0, "top": 0, "right": 1080, "bottom": 2400 },
      "locators": {
        "xpath": "/hierarchy",
        "semanticFingerprint": ""
      },
      "children": []
    }
  }
  ```
  > **Tip**: If a driver returns only `root` (omitting `snapshotId` and `compactElements`), the AeroTest host automatically computes `#E1..#En` refs and `snap_<16hex>` via `EnsureUIHierarchyEnriched`. Computing them inside the driver (as `driver-unity-poco` and `driver-python-starter` do) guarantees instant deterministic refs even when invoked standalone.

#### 4.10 `health` *(Required)*

Polled periodically by the host supervisor watchdog (default every 10s).

- **Params**: `{}`
- **Result**:
  ```json
  {
    "ok": true,
    "status": "healthy",
    "timestamp": 1766387761000,
    "activeSessions": 1,
    "uptimeSec": 128
  }
  ```

---

## 5. Channel B — Binary Media Plane (Loopback TCP Socket)

Channel B carries **exact AeroTest v1 binary frames** (100% byte-for-byte identical to `packages/protocol/go/frame.go`) over a local loopback TCP socket (`127.0.0.1:<port>`).

### 5.1 TCP Record Framing (Over Stream Socket)

Because TCP is a byte stream without message boundaries, each binary frame written to the loopback socket is preceded by a **4-byte big-endian unsigned integer (`FrameLength`)**:

```text
 0                   1                   2                   3
 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                     FrameLength (uint32 BE)                   |  = 12 + len(Payload)
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
| Version (0x01)|  Type (uint8) |         Flags (uint16 BE)     |  AeroTest 12-byte
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+  FrameHeader
|                                                               |  (frame.go)
+                     TimestampUs (uint64 BE)                   +
|                                                               |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
|                        Payload (N bytes)                      |  N = FrameLength - 12
|                              ...                              |
+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+-+
```

- **Maximum `FrameLength`**: `16,777,216` bytes (`16 MiB`). Frames shorter than `12` bytes or exceeding `16 MiB` are rejected by the host.
- **Immediate Binary Stream (Zero Preamble)**: Because the host binds a dedicated ephemeral `127.0.0.1:0` TCP listener per streaming session, the driver enters `[4-byte BE FrameLength][12-byte FrameHeader][Payload]` binary framing immediately upon TCP connect — no text handshake preamble is written onto the media socket.
- **Zero-Copy Host Forwarding**: After stripping the 4-byte `FrameLength`, the remaining `12 + N` bytes are an exact `protocol.EncodeFrame(...)` buffer ready for `protocol.DecodeFrame` and direct WebSocket/WebRTC relay with zero Base64 and zero re-encoding.

### 5.2 AeroTest 12-Byte Binary Frame Header (`packages/protocol/go/frame.go`)

All multi-byte integers are **Big-Endian (network byte order)**.

| Byte Offset | Size | Field | Type | Description |
| :--- | :--- | :--- | :--- | :--- |
| `0` | 1 B | `Version` | `uint8` | Protocol version. MUST be `0x01` (`ProtocolVersion = 1`). |
| `1` | 1 B | `Type` | `uint8` | `FrameType` enum (`0x01..0x09` upstream, `0x10..0x17` downstream). |
| `2..3` | 2 B | `Flags` | `uint16 BE` | Frame-specific flags (rotation degrees for `0x04`, action enum for `0x10`/`0x12`, `0` for `0x07`). |
| `4..11` | 8 B | `TimestampUs` | `uint64 BE` | Presentation or event timestamp in microseconds (`UnixMicro`). |
| `12..` | N B | `Payload` | `[]byte` | Frame-type-specific raw binary payload. |

### 5.3 Complete `FrameType` Constants (Exact Match to `frame.go`)

#### Upstream (`Driver -> Agent -> Server -> Web`)

| Hex | Constant Name | `Flags` | Payload Layout |
| :--- | :--- | :--- | :--- |
| `0x01` | `FrameVideoConfig` | Rotation / `0` | Raw H.264 SPS/PPS Annex-B NAL units (`00 00 00 01 ...`) |
| `0x02` | `FrameVideoKeyframe` | `0` | Raw H.264 IDR keyframe Annex-B NAL units |
| `0x03` | `FrameVideoPFrame` | `0` | Raw H.264 P/B frame Annex-B NAL units |
| `0x04` | `FrameScreenMeta` | `Rotation` (`0`/`90`/`180`/`270`) | **8 bytes BE**: `CodedWidth(u16) \| CodedHeight(u16) \| PhysicalWidth(u16) \| PhysicalHeight(u16)` |
| `0x05` | `FrameClipboardEvent` | `0` | UTF-8 clipboard text bytes |
| `0x06` | `FramePong` | `0` | Empty (0 bytes); echoes `TimestampUs` from `FramePing` |
| `0x07` | `FrameVideoJPEG` | `0` | Complete single-frame JPEG (or PNG fallback) image bytes |
| `0x08` | `FrameAudioConfig` | `0` | **8 bytes BE**: `SampleRate(u32) \| Channels(u16) \| Codec(u16)` (`1` = PCM S16LE, `2` = Opus) |
| `0x09` | `FrameAudioPacket` | `0` | Raw encoded audio packet bytes |

#### Downstream (`Web -> Server -> Agent -> Driver`, Optional Bidirectional Socket)

| Hex | Constant Name | `Flags` | Payload Layout |
| :--- | :--- | :--- | :--- |
| `0x10` | `FrameTouchEvent` | `TouchAction` (`0`=Down, `1`=Up, `2`=Move, `3`=Cancel) | **14 bytes BE**: `PointerID(u32) \| X(u16) \| Y(u16) \| ScreenW(u16) \| ScreenH(u16) \| Pressure(u16)` |
| `0x11` | `FrameScrollEvent` | `0` | **16 bytes BE**: `X(u16) \| Y(u16) \| ScreenW(u16) \| ScreenH(u16) \| HScroll(i32) \| VScroll(i32)` |
| `0x12` | `FrameKeyEvent` | `KeyAction` (`0`=Down, `1`=Up, `2`=Click) | **8 bytes BE**: `KeyCode(u32) \| MetaState(u32)` |
| `0x13` | `FrameTextInject` | `0` | UTF-8 text bytes |
| `0x14` | `FrameSetClipboard` | `1` = paste immediately, `0` = set only | UTF-8 clipboard text bytes |
| `0x15` | `FrameSetQuality` | `MaxFPS` (`uint16`) | **6 bytes BE**: `MaxSize(u16) \| BitRate(u32)` |
| `0x16` | `FramePing` | `0` | Empty (0 bytes) |
| `0x17` | `FrameDeviceCommand` | `DeviceCommandType` (`1`=Rotate, `2`=PowerOff, `3`=PowerOn, `4`=Notifications, `5`=Vol+, `6`=Vol-, `7`=Mute) | Empty (0 bytes) |

### 5.4 Golden Test Vectors (Byte-Exact Compatibility with `frame_test.go`)

Every ATDP v1 SDK and driver implementation MUST reproduce these exact hex sequences for the 12-byte frame + payload (before prepending the 4-byte TCP `FrameLength`):

1. **`FrameScreenMeta`** (`Rotation=90`, `CodedWidth=576`, `CodedHeight=1440`, `PhysicalWidth=576`, `PhysicalHeight=1440`, `TimestampUs=1_000_000`):
   ```text
   0104005a00000000000f4240024005a0024005a0
   ```
   With 4-byte TCP length prefix (`20` = `0x00000014`):
   ```text
   000000140104005a00000000000f4240024005a0024005a0
   ```

2. **`FrameTouchEvent`** (`Action=DOWN(0)`, `PointerID=1`, `X=288`, `Y=720`, `ScreenW=576`, `ScreenH=1440`, `Pressure=65535`, `TimestampUs=2_000_000`):
   ```text
   0110000000000000001e848000000001012002d0024005a0ffff
   ```

---

## 6. Process Lifecycle, Watchdog & Graceful Degradation

1. **Startup & Handshake**: Host spawns the driver and invokes `handshake` with a 5-second timeout. If `handshake` fails or returns an unsupported protocol, the driver is marked degraded.
2. **Heartbeat Watchdog**: Host calls `health` periodically. Missed heartbeats or unexpected process exit trigger exponential backoff restarts (`1s -> 2s -> 4s`, up to 3 restarts in 60s).
3. **Circuit Breaker & Automatic Fallback**: If a driver exceeds its restart budget, it enters `degraded: true` and AeroTest automatically falls back to built-in native drivers for unaffected capabilities so the device remains usable.
4. **Clean Shutdown**: Closing `stdin` (EOF) or sending `SIGTERM` instructs the driver to stop all active sessions, close loopback sockets, and exit cleanly with code `0`.
