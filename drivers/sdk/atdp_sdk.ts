/**
 * AeroTest Device Driver Protocol v1 (ATDP v1) — Zero-Dependency TypeScript/Node SDK.
 *
 * Byte-exact compatible with `packages/protocol/go/frame.go` (12-byte big-endian header)
 * and Stdio NDJSON JSON-RPC 2.0 control plane.
 *
 * License: MIT
 */

import * as net from "node:net";
import * as readline from "node:readline";

export const ATDP_PROTOCOL_V1 = "atdp/1";
export const PROTOCOL_VERSION = 1;
export const FRAME_HEADER_SIZE = 12;
export const MAX_FRAME_BYTES = 16 * 1024 * 1024;

/** Exact FrameType constants from packages/protocol/go/frame.go */
export const FrameType = {
  // Upstream: Driver -> Agent -> Server -> Web
  VideoConfig: 0x01,
  VideoKeyframe: 0x02,
  VideoPFrame: 0x03,
  ScreenMeta: 0x04,
  ClipboardEvent: 0x05,
  Pong: 0x06,
  VideoJPEG: 0x07,
  AudioConfig: 0x08,
  AudioPacket: 0x09,

  // Downstream: Web -> Server -> Agent -> Driver
  TouchEvent: 0x10,
  ScrollEvent: 0x11,
  KeyEvent: 0x12,
  TextInject: 0x13,
  SetClipboard: 0x14,
  SetQuality: 0x15,
  Ping: 0x16,
  DeviceCommand: 0x17,
} as const;

export type FrameTypeValue = (typeof FrameType)[keyof typeof FrameType];

export const TouchAction = { Down: 0, Up: 1, Move: 2, Cancel: 3 } as const;
export const KeyAction = { Down: 0, Up: 1, Click: 2 } as const;

export interface FrameHeader {
  version: number;
  type: FrameTypeValue;
  flags: number;
  timestampUs: bigint;
}

export interface ScreenMeta {
  rotation: number;
  codedWidth: number;
  codedHeight: number;
  physicalWidth: number;
  physicalHeight: number;
}

export interface TouchEvent {
  action: number;
  pointerId: number;
  x: number;
  y: number;
  screenWidth: number;
  screenHeight: number;
  pressure: number;
}

export function nowUs(): bigint {
  return BigInt(Date.now()) * 1000n;
}

/** Encode a 12-byte big-endian AeroTest binary frame + payload. */
export function encodeFrame(
  frameType: FrameTypeValue,
  flags = 0,
  timestampUs: bigint = nowUs(),
  payload: Uint8Array = new Uint8Array(0),
): Buffer {
  const buf = Buffer.allocUnsafe(FRAME_HEADER_SIZE + payload.byteLength);
  buf.writeUInt8(PROTOCOL_VERSION, 0);
  buf.writeUInt8(frameType, 1);
  buf.writeUInt16BE(flags & 0xffff, 2);
  buf.writeBigUInt64BE(timestampUs, 4);
  if (payload.byteLength > 0) {
    Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength).copy(buf, FRAME_HEADER_SIZE);
  }
  return buf;
}

/** Decode a 12-byte big-endian AeroTest binary frame + payload. */
export function decodeFrame(raw: Buffer): { header: FrameHeader; payload: Buffer } {
  if (raw.byteLength < FRAME_HEADER_SIZE) {
    throw new Error("binary frame shorter than 12-byte header");
  }
  const version = raw.readUInt8(0);
  if (version !== PROTOCOL_VERSION) {
    throw new Error(`unsupported binary frame protocol version: ${version}`);
  }
  const header: FrameHeader = {
    version,
    type: raw.readUInt8(1) as FrameTypeValue,
    flags: raw.readUInt16BE(2),
    timestampUs: raw.readBigUInt64BE(4),
  };
  return { header, payload: raw.subarray(FRAME_HEADER_SIZE) };
}

export function encodeScreenMetaFrame(meta: ScreenMeta, timestampUs: bigint = nowUs()): Buffer {
  const pl = Buffer.allocUnsafe(8);
  pl.writeUInt16BE(meta.codedWidth & 0xffff, 0);
  pl.writeUInt16BE(meta.codedHeight & 0xffff, 2);
  pl.writeUInt16BE(meta.physicalWidth & 0xffff, 4);
  pl.writeUInt16BE(meta.physicalHeight & 0xffff, 6);
  return encodeFrame(FrameType.ScreenMeta, meta.rotation, timestampUs, pl);
}

export function encodeJpegFrame(jpegBytes: Uint8Array, timestampUs: bigint = nowUs()): Buffer {
  return encodeFrame(FrameType.VideoJPEG, 0, timestampUs, jpegBytes);
}

