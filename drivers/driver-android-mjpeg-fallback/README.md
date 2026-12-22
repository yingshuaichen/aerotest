# Android MJPEG Screencap Fallback Driver (`driver-android-mjpeg-fallback`)

**Protocol:** `atdp/1` · **Capabilities:** `["stream"]` · **Trust Tier:** `native-process` · **License:** MIT

## Problem Solved

Some legacy Android devices (Android 4.4–8.x), low-cost chipsets, or heavily locked-down OEM/enterprise ROMs block hardware H.264 screen-encoding daemons or output persistent black frames.

This official ATDP v1 driver takes over **only the `"stream"` capability**, leaving device discovery, touch/key injection, app installation, UI hierarchy inspection, and diagnostics on AeroTest's fast native Android engine.

## How It Works

1. Speaks Stdio NDJSON JSON-RPC 2.0 (`handshake`, `session.start`, `session.stop`, `session.quality`, `session.keyframe`, `health`).
2. Connects to the host-allocated loopback TCP socket (`127.0.0.1:<port>`).
3. Captures frames via `adb -s <serial> exec-out screencap -p`, automatically repairing CRLF mangling on older ADB builds, parses physical screen dimensions from PNG `IHDR`, and emits exact AeroTest 12-byte big-endian `FrameScreenMeta (0x04)` + `FrameVideoJPEG (0x07)` packets (automatically transcoding to compact JPEG quality 75 when optional `Pillow` is installed, or streaming raw PNG with zero external dependencies).

## Installation

```bash
mkdir -p ~/.aerotest/data/drivers
cp -R drivers/driver-android-mjpeg-fallback ~/.aerotest/data/drivers/
```

Then open AeroTest Studio -> **Extensions (`Cmd+6`)** -> **Plugin Center** (or run `aerotest plugin trust driver-android-mjpeg-fallback`), verify the SHA-256 checksum, authorize the driver, and bind `stream` for the target device (or accept the automatic diagnostic prompt when `BLACK_SCREEN` / `H264_ENCODER_FAILED` is detected). You can also drag-and-drop a zipped `.atplugin`/`.zip` archive directly into **Extensions → Plugin Center**.

## Standalone Verification

```bash
printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n{"jsonrpc":"2.0","id":2,"method":"health","params":{}}\n' \
  | python3 -u drivers/driver-android-mjpeg-fallback/driver.py
```
