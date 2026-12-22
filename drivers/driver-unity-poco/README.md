# Unity Engine UI Tree Driver (`driver-unity-poco`)

**Protocol:** `atdp/1` · **Capabilities:** `["ui-tree"]` · **Trust Tier:** `native-process` · **License:** MIT

## Problem Solved

Games and 3D applications built with Unity render their entire scene inside a single `SurfaceView` / `GLSurfaceView` / `MTKView`, so standard Android UIAutomator or iOS accessibility dumps return no individual buttons or HUD widgets.

This official ATDP v1 driver takes over **only the `"ui-tree"` capability**, letting AeroTest's native engine continue handling 60fps H.264 streaming, touch injection, and diagnostics while enriching the Inspector, Recorder, AI Omni-Workbench, and Mobile MCP with full in-engine UI trees (`#E1..#En` + `snapshotId`).

## How It Works

1. When `dump_ui` is called with a device `serial`, optionally runs `adb -s <serial> forward tcp:5001 tcp:5001` (configurable via `port` or `AEROTEST_UNITY_UI_PORT`).
2. Connects over TCP using the standard 4-byte little-endian length-prefixed JSON-RPC 2.0 protocol (`GetScreenSize` + `Dump`).
3. Converts normalized `[pos, size, anchorPoint]` coordinates to physical screen pixel `bounds`, assigns stable `resourceId`/`byAccessibilityId`/`xpath` locators, and computes `#E1..#En` `compactElements` plus a deterministic `snap_<16hex>` `snapshotId`.

## Installation

```bash
mkdir -p ~/.aerotest/data/drivers
cp -R drivers/driver-unity-poco ~/.aerotest/data/drivers/
```

Open AeroTest Studio -> **Extensions (`Cmd+6`)** -> **Plugin Center** (or run `aerotest plugin trust driver-unity-poco`), verify the SHA-256 checksum, authorize the driver, and bind `ui-tree` for your Unity test device (or accept the automatic diagnostic recommendation when `EMPTY_UI_TREE` is detected). You can also drag-and-drop a zipped `.atplugin`/`.zip` archive directly into **Extensions → Plugin Center**.

## Standalone Verification

```bash
printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n{"jsonrpc":"2.0","id":2,"method":"health","params":{}}\n' \
  | python3 -u drivers/driver-unity-poco/driver.py
```