export function encodeTouchFrame(ev: TouchEvent, timestampUs: bigint = nowUs()): Buffer {
  const pl = Buffer.allocUnsafe(14);
  pl.writeUInt32BE(ev.pointerId >>> 0, 0);
  pl.writeUInt16BE(ev.x & 0xffff, 4);
  pl.writeUInt16BE(ev.y & 0xffff, 6);
  pl.writeUInt16BE(ev.screenWidth & 0xffff, 8);
  pl.writeUInt16BE(ev.screenHeight & 0xffff, 10);
  pl.writeUInt16BE(ev.pressure & 0xffff, 12);
  return encodeFrame(FrameType.TouchEvent, ev.action, timestampUs, pl);
}

export function parseLoopbackAddr(addr: string): { host: string; port: number } {
  const idx = addr.lastIndexOf(":");
  if (idx <= 0) {
    throw new Error(`invalid streamAddr "${addr}": expected host:port`);
  }
  const host = addr.slice(0, idx).replace(/^\[|\]$/g, "").toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1") {
    throw new Error(`non-loopback streamAddr rejected: "${addr}"`);
  }
  const port = Number(addr.slice(idx + 1));
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`invalid TCP port in streamAddr: "${addr}"`);
  }
  return { host, port };
}

/** Loopback TCP binary stream client (4-byte BE length prefix + 12-byte AeroTest frame). */
export class ATDPStreamClient {
  private readonly socket: net.Socket;

  private constructor(socket: net.Socket) {
    this.socket = socket;
  }

  static connect(streamAddr: string): Promise<ATDPStreamClient> {
    const { host, port } = parseLoopbackAddr(streamAddr);
    return new Promise((resolve, reject) => {
      const sock = net.createConnection({ host, port }, () => {
        sock.setNoDelay(true);
        resolve(new ATDPStreamClient(sock));
      });
      sock.once("error", reject);
    });
  }

  sendFrame(frame: Buffer): boolean {
    if (frame.byteLength < FRAME_HEADER_SIZE || frame.byteLength > MAX_FRAME_BYTES) {
      throw new Error(`frame length out of range: ${frame.byteLength}`);
    }
    const lenBuf = Buffer.allocUnsafe(4);
    lenBuf.writeUInt32BE(frame.byteLength, 0);
    return this.socket.write(Buffer.concat([lenBuf, frame]));
  }

  sendScreenMeta(width: number, height: number, rotation = 0): boolean {
    return this.sendFrame(
      encodeScreenMetaFrame({
        rotation,
        codedWidth: width,
        codedHeight: height,
        physicalWidth: width,
        physicalHeight: height,
      }),
    );
  }

  sendJpeg(jpegBytes: Uint8Array): boolean {
    return this.sendFrame(encodeJpegFrame(jpegBytes));
  }

  close(): void {
    this.socket.end();
    this.socket.destroy();
  }
}

export type RpcHandler = (params: Record<string, unknown>) => unknown | Promise<unknown>;

export interface DriverIdentity {
  driverId: string;
  name: string;
  version: string;
  capabilities: string[];
}

/** Minimal Stdio NDJSON JSON-RPC 2.0 server for ATDP v1 drivers. */
export class ATDPDriverHost {
  private readonly identity: DriverIdentity;
  private readonly handlers = new Map<string, RpcHandler>();
  private readonly startedAt = Date.now();

  constructor(identity: DriverIdentity) {
    this.identity = identity;
    this.register("handshake", () => ({
      protocol: ATDP_PROTOCOL_V1,
      driverId: this.identity.driverId,
      driverName: this.identity.name,
      name: this.identity.name,
      version: this.identity.version,
      capabilities: this.identity.capabilities,
      pid: process.pid,
    }));
    this.register("health", () => ({
      ok: true,
      status: "healthy",
      timestamp: Date.now(),
      activeSessions: 0,
      uptimeSec: Math.floor((Date.now() - this.startedAt) / 1000),
    }));
  }

  register(method: string, handler: RpcHandler): this {
    this.handlers.set(method, handler);
    return this;
  }

  private writeJson(payload: Record<string, unknown>): void {
    process.stdout.write(`${JSON.stringify(payload)}\n`);
  }

  serve(): void {
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
    rl.on("line", async (rawLine) => {
      const line = rawLine.trim();
      if (!line) return;
      let id: unknown = null;
      try {
        const req = JSON.parse(line) as Record<string, unknown>;
        id = req.id ?? null;
        const method = typeof req.method === "string" ? req.method : "";
        const params =
          req.params && typeof req.params === "object" && !Array.isArray(req.params)
            ? (req.params as Record<string, unknown>)
            : {};
        if (!method) {
          this.writeJson({ jsonrpc: "2.0", id, error: { code: -32600, message: "invalid request" } });
          return;
        }
        const fn = this.handlers.get(method);
        if (!fn) {
          if (id !== null) {
            this.writeJson({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
          }
          return;
        }
        const result = await fn(params);
        if (id !== null) {
          this.writeJson({ jsonrpc: "2.0", id, result });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        process.stderr.write(`[atdp] RPC error: ${message}\n`);
        if (id !== null) {
          this.writeJson({ jsonrpc: "2.0", id, error: { code: -32603, message } });
        }
      }
    });
  }
}
