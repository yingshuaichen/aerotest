# AeroTest Open Device Drivers (`ATDP v1` · MIT)

This directory hosts **official MIT-licensed external device drivers**, the **ATDP v1 protocol specification**, and **zero-dependency Driver SDKs** in Python, TypeScript, and Go.

With **ATDP v1 (AeroTest Device Driver Protocol v1)**, hardware teams, OEMs, automotive/cockpit engineers, game studios, and community contributors can plug any physical or virtual device — or override just one broken capability (such as `stream` or `ui-tree`) — into AeroTest in under 30 minutes, with zero core recompilation.

---

## Official Open-Source Drivers (3)

| Driver ID | Capabilities | Best For | Diagnostic Triggers |
| :--- | :--- | :--- | :--- |
| **[`driver-android-mjpeg-fallback`](./driver-android-mjpeg-fallback/)** | `["stream"]` | Legacy or heavily customized Android ROMs where hardware H.264 video encoding is blocked or renders black frames. Falls back cleanly to `adb exec-out screencap -p` streamed over ATDP v1 binary frames. | `H264_ENCODER_FAILED`, `BLACK_SCREEN`, `H264_DECODE_ERROR`, `FLAG_SECURE`, `STREAM_DISCONNECTED` |
| **[`driver-python-starter`](./driver-python-starter/)** | `["discover", "stream", "control", "ui-tree"]` | Clean ~130-line pure-Python reference driver implementing every major ATDP v1 capability. Ideal starting template for automotive head-units, POS/kiosk terminals, IoT boards, and custom simulators. | `DRIVER_NOT_FOUND`, `UNSUPPORTED_DEVICE`, `CUSTOM_PROTOCOL` |
| **[`driver-unity-poco`](./driver-unity-poco/)** | `["ui-tree"]` | Unity & game-engine apps where Android/iOS native accessibility trees only show a single opaque `SurfaceView`. Connects over TCP JSON-RPC (default port `5001`) and maps the live engine hierarchy into AeroTest `UIHierarchyResult` (`#E1..#En` + `snapshotId`). | `EMPTY_UI_TREE`, `UI_TREE_EMPTY`, `GAME_CANVAS_ONLY`, `SURFACEVIEW_NO_NODES`, `UNITY_POCO` |

---

## Protocol Specification & Multi-Language SDKs

- **Protocol Spec**: [`ATDP-v1-SPEC.md`](./ATDP-v1-SPEC.md) — Dual-channel architecture (`stdin/stdout` NDJSON JSON-RPC 2.0 + local loopback TCP 12-byte binary frames), 3-tier trust chain, all 10 RPC methods, and golden binary test vectors.
- **Zero-Dependency Driver SDKs ([`sdk/`](./sdk/))**:
  - [`sdk/atdp_sdk.py`](./sdk/atdp_sdk.py) — Python 3 standard-library SDK (zero pip dependencies).
  - [`sdk/atdp_sdk.ts`](./sdk/atdp_sdk.ts) — TypeScript / Node.js zero-dependency SDK (`node:net`, `node:readline`).
  - [`sdk/atdp_sdk.go`](./sdk/atdp_sdk.go) — Go standard-library single-file SDK & runnable reference example.

---

## Quick Local Installation & Testing

1. **Install a driver locally** (or drag-and-drop a `.atplugin`/`.zip` archive in **Extensions → Plugin Center**):
   ```bash
   mkdir -p ~/.aerotest/data/drivers
   cp -R drivers/driver-android-mjpeg-fallback ~/.aerotest/data/drivers/
   ```
   > When using a custom `--data-dir` / `AEROTEST_DATA_DIR` (or `aerotest-agent --data-dir <dir>` on remote worker nodes), install under `<dataDir>/drivers/<driver-id>/`.
2. **Authorize & Reload in AeroTest Studio or CLI**:
   - Open AeroTest Studio -> **Extensions (`Cmd+6`)** -> **Plugin Center** (or run `aerotest plugin list --drivers` / `aerotest plugin trust <driver-id>`).
   - Drivers run under **Tier C (`native-process`)**: verify the SHA-256 digest shown in the Extensions view, authorize the driver (`POST /api/v1/drivers/{id}/trust`), and bind it to a device (`PUT /api/v1/devices/{serial}/driver`) — or let AeroTest's diagnostic guidance recommend it automatically when a device triggers `BLACK_SCREEN` or `EMPTY_UI_TREE`.
3. **Standalone CLI smoke test (no AeroTest server needed)**:
   ```bash
   printf '{"jsonrpc":"2.0","id":1,"method":"handshake","params":{"protocol":"atdp/1"}}\n{"jsonrpc":"2.0","id":2,"method":"health","params":{}}\n' \
     | python3 -u drivers/driver-python-starter/driver.py
   ```

---

## Build Your Own Driver in 30 Minutes

1. Copy [`drivers/driver-python-starter/`](./driver-python-starter/) (or use [`drivers/sdk/atdp_sdk.ts`](./sdk/atdp_sdk.ts) / [`drivers/sdk/atdp_sdk.go`](./sdk/atdp_sdk.go)).
2. Declare only the `capabilities` you actually want to take over in `plugin.json` — AeroTest keeps using its built-in high-performance engines for all other capabilities.
3. Compute the entrypoint SHA-256 (`shasum -a 256 driver.py`) and record it in `plugin.json` under `driver.sha256.default`.
4. Submit a Pull Request to `yingshuaichen/aerotest` adding your driver folder and an entry in root [`registry.json`](../registry.json). See the full [Plugin & Driver Authoring Guide](https://yingshuaichen.github.io/aerotest/guide/plugin-authoring) ([简体中文](https://yingshuaichen.github.io/aerotest/zh/guide/plugin-authoring)).
