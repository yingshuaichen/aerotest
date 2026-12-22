#!/usr/bin/env python3
"""ATDP v1 Official Driver: Unity Engine UI Tree Inspector (`driver-unity-poco`).

Takes over ONLY the `["ui-tree"]` capability for Unity and game-engine apps where
native OS accessibility dumps expose only an opaque `SurfaceView` / `GLSurfaceView`.
Connects over TCP JSON-RPC (default port 5001, with optional automatic `adb forward`)
and transforms the live engine UI hierarchy into AeroTest's standard `UIHierarchyResult`
schema with physical pixel bounds, `#E1..#En` compact element refs, and deterministic
`snapshotId`.

Zero external dependencies (Python 3 standard library only). License: MIT.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import time
from typing import Any, Dict, List, Optional, Tuple

ATDP_PROTOCOL_V1 = "atdp/1"
DRIVER_ID = "driver-unity-poco"
DRIVER_NAME = "Unity Engine UI Tree Driver"
DRIVER_VERSION = "1.0.0"
CAPABILITIES = ["ui-tree"]

DEFAULT_ENGINE_PORT = int(os.environ.get("AEROTEST_UNITY_UI_PORT") or "5001")
DEFAULT_SCREEN_WIDTH = 1080
DEFAULT_SCREEN_HEIGHT = 2400
MAX_COMPACT_ELEMENTS = 60
MIN_COMPACT_AREA = 16


def log(msg: str) -> None:
    sys.stderr.write(f"[{DRIVER_ID}] {msg}\n")
    sys.stderr.flush()


class EngineRPCClient:
    """4-byte little-endian length-prefixed TCP JSON-RPC 2.0 client for Unity UI services."""

    def __init__(self, host: str = "127.0.0.1", port: int = DEFAULT_ENGINE_PORT, timeout: float = 4.0) -> None:
        self.host = host
        self.port = port
        self.timeout = timeout
        self._seq = 0

    def _recv_exact(self, sock: socket.socket, n: int) -> bytes:
        buf = bytearray()
        while len(buf) < n:
            chunk = sock.recv(n - len(buf))
            if not chunk:
                raise ConnectionError("engine UI inspection socket closed unexpectedly")
            buf.extend(chunk)
        return bytes(buf)

    def call(self, method: str, params: Optional[List[Any]] = None) -> Any:
        self._seq += 1
        req = {
            "jsonrpc": "2.0",
            "id": f"atdp-{self._seq}",
            "method": method,
            "params": params if params is not None else [],
        }
        body = json.dumps(req, separators=(",", ":")).encode("utf-8")
        frame = struct.pack("<I", len(body)) + body

        with socket.create_connection((self.host, self.port), timeout=self.timeout) as sock:
            sock.settimeout(self.timeout)
            sock.sendall(frame)
            raw_len = self._recv_exact(sock, 4)
            resp_len = struct.unpack("<I", raw_len)[0]
            if resp_len <= 0 or resp_len > 32 * 1024 * 1024:
                raise ValueError(f"invalid engine RPC response length: {resp_len}")
            raw_body = self._recv_exact(sock, resp_len)

        resp = json.loads(raw_body.decode("utf-8"))
        if "error" in resp and resp["error"] is not None:
            raise RuntimeError(f"engine RPC {method} failed: {resp['error']}")
        return resp.get("result")


def ensure_adb_port_forward(serial: str, local_port: int, remote_port: int) -> None:
    """Forward TCP port via adb when a physical Android serial is provided."""
    if not serial:
        return
    adb_bin = os.environ.get("AEROTEST_ADB_PATH") or shutil.which("adb")
    if not adb_bin:
        return
    try:
        subprocess.run(
            [adb_bin, "-s", serial, "forward", f"tcp:{local_port}", f"tcp:{remote_port}"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            timeout=3.0,
            check=False,
        )
    except Exception as exc:  # noqa: BLE001
        log(f"adb forward skipped for {serial}: {exc}")


def _clamp_int(val: float, lo: int, hi: int) -> int:
    return max(lo, min(hi, int(round(val))))


def _normalized_to_bounds(payload: Dict[str, Any], screen_w: int, screen_h: int) -> Dict[str, int]:
    """Convert normalized center pos [cx, cy], size [w, h], and anchorPoint [ax, ay] to pixels."""
    pos = payload.get("pos")
    size = payload.get("size")
    anchor = payload.get("anchorPoint")

    if not (isinstance(pos, list) and len(pos) >= 2 and isinstance(size, list) and len(size) >= 2):
        return {"left": 0, "top": 0, "right": 0, "bottom": 0}

    cx, cy = float(pos[0]), float(pos[1])
    nw, nh = abs(float(size[0])), abs(float(size[1]))
    ax = float(anchor[0]) if isinstance(anchor, list) and len(anchor) >= 2 else 0.5
    ay = float(anchor[1]) if isinstance(anchor, list) and len(anchor) >= 2 else 0.5

    left = _clamp_int((cx - nw * ax) * screen_w, 0, screen_w)
    top = _clamp_int((cy - nh * ay) * screen_h, 0, screen_h)
    right = _clamp_int((cx + nw * (1.0 - ax)) * screen_w, left, screen_w)
    bottom = _clamp_int((cy + nh * (1.0 - ay)) * screen_h, top, screen_h)
    return {"left": left, "top": top, "right": right, "bottom": bottom}


def _short_class_name(cls_name: str) -> str:
    clean = cls_name.strip()
    if "." in clean:
        return clean.rsplit(".", 1)[-1]
    return clean


def _compute_fingerprint(compact: List[Dict[str, Any]]) -> str:
    """Matches packages/protocol/go/wave2.go ComputeCompactElementsFingerprint."""
    h = hashlib.sha256()
    for el in compact:
        b = el["bounds"]
        line = (
            f"{el['ref']}|{el.get('text', '')}|{el.get('contentDesc', '')}|"
            f"{el.get('resourceId', '')}|{el.get('className', '')}|"
            f"{str(bool(el.get('clickable'))).lower()}|"
            f"{str(bool(el.get('editable'))).lower()}|"
            f"{str(bool(el.get('scrollable'))).lower()}|"
            f"{b['left']},{b['top']},{b['right']},{b['bottom']}\n"
        )
        h.update(line.encode("utf-8"))
    return h.hexdigest()[:16]


def convert_engine_tree_to_aerotest(
    raw_tree: Dict[str, Any],
    serial: str,
    screen_w: int,
    screen_h: int,
) -> Dict[str, Any]:
    """Convert raw Unity engine hierarchy dict into AeroTest UIHierarchyResult."""
    res_counts: Dict[str, int] = {}

    def convert_node(
        node: Dict[str, Any],
        node_id: str,
        index: int,
        path_prefix: str,
        xpath_prefix: str,
    ) -> Dict[str, Any]:
        name = str(node.get("name") or "").strip()
        payload = node.get("payload") if isinstance(node.get("payload"), dict) else {}
        node_type = str(payload.get("type") or "GameObject").strip()
        text = str(payload.get("text") or "").strip()
        visible = bool(payload.get("visible", True))
        clickable = bool(
            payload.get("touchable")
            or payload.get("clickable")
            or "button" in node_type.lower()
            or "toggle" in node_type.lower()
        )
        editable = bool(payload.get("editable") or "input" in node_type.lower())
        scrollable = bool(payload.get("scrollable") or "scroll" in node_type.lower())
        enabled = bool(payload.get("enabled", True)) and visible

        full_path = f"{path_prefix}/{name}" if path_prefix and name else (name or path_prefix)
        resource_id = str(payload.get("resourceId") or full_path).strip()
        if resource_id:
            res_counts[resource_id] = res_counts.get(resource_id, 0) + 1

        safe_tag = "".join(ch if (ch.isalnum() or ch in "._-") else "_" for ch in (node_type or "Node"))
        xpath = f"{xpath_prefix}/{safe_tag}[{index + 1}]"
        bounds = _normalized_to_bounds(payload, screen_w, screen_h)
        if node_id == "0" and bounds["right"] == 0 and bounds["bottom"] == 0:
            bounds = {"left": 0, "top": 0, "right": screen_w, "bottom": screen_h}

        raw_children = node.get("children") if isinstance(node.get("children"), list) else []
        children: List[Dict[str, Any]] = []
        for idx, child in enumerate(raw_children):
            if isinstance(child, dict):
                children.append(convert_node(child, f"{node_id}.{idx}", idx, full_path, xpath))

        locators: Dict[str, str] = {
            "xpath": xpath,
            "semanticFingerprint": f"unity:{node_type}:{full_path}",
        }
        if resource_id:
            locators["byId"] = resource_id
        if name:
            locators["byAccessibilityId"] = name
        if text:
            locators["byText"] = text

        ui_node: Dict[str, Any] = {
            "id": node_id,
            "index": index,
            "className": node_type,
            "packageName": str(payload.get("packageName") or "unity.engine"),
            "resourceId": resource_id,
            "text": text,
            "contentDesc": name,
            "checkable": "toggle" in node_type.lower(),
            "checked": bool(payload.get("checked", False)),
            "clickable": clickable,
            "enabled": enabled,
            "focusable": clickable or editable,
            "scrollable": scrollable,
            "selected": bool(payload.get("selected", False)),
            "bounds": bounds,
            "locators": locators,
        }
        if children:
            ui_node["children"] = children
        return ui_node

    root_node = convert_node(raw_tree, "0", 0, "", "/hierarchy")
    compact: List[Dict[str, Any]] = []

    def collect_compact(ui_node: Dict[str, Any]) -> None:
        if len(compact) >= MAX_COMPACT_ELEMENTS:
            return
        b = ui_node["bounds"]
        area = max(0, b["right"] - b["left"]) * max(0, b["bottom"] - b["top"])
        txt = ui_node.get("text", "").strip()
        desc = ui_node.get("contentDesc", "").strip()
        rid = ui_node.get("resourceId", "").strip()
        cls = ui_node.get("className", "").strip()
        editable = "input" in cls.lower()
        has_signal = bool(txt or desc or rid or ui_node["clickable"] or ui_node["scrollable"] or editable)
        if ui_node["id"] != "0" and ui_node["enabled"] and area > MIN_COMPACT_AREA and has_signal:
            idx = len(compact) + 1
            if rid:
                rec_strat, rec_sel, rec_uniq = "id", rid, res_counts.get(rid, 1) == 1
            elif desc:
                rec_strat, rec_sel, rec_uniq = "accessibilityId", desc, False
            elif txt:
                rec_strat, rec_sel, rec_uniq = "text", txt, False
            else:
                rec_strat, rec_sel, rec_uniq = "xpath", ui_node["locators"]["xpath"], True
            compact.append(
                {
                    "ref": f"#E{idx}",
                    "alias": f"@e{idx}",
                    "nodeId": ui_node["id"],
                    "text": txt[:120],
                    "contentDesc": desc[:120],
                    "resourceId": rid[:120],
                    "className": _short_class_name(cls),
                    "clickable": bool(ui_node["clickable"]),
                    "editable": editable,
                    "scrollable": bool(ui_node["scrollable"]),
                    "bounds": b,
                    "centerX": (b["left"] + b["right"]) // 2,
                    "centerY": (b["top"] + b["bottom"]) // 2,
                    "recommendedStrategy": rec_strat,
                    "recommendedSelector": rec_sel,
                    "recommendedUnique": rec_uniq,
                }
            )
        for child in ui_node.get("children", []):
            collect_compact(child)

    collect_compact(root_node)
    fp16 = _compute_fingerprint(compact)

    return {
        "serial": serial,
        "windowTitle": str(raw_tree.get("name") or "UnityScene"),
        "width": screen_w,
        "height": screen_h,
        "dumpSource": DRIVER_ID,
        "capturedAt": int(time.time() * 1000),
        "snapshotId": f"snap_{fp16}",
        "compactElements": compact,
        "root": root_node,
    }


class UnityUITreeDriver:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self.dumps_completed = 0

    def dump_ui(self, params: Dict[str, Any]) -> Dict[str, Any]:
        serial = str(params.get("serial") or "").strip()
        host = str(params.get("host") or "127.0.0.1").strip()
        remote_port = int(params.get("port") or DEFAULT_ENGINE_PORT)
        local_port = int(params.get("localPort") or remote_port)
        auto_forward = bool(params.get("autoForward", True))

        if auto_forward and serial and host in ("127.0.0.1", "localhost"):
            ensure_adb_port_forward(serial, local_port, remote_port)

        client = EngineRPCClient(host=host, port=local_port, timeout=float(params.get("timeoutSec") or 4.0))
        screen_w = int(params.get("fallbackWidth") or DEFAULT_SCREEN_WIDTH)
        screen_h = int(params.get("fallbackHeight") or DEFAULT_SCREEN_HEIGHT)
        try:
            size_res = client.call("GetScreenSize")
            if isinstance(size_res, list) and len(size_res) >= 2:
                screen_w, screen_h = max(1, int(size_res[0])), max(1, int(size_res[1]))
        except Exception as exc:  # noqa: BLE001
            log(f"GetScreenSize fallback to {screen_w}x{screen_h}: {exc}")

        raw_tree = client.call("Dump", [True])
        if not isinstance(raw_tree, dict):
            raise RuntimeError("engine Dump returned non-object hierarchy")

        result = convert_engine_tree_to_aerotest(raw_tree, serial, screen_w, screen_h)
        self.dumps_completed += 1
        return result

    def handle_rpc(self, method: str, params: Dict[str, Any]) -> Any:
        if method == "handshake":
            return {
                "protocol": ATDP_PROTOCOL_V1,
                "driverId": DRIVER_ID,
                "driverName": DRIVER_NAME,
                "name": DRIVER_NAME,
                "version": DRIVER_VERSION,
                "capabilities": CAPABILITIES,
                "pid": os.getpid(),
            }
        if method == "health":
            return {
                "ok": True,
                "status": "healthy",
                "timestamp": int(time.time() * 1000),
                "activeSessions": 0,
                "dumpsCompleted": self.dumps_completed,
                "uptimeSec": int(time.monotonic() - self.started_at),
            }
        if method == "dump_ui":
            return self.dump_ui(params)
        raise NotImplementedError(f"method not supported: {method}")


def write_json(obj: Dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def main() -> None:
    drv = UnityUITreeDriver()
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        req_id: Any = None
        try:
            req = json.loads(line)
            req_id = req.get("id")
            method = str(req.get("method") or "")
            params = req.get("params") if isinstance(req.get("params"), dict) else {}
            result = drv.handle_rpc(method, params)
            if req_id is not None:
                write_json({"jsonrpc": "2.0", "id": req_id, "result": result})
        except NotImplementedError as exc:
            if req_id is not None:
                write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": str(exc)}})
        except ConnectionError as exc:
            if req_id is not None:
                write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32001, "message": str(exc)}})
        except json.JSONDecodeError as exc:
            write_json({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"parse error: {exc}"}})
        except Exception as exc:  # noqa: BLE001
            log(f"RPC error: {exc}")
            if req_id is not None:
                write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32603, "message": str(exc)}})


if __name__ == "__main__":
    main()
