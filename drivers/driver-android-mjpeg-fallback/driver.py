#!/usr/bin/env python3
"""ATDP v1 Official Driver: Android MJPEG Screencap Fallback (`driver-android-mjpeg-fallback`).

Takes over ONLY the `["stream"]` capability for legacy or heavily customized Android
devices whose hardware H.264 encoder fails or renders persistent black frames.
Captures frames via `adb -s <serial> exec-out screencap -p`, parses dimensions from
PNG IHDR (optionally re-encoding to compact JPEG when Pillow is installed), and
streams exact 12-byte big-endian AeroTest binary frames over the host loopback TCP socket.

Zero external dependencies (Python 3 standard library only). License: MIT.
"""

from __future__ import annotations

import io
import json
import os
import shutil
import signal
import socket
import struct
import subprocess
import sys
import threading
import time
from typing import Any, Dict, Optional, Tuple

ATDP_PROTOCOL_V1 = "atdp/1"
DRIVER_ID = "driver-android-mjpeg-fallback"
DRIVER_NAME = "Android MJPEG Screencap Fallback Driver"
DRIVER_VERSION = "1.0.0"
CAPABILITIES = ["stream"]

PROTOCOL_VERSION = 1
FRAME_SCREEN_META = 0x04
FRAME_VIDEO_JPEG = 0x07

_HDR_STRUCT = struct.Struct(">BBHQ")
_META_STRUCT = struct.Struct(">HHHH")
_LEN_STRUCT = struct.Struct(">I")
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"

try:
    from PIL import Image  # type: ignore
except Exception:  # noqa: BLE001
    Image = None  # Optional: falls back cleanly to raw PNG passthrough.


def log(msg: str) -> None:
    sys.stderr.write(f"[{DRIVER_ID}] {msg}\n")
    sys.stderr.flush()


def now_us() -> int:
    return time.time_ns() // 1_000


def encode_frame(frame_type: int, flags: int, ts_us: int, payload: bytes) -> bytes:
    return _HDR_STRUCT.pack(PROTOCOL_VERSION, frame_type, flags & 0xFFFF, ts_us) + payload


def encode_screen_meta(w: int, h: int, phys_w: int, phys_h: int, rotation: int = 0) -> bytes:
    pl = _META_STRUCT.pack(w & 0xFFFF, h & 0xFFFF, phys_w & 0xFFFF, phys_h & 0xFFFF)
    return encode_frame(FRAME_SCREEN_META, rotation, now_us(), pl)


def encode_jpeg_frame(image_bytes: bytes) -> bytes:
    return encode_frame(FRAME_VIDEO_JPEG, 0, now_us(), image_bytes)


def parse_loopback_addr(addr: str) -> Tuple[str, int]:
    host, sep, port_str = addr.rpartition(":")
    if not sep:
        raise ValueError(f"invalid streamAddr {addr!r}: expected host:port")
    clean = host.strip("[]").lower()
    if clean not in ("127.0.0.1", "localhost", "::1"):
        raise ValueError(f"non-loopback streamAddr rejected: {addr!r}")
    port = int(port_str)
    if port <= 0 or port > 65535:
        raise ValueError(f"invalid port: {port}")
    return clean, port


def parse_png_dimensions(png_bytes: bytes) -> Optional[Tuple[int, int]]:
    if len(png_bytes) < 24 or not png_bytes.startswith(_PNG_MAGIC):
        return None
    if png_bytes[12:16] != b"IHDR":
        return None
    w, h = struct.unpack(">II", png_bytes[16:24])
    if w <= 0 or h <= 0 or w > 16384 or h > 16384:
        return None
    return w, h


def normalize_png_bytes(raw: bytes) -> bytes:
    """Repair CRLF mangling that older Android `adb shell screencap -p` builds emit."""
    if raw.startswith(_PNG_MAGIC):
        return raw
    if raw.startswith(b"\x89PNG\r\r\n\x1a\r\n"):
        fixed = raw.replace(b"\r\n", b"\n")
        if fixed.startswith(_PNG_MAGIC):
            return fixed
    return raw


def transcode_if_available(png_bytes: bytes, max_size: int) -> Tuple[bytes, int, int, int, int]:
    """Return (frame_bytes, coded_w, coded_h, phys_w, phys_h)."""
    dims = parse_png_dimensions(png_bytes)
    if dims is None:
        raise ValueError("screencap did not return a valid PNG image")
    phys_w, phys_h = dims

    if Image is not None:
        try:
            with Image.open(io.BytesIO(png_bytes)) as img:
                rgb = img.convert("RGB")
                coded_w, coded_h = rgb.size
                if max_size > 0 and max(coded_w, coded_h) > max_size:
                    scale = max_size / float(max(coded_w, coded_h))
                    coded_w = max(16, int(round(coded_w * scale)) & ~1)
                    coded_h = max(16, int(round(coded_h * scale)) & ~1)
                    rgb = rgb.resize((coded_w, coded_h))
                out = io.BytesIO()
                rgb.save(out, format="JPEG", quality=75, optimize=True)
                return out.getvalue(), coded_w, coded_h, phys_w, phys_h
        except Exception as exc:  # noqa: BLE001
            log(f"optional JPEG transcode skipped: {exc}")

    return png_bytes, phys_w, phys_h, phys_w, phys_h


