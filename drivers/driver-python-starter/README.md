# ATDP v1 Python Starter Driver (`driver-python-starter`)

**Protocol:** `atdp/1` · **Capabilities:** `["discover", "stream", "control", "ui-tree"]` · **Trust Tier:** `native-process` · **License:** MIT

## Purpose

A clean, self-contained **~130-line pure-Python reference driver** with zero third-party packages. It teaches hardware teams, automotive cockpit OEMs, financial POS vendors, and community contributors how to connect any non-standard physical or virtual device to AeroTest in under 30 minutes.

## Implemented Capabilities

- **`discover`**: Registers a sample virtual device (`starter-sim-001`, `360x640`).
- **`stream`**: Connects to AeroTest's loopback TCP socket (`streamAddr`), sends `FrameScreenMeta (0x04)`, and streams live stdlib-rendered PNG frames (`FrameVideoJPEG 0x07`) with a live cursor indicator at the last tapped coordinate.
- **`control`**: Handles `tap`, `swipe`, `long_press`, `key`, and `text` actions and updates virtual screen state.
- **`ui-tree`**: Returns a full AeroTest `UIHierarchyResult` JSON payload including `#E1`/`#E2` `compactElements` and deterministic `snapshotId`.

## Quick Standalone Smoke Test

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}' \
  '{"jsonrpc":"2.0","id":2,"method":"discover","params":{}}' \
  '{"jsonrpc":"2.0","id":3,"method":"control","params":{"serial":"starter-sim-001","action":"text","text":"hello"}}' \
  '{"jsonrpc":"2.0","id":4,"method":"dump_ui","params":{"serial":"starter-sim-001"}}' \
  | python3 -u drivers/driver-python-starter/driver.py
```

## Adapting to Your Hardware

1. Replace `discover` with your serial/USB/LAN hardware enumeration logic.
2. Replace `render_test_png` in `_stream_worker` with frames grabbed from your framebuffer, HDMI capture card, or H.264 encoder.
3. Forward `control` actions (`tap` / `swipe` / `key` / `text`) to your hardware input bridge.
4. Update `plugin.json` (`id`, `name`, `deviceMatcher`, and `driver.sha256.default`) and drop into `<dataDir>/drivers/<your-driver-id>/` (default `~/.aerotest/data/drivers/<your-driver-id>/`), or drag-and-drop as a `.atplugin`/`.zip` archive in **Extensions → Plugin Center**.
