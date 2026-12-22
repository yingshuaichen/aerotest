"""AeroTest Device Driver Protocol v1 (ATDP v1) — Zero-Dependency Python SDK.

Provides:
- Exact 12-byte big-endian AeroTest binary frame encoder/decoder matching
  `packages/protocol/go/frame.go`.
- Local loopback TCP length-prefixed binary media socket client.
- Stdio NDJSON JSON-RPC 2.0 control-plane server.

License: MIT
"""

from __future__ import annotations

import json
import os
import socket
import struct
import sys
import time
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Tuple

ATDP_PROTOCOL_V1 = "atdp/1"
PROTOCOL_VERSION = 1
FRAME_HEADER_SIZE = 12
MAX_FRAME_BYTES = 16 * 1024 * 1024  # 16 MiB

# Exact FrameType constants from packages/protocol/go/frame.go
FRAME_VIDEO_CONFIG = 0x01
FRAME_VIDEO_KEYFRAME = 0x02
FRAME_VIDEO_PFRAME = 0x03
FRAME_SCREEN_META = 0x04
FRAME_CLIPBOARD_EVENT = 0x05
FRAME_PONG = 0x06
FRAME_VIDEO_JPEG = 0x07
FRAME_AUDIO_CONFIG = 0x08
FRAME_AUDIO_PACKET = 0x09

FRAME_TOUCH_EVENT = 0x10
FRAME_SCROLL_EVENT = 0x11
FRAME_KEY_EVENT = 0x12
FRAME_TEXT_INJECT = 0x13
FRAME_SET_CLIPBOARD = 0x14
FRAME_SET_QUALITY = 0x15
FRAME_PING = 0x16
FRAME_DEVICE_COMMAND = 0x17

# TouchAction / KeyAction / AudioCodec / DeviceCommand constants
TOUCH_DOWN, TOUCH_UP, TOUCH_MOVE, TOUCH_CANCEL = 0, 1, 2, 3
KEY_DOWN, KEY_UP, KEY_CLICK = 0, 1, 2
AUDIO_CODEC_PCM_S16LE, AUDIO_CODEC_OPUS = 1, 2
CMD_ROTATE, CMD_SCREEN_OFF, CMD_SCREEN_ON = 1, 2, 3
CMD_EXPAND_NOTIFICATIONS, CMD_VOL_UP, CMD_VOL_DOWN, CMD_VOL_MUTE = 4, 5, 6, 7

_HEADER_STRUCT = struct.Struct(">BBHQ")
_SCREEN_META_STRUCT = struct.Struct(">HHHH")
_TOUCH_STRUCT = struct.Struct(">IHHHHH")
_LEN_PREFIX_STRUCT = struct.Struct(">I")


def now_us() -> int:
    return time.time_ns() // 1_000


def log_stderr(msg: str) -> None:
    sys.stderr.write(f"[atdp] {msg}\n")
    sys.stderr.flush()


@dataclass(frozen=True)
class FrameHeader:
    version: int
    frame_type: int
    flags: int
    timestamp_us: int


def encode_frame(
    frame_type: int,
    flags: int = 0,
    timestamp_us: Optional[int] = None,
    payload: bytes = b"",
) -> bytes:
    """Encode an AeroTest 12-byte big-endian binary frame + payload."""
    ts = now_us() if timestamp_us is None else timestamp_us
    return _HEADER_STRUCT.pack(PROTOCOL_VERSION, frame_type & 0xFF, flags & 0xFFFF, ts) + payload


def decode_frame(raw: bytes) -> Tuple[FrameHeader, bytes]:
    """Decode an AeroTest 12-byte big-endian binary frame + payload."""
    if len(raw) < FRAME_HEADER_SIZE:
        raise ValueError("binary frame shorter than 12-byte header")
    version, ftype, flags, ts = _HEADER_STRUCT.unpack_from(raw, 0)
    if version != PROTOCOL_VERSION:
        raise ValueError(f"unsupported binary frame protocol version: {version}")
    return FrameHeader(version, ftype, flags, ts), raw[FRAME_HEADER_SIZE:]


def encode_screen_meta_frame(
    coded_w: int,
    coded_h: int,
    phys_w: Optional[int] = None,
    phys_h: Optional[int] = None,
    rotation: int = 0,
    timestamp_us: Optional[int] = None,
) -> bytes:
    pw = coded_w if phys_w is None else phys_w
    ph = coded_h if phys_h is None else phys_h
    payload = _SCREEN_META_STRUCT.pack(coded_w & 0xFFFF, coded_h & 0xFFFF, pw & 0xFFFF, ph & 0xFFFF)
    return encode_frame(FRAME_SCREEN_META, rotation & 0xFFFF, timestamp_us, payload)


def encode_jpeg_frame(image_bytes: bytes, timestamp_us: Optional[int] = None) -> bytes:
    return encode_frame(FRAME_VIDEO_JPEG, 0, timestamp_us, image_bytes)


def encode_video_frame(
    frame_type: int,
    annexb_nalu: bytes,
    flags: int = 0,
    timestamp_us: Optional[int] = None,
) -> bytes:
    return encode_frame(frame_type, flags, timestamp_us, annexb_nalu)