class ScreencapSession:
    """Manages one active loopback TCP streaming session for a single Android device."""

    def __init__(
        self,
        session_id: str,
        serial: str,
        stream_addr: str,
        stream_token: str,
        adb_bin: str,
        max_size: int = 720,
        max_fps: int = 4,
    ) -> None:
        self.session_id = session_id
        self.serial = serial
        self.stream_addr = stream_addr
        self.stream_token = stream_token
        self.adb_bin = adb_bin
        self.max_size = max(128, min(2160, int(max_size or 720)))
        self.max_fps = max(1, min(15, int(max_fps or 4)))

        self._stop_event = threading.Event()
        self._wake_event = threading.Event()
        self._lock = threading.Lock()
        self._sock: Optional[socket.socket] = None
        self._proc: Optional[subprocess.Popen[bytes]] = None
        self._last_meta: Optional[Tuple[int, int, int, int]] = None
        self.frames_sent = 0
        self.last_error = ""
        self._thread = threading.Thread(target=self._run, name=f"mjpeg-{session_id}", daemon=True)

    def start(self) -> None:
        host, port = parse_loopback_addr(self.stream_addr)
        sock = socket.create_connection((host, port), timeout=5.0)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        self._sock = sock
        self._thread.start()

    def update_quality(self, max_size: Optional[int] = None, max_fps: Optional[int] = None) -> None:
        with self._lock:
            if max_size:
                self.max_size = max(128, min(2160, int(max_size)))
            if max_fps:
                self.max_fps = max(1, min(15, int(max_fps)))
        self._wake_event.set()

    def request_keyframe(self) -> None:
        with self._lock:
            self._last_meta = None
        self._wake_event.set()

    def stop(self) -> None:
        self._stop_event.set()
        self._wake_event.set()
        with self._lock:
            proc = self._proc
            sock = self._sock
        if proc is not None and proc.poll() is None:
            try:
                proc.terminate()
            except OSError:
                pass
        if sock is not None:
            try:
                sock.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            try:
                sock.close()
            except OSError:
                pass
        if self._thread.is_alive():
            self._thread.join(timeout=2.0)

    def _send_packet(self, frame: bytes) -> None:
        sock = self._sock
        if sock is None:
            raise OSError("stream socket closed")
        sock.sendall(_LEN_STRUCT.pack(len(frame)) + frame)

    def _capture_png(self) -> bytes:
        cmd = [self.adb_bin, "-s", self.serial, "exec-out", "screencap", "-p"]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        with self._lock:
            self._proc = proc
        try:
            stdout, stderr = proc.communicate(timeout=8.0)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.communicate()
            raise TimeoutError("adb exec-out screencap timed out")
        finally:
            with self._lock:
                if self._proc is proc:
                    self._proc = None

        if proc.returncode != 0:
            err_text = stderr.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"adb screencap exit {proc.returncode}: {err_text}")
        return normalize_png_bytes(stdout)

    def _run(self) -> None:
        log(f"session started: id={self.session_id} serial={self.serial} addr={self.stream_addr}")
        try:
            while not self._stop_event.is_set():
                t0 = time.monotonic()
                self._wake_event.clear()
                try:
                    png_bytes = self._capture_png()
                    with self._lock:
                        target_size = self.max_size
                        target_fps = self.max_fps
                        last_meta = self._last_meta

                    frame_bytes, cw, ch, pw, ph = transcode_if_available(png_bytes, target_size)
                    meta_key = (cw, ch, pw, ph)
                    if meta_key != last_meta:
                        self._send_packet(encode_screen_meta(cw, ch, pw, ph, rotation=0))
                        with self._lock:
                            self._last_meta = meta_key

                    self._send_packet(encode_jpeg_frame(frame_bytes))
                    self.frames_sent += 1
                    self.last_error = ""
                except (BrokenPipeError, ConnectionResetError, OSError) as net_err:
                    self.last_error = str(net_err)
                    log(f"stream socket closed for {self.session_id}: {net_err}")
                    break
                except Exception as exc:  # noqa: BLE001
                    self.last_error = str(exc)
                    log(f"capture warning ({self.serial}): {exc}")
                    self._wake_event.wait(timeout=0.5)
                    continue

                interval = 1.0 / float(max(1, target_fps))
                remaining = interval - (time.monotonic() - t0)
                if remaining > 0:
                    self._wake_event.wait(timeout=remaining)
        finally:
            if self._sock is not None:
                try:
                    self._sock.close()
                except OSError:
                    pass
            log(f"session stopped: id={self.session_id} framesSent={self.frames_sent}")


