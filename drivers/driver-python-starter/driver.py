#!/usr/bin/env python3
"""ATDP v1 Reference Full-Capability Starter Driver (`driver-python-starter`).

A ~130-line, zero-dependency Python 3 reference driver implementing all four core
capabilities (`discover`, `stream`, `control`, `ui-tree`) over ATDP v1. Clone this
template to onboard automotive head-units, POS/kiosk terminals, IoT panels, or
custom simulators into AeroTest in under 30 minutes. License: MIT.
"""

from __future__ import annotations

import hashlib, json, os, socket, struct, sys, threading, time, zlib
from typing import Any, Dict, Tuple

DRIVER_ID, DRIVER_NAME, DRIVER_VERSION = "driver-python-starter", "ATDP v1 Python Starter Driver", "1.0.0"
CAPABILITIES = ["discover", "stream", "control", "ui-tree"]
SERIAL, WIDTH, HEIGHT = "starter-sim-001", 360, 640
PROTOCOL_VERSION, FRAME_SCREEN_META, FRAME_VIDEO_JPEG = 1, 0x04, 0x07
_HDR, _META, _LEN = struct.Struct(">BBHQ"), struct.Struct(">HHHH"), struct.Struct(">I")


def _png_chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def render_test_png(w: int, h: int, tick: int, tap_xy: Tuple[int, int]) -> bytes:
    """Synthesize a valid RGB PNG frame using only Python's standard library `zlib`."""
    r_base, g_base, b_base = (24 + (tick * 9) % 40, 32 + (tick * 5) % 40, 56 + (tick * 11) % 60)
    tx, ty = tap_xy
    rows = bytearray()
    for y in range(h):
        rows.append(0)  # PNG filter type 0 (None)
        if abs(y - ty) <= 10:
            row = bytearray()
            for x in range(w):
                row.extend((37, 99, 235) if abs(x - tx) <= 10 else (r_base, g_base, b_base))
            rows.extend(row)
        else:
            band = 18 if (y // 64) % 2 == 0 else 0
            rows.extend(bytes((r_base + band, g_base + band, b_base + band)) * w)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + _png_chunk(b"IHDR", ihdr) + _png_chunk(b"IDAT", zlib.compress(bytes(rows), 1)) + _png_chunk(b"IEND", b"")


class StarterDriver:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self.last_tap = (WIDTH // 2, HEIGHT // 2)
        self.last_text = ""
        self.sessions: Dict[str, threading.Event] = {}

    def _stream_worker(self, addr: str, stop: threading.Event) -> None:
        host, _, port_s = addr.rpartition(":")
        if host.strip("[]").lower() not in ("127.0.0.1", "localhost", "::1"):
            return
        with socket.create_connection((host.strip("[]"), int(port_s)), timeout=5.0) as sock:
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            ts = time.time_ns() // 1_000
            meta = _HDR.pack(PROTOCOL_VERSION, FRAME_SCREEN_META, 0, ts) + _META.pack(WIDTH, HEIGHT, WIDTH, HEIGHT)
            sock.sendall(_LEN.pack(len(meta)) + meta)
            tick = 0
            while not stop.is_set():
                png = render_test_png(WIDTH, HEIGHT, tick, self.last_tap)
                pkt = _HDR.pack(PROTOCOL_VERSION, FRAME_VIDEO_JPEG, 0, time.time_ns() // 1_000) + png
                sock.sendall(_LEN.pack(len(pkt)) + pkt)
                tick += 1
                stop.wait(0.25)

    def dump_ui(self, serial: str) -> Dict[str, Any]:
        btn_b = {"left": 80, "top": 260, "right": 280, "bottom": 330}
        inp_b = {"left": 48, "top": 360, "right": 312, "bottom": 420}
        elems = [
            {"ref": "#E1", "alias": "@e1", "nodeId": "0.0", "text": "Primary Action", "contentDesc": "primary_action", "resourceId": "starter:id/btn_primary", "className": "Button", "clickable": True, "editable": False, "scrollable": False, "bounds": btn_b, "centerX": 180, "centerY": 295, "recommendedStrategy": "id", "recommendedSelector": "starter:id/btn_primary", "recommendedUnique": True},
            {"ref": "#E2", "alias": "@e2", "nodeId": "0.1", "text": self.last_text, "contentDesc": "demo_input", "resourceId": "starter:id/input_box", "className": "EditText", "clickable": True, "editable": True, "scrollable": False, "bounds": inp_b, "centerX": 180, "centerY": 390, "recommendedStrategy": "id", "recommendedSelector": "starter:id/input_box", "recommendedUnique": True},
        ]
        fp = hashlib.sha256("\n".join(f"{e['ref']}|{e['text']}|{e['resourceId']}" for e in elems).encode()).hexdigest()[:16]
        return {
            "serial": serial or SERIAL, "windowTitle": "StarterHome", "width": WIDTH, "height": HEIGHT,
            "dumpSource": DRIVER_ID, "capturedAt": int(time.time() * 1000), "snapshotId": f"snap_{fp}",
            "compactElements": elems,
            "root": {
                "id": "0", "index": 0, "className": "hierarchy", "packageName": "io.aerotest.starter",
                "resourceId": "", "text": "", "contentDesc": "", "checkable": False, "checked": False,
                "clickable": False, "enabled": True, "focusable": False, "scrollable": False, "selected": False,
                "bounds": {"left": 0, "top": 0, "right": WIDTH, "bottom": HEIGHT},
                "locators": {"xpath": "/hierarchy", "semanticFingerprint": ""},
                "children": [
                    {"id": "0.0", "index": 0, "className": "Button", "packageName": "io.aerotest.starter", "resourceId": "starter:id/btn_primary", "text": "Primary Action", "contentDesc": "primary_action", "checkable": False, "checked": False, "clickable": True, "enabled": True, "focusable": True, "scrollable": False, "selected": False, "bounds": btn_b, "locators": {"byId": "starter:id/btn_primary", "byText": "Primary Action", "xpath": "//Button[@resource-id='starter:id/btn_primary']", "semanticFingerprint": "starter:btn_primary"}},
                    {"id": "0.1", "index": 1, "className": "EditText", "packageName": "io.aerotest.starter", "resourceId": "starter:id/input_box", "text": self.last_text, "contentDesc": "demo_input", "checkable": False, "checked": False, "clickable": True, "enabled": True, "focusable": True, "scrollable": False, "selected": False, "bounds": inp_b, "locators": {"byId": "starter:id/input_box", "xpath": "//EditText[@resource-id='starter:id/input_box']", "semanticFingerprint": "starter:input_box"}},
                ],
            },
        }

    def dispatch(self, method: str, p: Dict[str, Any]) -> Any:
        if method == "handshake":
            return {"protocol": "atdp/1", "driverId": DRIVER_ID, "driverName": DRIVER_NAME, "name": DRIVER_NAME, "version": DRIVER_VERSION, "capabilities": CAPABILITIES, "pid": os.getpid()}
        if method == "health":
            return {"ok": True, "status": "healthy", "timestamp": int(time.time() * 1000), "activeSessions": len(self.sessions), "uptimeSec": int(time.monotonic() - self.started_at)}
        if method == "discover":
            return {"devices": [{"serial": SERIAL, "platform": "custom", "connectionType": "virtual", "brand": "AeroTest", "model": "Starter Virtual Device", "osVersion": "1.0", "width": WIDTH, "height": HEIGHT, "battery": 100, "state": "IDLE"}]}
        if method == "session.start":
            sid = str(p["sessionId"])
            addr = str(p.get("streamAddr") or f"{p.get('streamHost', '')}:{p.get('streamPort', '')}")
            stop = threading.Event()
            self.sessions[sid] = stop
            threading.Thread(target=self._stream_worker, args=(addr, stop), daemon=True).start()
            return {"ok": True, "accepted": True, "sessionId": sid, "codec": "png", "width": WIDTH, "height": HEIGHT}
        if method == "session.stop":
            ev = self.sessions.pop(str(p.get("sessionId") or ""), None)
            if ev:
                ev.set()
            return {"ok": True}
        if method in ("session.quality", "session.keyframe"):
            return {"ok": True}
        if method == "control":
            act = str(p.get("action") or "")
            data = p.get("data") if isinstance(p.get("data"), dict) else p
            if act in ("touch", "tap", "long_press"):
                self.last_tap = (int(data.get("x") or WIDTH // 2), int(data.get("y") or HEIGHT // 2))
            elif act == "text":
                self.last_text = str(data.get("text") or "")
            return {"ok": True, "action": act, "lastTap": list(self.last_tap)}
        if method == "dump_ui":
            return self.dump_ui(str(p.get("serial") or SERIAL))
        raise NotImplementedError(f"unsupported method: {method}")


def main() -> None:
    drv = StarterDriver()
    for line in sys.stdin:
        if not line.strip():
            continue
        req = json.loads(line)
        rid = req.get("id")
        try:
            res = drv.dispatch(str(req.get("method") or ""), req.get("params") or {})
            if rid is not None:
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "result": res}) + "\n")
        except Exception as exc:  # noqa: BLE001
            if rid is not None:
                code = -32601 if isinstance(exc, NotImplementedError) else -32603
                sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": rid, "error": {"code": code, "message": str(exc)}}) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