def encode_touch_frame(
    action: int,
    pointer_id: int,
    x: int,
    y: int,
    screen_w: int,
    screen_h: int,
    pressure: int = 65535,
    timestamp_us: Optional[int] = None,
) -> bytes:
    payload = _TOUCH_STRUCT.pack(pointer_id, x, y, screen_w, screen_h, pressure)
    return encode_frame(FRAME_TOUCH_EVENT, action, timestamp_us, payload)


def parse_loopback_addr(addr: str) -> Tuple[str, int]:
    """Validate and parse a loopback host:port address (127.0.0.1 / localhost / ::1)."""
    host, sep, port_str = addr.rpartition(":")
    if not sep:
        raise ValueError(f"invalid streamAddr {addr!r}: expected host:port")
    host_clean = host.strip("[]").lower()
    if host_clean not in ("127.0.0.1", "localhost", "::1"):
        raise ValueError(f"non-loopback streamAddr rejected: {addr!r}")
    port = int(port_str)
    if port <= 0 or port > 65535:
        raise ValueError(f"invalid TCP port in streamAddr: {port}")
    return host_clean, port


class StreamSocketClient:
    """Loopback TCP binary frame sender using 4-byte BE length + 12-byte AeroTest header."""

    def __init__(self, stream_addr: str, timeout: float = 5.0) -> None:
        host, port = parse_loopback_addr(stream_addr)
        self._sock = socket.create_connection((host, port), timeout=timeout)
        self._sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)

    def send_frame(self, frame_bytes: bytes) -> None:
        if len(frame_bytes) < FRAME_HEADER_SIZE or len(frame_bytes) > MAX_FRAME_BYTES:
            raise ValueError(f"frame length out of range: {len(frame_bytes)}")
        self._sock.sendall(_LEN_PREFIX_STRUCT.pack(len(frame_bytes)) + frame_bytes)

    def send_screen_meta(self, width: int, height: int, rotation: int = 0) -> None:
        self.send_frame(encode_screen_meta_frame(width, height, width, height, rotation))

    def send_jpeg(self, jpeg_bytes: bytes) -> None:
        self.send_frame(encode_jpeg_frame(jpeg_bytes))

    def close(self) -> None:
        try:
            self._sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        try:
            self._sock.close()
        except OSError:
            pass


class ATDPServer:
    """Minimal Stdio NDJSON JSON-RPC 2.0 server for ATDP v1 drivers."""

    def __init__(self, driver_id: str, name: str, version: str, capabilities: List[str]) -> None:
        self.driver_id = driver_id
        self.name = name
        self.version = version
        self.capabilities = list(capabilities)
        self.started_at = time.monotonic()
        self._handlers: Dict[str, Callable[[Dict[str, Any]], Any]] = {
            "handshake": self._default_handshake,
            "health": self._default_health,
        }

    def method(self, name: str) -> Callable[[Callable[[Dict[str, Any]], Any]], Callable[[Dict[str, Any]], Any]]:
        def decorator(fn: Callable[[Dict[str, Any]], Any]) -> Callable[[Dict[str, Any]], Any]:
            self._handlers[name] = fn
            return fn
        return decorator

    def _default_handshake(self, _params: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "protocol": ATDP_PROTOCOL_V1,
            "driverId": self.driver_id,
            "driverName": self.name,
            "name": self.name,
            "version": self.version,
            "capabilities": self.capabilities,
            "pid": os.getpid(),
        }

    def _default_health(self, _params: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "ok": True,
            "status": "healthy",
            "timestamp": int(time.time() * 1000),
            "activeSessions": 0,
            "uptimeSec": int(time.monotonic() - self.started_at),
        }

    def _write_json(self, obj: Dict[str, Any]) -> None:
        sys.stdout.write(json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n")
        sys.stdout.flush()

    def serve_forever(self) -> None:
        for raw_line in sys.stdin:
            line = raw_line.strip()
            if not line:
                continue
            req_id: Any = None
            try:
                req = json.loads(line)
                if not isinstance(req, dict):
                    raise ValueError("JSON-RPC request must be an object")
                req_id = req.get("id")
                method_name = req.get("method")
                params = req.get("params") or {}
                if not isinstance(method_name, str) or not isinstance(params, dict):
                    self._write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32600, "message": "invalid request"}})
                    continue
                handler = self._handlers.get(method_name)
                if handler is None:
                    if req_id is not None:
                        self._write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"method not found: {method_name}"}})
                    continue
                result = handler(params)
                if req_id is not None:
                    self._write_json({"jsonrpc": "2.0", "id": req_id, "result": result})
            except json.JSONDecodeError as exc:
                self._write_json({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"parse error: {exc}"}})
            except Exception as exc:  # noqa: BLE001
                log_stderr(f"RPC error: {exc}")
                if req_id is not None:
                    self._write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32603, "message": str(exc)}})


if __name__ == "__main__":
    # Built-in golden-vector self-check against packages/protocol/go/frame_test.go
    meta_hex = encode_screen_meta_frame(576, 1440, 576, 1440, rotation=90, timestamp_us=1_000_000).hex()
    assert meta_hex == "0104005a00000000000f4240024005a0024005a0", f"ScreenMeta mismatch: {meta_hex}"
    touch_hex = encode_touch_frame(TOUCH_DOWN, 1, 288, 720, 576, 1440, 65535, timestamp_us=2_000_000).hex()
    assert touch_hex == "0110000000000000001e848000000001012002d0024005a0ffff", f"Touch mismatch: {touch_hex}"
    print("atdp_sdk.py golden vectors OK")