class FallbackDriverApp:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self.adb_bin = os.environ.get("AEROTEST_ADB_PATH") or shutil.which("adb") or "adb"
        self._sessions: Dict[str, ScreencapSession] = {}
        self._lock = threading.Lock()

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
            with self._lock:
                active = len(self._sessions)
                frames = sum(s.frames_sent for s in self._sessions.values())
                last_err = next((s.last_error for s in self._sessions.values() if s.last_error), "")
            return {
                "ok": True,
                "status": "healthy",
                "timestamp": int(time.time() * 1000),
                "activeSessions": active,
                "framesSent": frames,
                "lastError": last_err,
                "uptimeSec": int(time.monotonic() - self.started_at),
            }
        if method == "session.start":
            session_id = str(params.get("sessionId") or "").strip()
            serial = str(params.get("serial") or "").strip()
            stream_addr = str(params.get("streamAddr") or "").strip()
            if not stream_addr and params.get("streamHost") and params.get("streamPort"):
                stream_addr = f"{params['streamHost']}:{params['streamPort']}"
            stream_token = str(params.get("streamToken") or "").strip()
            quality = params.get("quality") if isinstance(params.get("quality"), dict) else {}
            if not session_id or not serial or not stream_addr:
                raise ValueError("session.start requires sessionId, serial, and streamAddr")

            sess = ScreencapSession(
                session_id=session_id,
                serial=serial,
                stream_addr=stream_addr,
                stream_token=stream_token,
                adb_bin=self.adb_bin,
                max_size=int(quality.get("maxSize") or 720),
                max_fps=int(quality.get("maxFps") or 4),
            )
            with self._lock:
                prev = self._sessions.pop(session_id, None)
            if prev is not None:
                prev.stop()
            sess.start()
            with self._lock:
                self._sessions[session_id] = sess
            return {
                "ok": True,
                "accepted": True,
                "sessionId": session_id,
                "codec": "jpeg" if Image is not None else "png",
            }
        if method == "session.stop":
            session_id = str(params.get("sessionId") or "").strip()
            serial = str(params.get("serial") or "").strip()
            stopped = 0
            with self._lock:
                if session_id and session_id in self._sessions:
                    targets = [self._sessions.pop(session_id)]
                elif serial:
                    ids = [sid for sid, s in self._sessions.items() if s.serial == serial]
                    targets = [self._sessions.pop(sid) for sid in ids]
                else:
                    targets = []
            for s in targets:
                s.stop()
                stopped += 1
            return {"ok": True, "stopped": stopped}
        if method == "session.quality":
            session_id = str(params.get("sessionId") or "").strip()
            with self._lock:
                sess = self._sessions.get(session_id)
            if sess is None:
                raise KeyError(f"session not found: {session_id}")
            q = params.get("quality") if isinstance(params.get("quality"), dict) else params
            sess.update_quality(max_size=q.get("maxSize"), max_fps=q.get("maxFps"))
            return {"ok": True}
        if method == "session.keyframe":
            session_id = str(params.get("sessionId") or "").strip()
            with self._lock:
                sess = self._sessions.get(session_id)
            if sess is None:
                raise KeyError(f"session not found: {session_id}")
            sess.request_keyframe()
            return {"ok": True}
        raise NotImplementedError(f"method not supported: {method}")

    def shutdown_all(self) -> None:
        with self._lock:
            sessions = list(self._sessions.values())
            self._sessions.clear()
        for sess in sessions:
            sess.stop()


def write_json(obj: Dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def main() -> None:
    app = FallbackDriverApp()

    def _on_signal(_sig: int, _frame: Any) -> None:
        app.shutdown_all()
        sys.exit(0)

    signal.signal(signal.SIGTERM, _on_signal)
    signal.signal(signal.SIGINT, _on_signal)

    try:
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
                result = app.handle_rpc(method, params)
                if req_id is not None:
                    write_json({"jsonrpc": "2.0", "id": req_id, "result": result})
            except NotImplementedError as exc:
                if req_id is not None:
                    write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": str(exc)}})
            except KeyError as exc:
                if req_id is not None:
                    write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32003, "message": str(exc)}})
            except ValueError as exc:
                if req_id is not None:
                    write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32602, "message": str(exc)}})
            except json.JSONDecodeError as exc:
                write_json({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"parse error: {exc}"}})
            except Exception as exc:  # noqa: BLE001
                log(f"RPC failure: {exc}")
                if req_id is not None:
                    write_json({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32603, "message": str(exc)}})
    finally:
        app.shutdown_all()


if __name__ == "__main__":
    main()
