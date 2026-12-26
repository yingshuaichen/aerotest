import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  ATDP_PROTOCOL_V1,
  PROTOCOL_VERSION,
  FRAME_HEADER_SIZE,
  MAX_FRAME_BYTES,
  FrameType,
  TouchAction,
  KeyAction,
  encodeFrame,
  decodeFrame,
  encodeScreenMetaFrame,
  encodeJpegFrame,
  encodeTouchFrame,
  parseLoopbackAddr,
} from "../drivers/sdk/atdp_sdk.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRIVERS_DIR = path.join(ROOT, "drivers");
const HARDWARE_HID_DIR = path.join(ROOT, "hardware", "esp32-s3-hid");

const EXPECTED_DRIVERS = [
  "driver-android-mjpeg-fallback",
  "driver-python-starter",
  "driver-unity-poco",
];

/** Canonical ATDP v1 FrameType map across TS, Python, and Go SDKs. */
const CANONICAL_FRAME_TYPES = [
  { ts: "VideoConfig", py: "FRAME_VIDEO_CONFIG", go: "FrameVideoConfig", code: 0x01 },
  { ts: "VideoKeyframe", py: "FRAME_VIDEO_KEYFRAME", go: "FrameVideoKeyframe", code: 0x02 },
  { ts: "VideoPFrame", py: "FRAME_VIDEO_PFRAME", go: "FrameVideoPFrame", code: 0x03 },
  { ts: "ScreenMeta", py: "FRAME_SCREEN_META", go: "FrameScreenMeta", code: 0x04 },
  { ts: "ClipboardEvent", py: "FRAME_CLIPBOARD_EVENT", go: "FrameClipboardEvent", code: 0x05 },
  { ts: "Pong", py: "FRAME_PONG", go: "FramePong", code: 0x06 },
  { ts: "VideoJPEG", py: "FRAME_VIDEO_JPEG", go: "FrameVideoJPEG", code: 0x07 },
  { ts: "AudioConfig", py: "FRAME_AUDIO_CONFIG", go: "FrameAudioConfig", code: 0x08 },
  { ts: "AudioPacket", py: "FRAME_AUDIO_PACKET", go: "FrameAudioPacket", code: 0x09 },
  { ts: "TouchEvent", py: "FRAME_TOUCH_EVENT", go: "FrameTouchEvent", code: 0x10 },
  { ts: "ScrollEvent", py: "FRAME_SCROLL_EVENT", go: "FrameScrollEvent", code: 0x11 },
  { ts: "KeyEvent", py: "FRAME_KEY_EVENT", go: "FrameKeyEvent", code: 0x12 },
  { ts: "TextInject", py: "FRAME_TEXT_INJECT", go: "FrameTextInject", code: 0x13 },
  { ts: "SetClipboard", py: "FRAME_SET_CLIPBOARD", go: "FrameSetClipboard", code: 0x14 },
  { ts: "SetQuality", py: "FRAME_SET_QUALITY", go: "FrameSetQuality", code: 0x15 },
  { ts: "Ping", py: "FRAME_PING", go: "FramePing", code: 0x16 },
  { ts: "DeviceCommand", py: "FRAME_DEVICE_COMMAND", go: "FrameDeviceCommand", code: 0x17 },
];

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function assertBalancedCppDelimiters(source, label) {
  const stack = [];
  const pairs = { "{": "}", "(": ")", "[": "]" };
  const closers = new Set(["}", ")", "]"]);
  let line = 1;
  let i = 0;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === "\n") {
      line += 1;
      i += 1;
      continue;
    }

    // Single-line comment
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }

    // Block comment
    if (ch === "/" && next === "*") {
      i += 2;
      let closed = false;
      while (i < source.length) {
        if (source[i] === "\n") line += 1;
        if (source[i] === "*" && source[i + 1] === "/") {
          i += 2;
          closed = true;
          break;
        }
        i += 1;
      }
      assert.ok(closed, `${label}: unterminated block comment`);
      continue;
    }

    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const startLine = line;
      i += 1;
      let closed = false;
      while (i < source.length) {
        if (source[i] === "\\") {
          i += 2;
          continue;
        }
        if (source[i] === "\n") line += 1;
        if (source[i] === quote) {
          i += 1;
          closed = true;
          break;
        }
        i += 1;
      }
      assert.ok(closed, `${label}: unterminated ${quote} literal at line ${startLine}`);
      continue;
    }

    if (pairs[ch]) {
      stack.push({ open: ch, expected: pairs[ch], line });
    } else if (closers.has(ch)) {
      const top = stack.pop();
      assert.ok(top, `${label}: unexpected closing '${ch}' at line ${line}`);
      assert.equal(
        ch,
        top.expected,
        `${label}: mismatched '${ch}' at line ${line}, expected '${top.expected}' for '${top.open}' from line ${top.line}`
      );
    }

    i += 1;
  }

  assert.equal(
    stack.length,
    0,
    `${label}: unclosed delimiter(s): ${stack.map((s) => `'${s.open}'@L${s.line}`).join(", ")}`
  );
}

test("TypeScript ATDP v1 SDK wire protocol: constants, 12-byte BE header round-trip, errors & frame helpers", () => {
  assert.equal(ATDP_PROTOCOL_V1, "atdp/1");
  assert.equal(PROTOCOL_VERSION, 1);
  assert.equal(FRAME_HEADER_SIZE, 12);
  assert.equal(MAX_FRAME_BYTES, 16 * 1024 * 1024);

  for (const entry of CANONICAL_FRAME_TYPES) {
    assert.equal(FrameType[entry.ts], entry.code, `FrameType.${entry.ts} mismatch`);
  }
  assert.deepEqual(TouchAction, { Down: 0, Up: 1, Move: 2, Cancel: 3 });
  assert.deepEqual(KeyAction, { Down: 0, Up: 1, Click: 2 });

  // Exact big-endian 12-byte header round-trip with payload
  const ts = 1700000000123456n;
  const payload = Buffer.from([0xde, 0xad, 0xbe, 0xef, 0x42]);
  const raw = encodeFrame(FrameType.VideoKeyframe, 0x0102, ts, payload);

  assert.equal(raw.byteLength, FRAME_HEADER_SIZE + payload.byteLength);
  assert.equal(raw.readUInt8(0), PROTOCOL_VERSION);
  assert.equal(raw.readUInt8(1), FrameType.VideoKeyframe);
  assert.equal(raw.readUInt16BE(2), 0x0102);
  assert.equal(raw.readBigUInt64BE(4), ts);
  assert.deepEqual(raw.subarray(FRAME_HEADER_SIZE), payload);

  const decoded = decodeFrame(raw);
  assert.deepEqual(decoded.header, {
    version: PROTOCOL_VERSION,
    type: FrameType.VideoKeyframe,
    flags: 0x0102,
    timestampUs: ts,
  });
  assert.deepEqual(decoded.payload, payload);

  // Empty payload round-trip
  const pingRaw = encodeFrame(FrameType.Ping, 0, ts);
  assert.equal(pingRaw.byteLength, FRAME_HEADER_SIZE);
  const pingDecoded = decodeFrame(pingRaw);
  assert.equal(pingDecoded.header.type, FrameType.Ping);
  assert.equal(pingDecoded.header.timestampUs, ts);
  assert.equal(pingDecoded.payload.byteLength, 0);

  // Error handling: truncated frame (< 12 bytes) & bad version byte
  assert.throws(() => decodeFrame(Buffer.alloc(0)), /shorter than 12-byte header/i);
  assert.throws(() => decodeFrame(Buffer.alloc(11)), /shorter than 12-byte header/i);

  for (const badVersion of [0, 2, 255]) {
    const badBuf = Buffer.from(raw);
    badBuf.writeUInt8(badVersion, 0);
    assert.throws(
      () => decodeFrame(badBuf),
      new RegExp(`unsupported binary frame protocol version: ${badVersion}`)
    );
  }

  // encodeScreenMetaFrame: exact 8-byte payload + rotation in flags
  const metaBuf = encodeScreenMetaFrame(
    {
      rotation: 270,
      codedWidth: 540,
      codedHeight: 1200,
      physicalWidth: 1080,
      physicalHeight: 2400,
    },
    ts
  );
  assert.equal(metaBuf.byteLength, FRAME_HEADER_SIZE + 8);
  const decodedMeta = decodeFrame(metaBuf);
  assert.equal(decodedMeta.header.type, FrameType.ScreenMeta);
  assert.equal(decodedMeta.header.flags, 270);
  assert.equal(decodedMeta.header.timestampUs, ts);
  assert.equal(decodedMeta.payload.byteLength, 8);
  assert.equal(decodedMeta.payload.readUInt16BE(0), 540);
  assert.equal(decodedMeta.payload.readUInt16BE(2), 1200);
  assert.equal(decodedMeta.payload.readUInt16BE(4), 1080);
  assert.equal(decodedMeta.payload.readUInt16BE(6), 2400);

  // Golden vector parity with atdp_sdk.py / atdp_sdk.go
  const goldenMeta = encodeScreenMetaFrame(
    {
      rotation: 90,
      codedWidth: 576,
      codedHeight: 1440,
      physicalWidth: 576,
      physicalHeight: 1440,
    },
    1_000_000n
  );
  assert.equal(goldenMeta.toString("hex"), "0104005a00000000000f4240024005a0024005a0");

  // encodeJpegFrame helper
  const jpegBytes = Buffer.from("ffd8ffe000104a4649460001ffd9", "hex");
  const jpegBuf = encodeJpegFrame(jpegBytes, ts);
  const decodedJpeg = decodeFrame(jpegBuf);
  assert.equal(decodedJpeg.header.type, FrameType.VideoJPEG);
  assert.equal(decodedJpeg.header.flags, 0);
  assert.equal(decodedJpeg.header.timestampUs, ts);
  assert.deepEqual(decodedJpeg.payload, jpegBytes);

  // encodeTouchFrame helper + golden vector parity
  const goldenTouch = encodeTouchFrame(
    {
      action: TouchAction.Down,
      pointerId: 1,
      x: 288,
      y: 720,
      screenWidth: 576,
      screenHeight: 1440,
      pressure: 65535,
    },
    2_000_000n
  );
  assert.equal(goldenTouch.byteLength, FRAME_HEADER_SIZE + 14);
  assert.equal(
    goldenTouch.toString("hex"),
    "0110000000000000001e848000000001012002d0024005a0ffff"
  );
  const decodedTouch = decodeFrame(goldenTouch);
  assert.equal(decodedTouch.header.type, FrameType.TouchEvent);
  assert.equal(decodedTouch.header.flags, TouchAction.Down);
  assert.equal(decodedTouch.payload.readUInt32BE(0), 1);
  assert.equal(decodedTouch.payload.readUInt16BE(4), 288);
  assert.equal(decodedTouch.payload.readUInt16BE(6), 720);
  assert.equal(decodedTouch.payload.readUInt16BE(8), 576);
  assert.equal(decodedTouch.payload.readUInt16BE(10), 1440);
  assert.equal(decodedTouch.payload.readUInt16BE(12), 65535);

  // parseLoopbackAddr security guard
  assert.deepEqual(parseLoopbackAddr("127.0.0.1:9001"), { host: "127.0.0.1", port: 9001 });
  assert.deepEqual(parseLoopbackAddr("localhost:8080"), { host: "localhost", port: 8080 });
  assert.deepEqual(parseLoopbackAddr("[::1]:5555"), { host: "::1", port: 5555 });
  assert.throws(() => parseLoopbackAddr("192.168.1.10:9001"), /non-loopback/i);
  assert.throws(() => parseLoopbackAddr("0.0.0.0:9001"), /non-loopback/i);
  assert.throws(() => parseLoopbackAddr("127.0.0.1:0"), /invalid TCP port/i);
  assert.throws(() => parseLoopbackAddr("127.0.0.1:70000"), /invalid TCP port/i);
  assert.throws(() => parseLoopbackAddr("localhost"), /expected host:port/i);
});

test("Cross-language ATDP v1 wire compatibility (TypeScript ↔ Python ↔ Go)", () => {
  // 1. Python syntax compilation check on SDK + all 3 official drivers (isolated pycache)
  const pySdkPath = path.join(DRIVERS_DIR, "sdk", "atdp_sdk.py");
  const pyFiles = [
    pySdkPath,
    ...EXPECTED_DRIVERS.map((dir) => path.join(DRIVERS_DIR, dir, "driver.py")),
  ];
  const tmpPycache = fs.mkdtempSync(path.join(os.tmpdir(), "aerotest-pycache-"));
  try {
    execFileSync("python3", ["-m", "py_compile", ...pyFiles], {
      env: { ...process.env, PYTHONPYCACHEPREFIX: tmpPycache },
      stdio: "pipe",
    });
  } finally {
    fs.rmSync(tmpPycache, { recursive: true, force: true });
  }

  // Run built-in Python golden vector self-check
  const pySelfTest = execFileSync("python3", ["-B", pySdkPath], { encoding: "utf8" });
  assert.match(pySelfTest, /atdp_sdk\.py golden vectors OK/);

  // 2. Byte-for-byte wire compatibility between TypeScript and Python
  const fixedTs = 1700000000123456n;
  const jpegPayload = Buffer.from("ffd8ffe000104a46494600010101004800480000ffd9", "hex");

  const tsScreenMetaHex = encodeScreenMetaFrame(
    {
      rotation: 90,
      codedWidth: 576,
      codedHeight: 1440,
      physicalWidth: 1080,
      physicalHeight: 2400,
    },
    fixedTs
  ).toString("hex");

  const tsJpegHex = encodeFrame(FrameType.VideoJPEG, 0, fixedTs, jpegPayload).toString("hex");
  assert.equal(tsJpegHex, encodeJpegFrame(jpegPayload, fixedTs).toString("hex"));

  const tsTouchHex = encodeTouchFrame(
    {
      action: TouchAction.Move,
      pointerId: 7,
      x: 320,
      y: 640,
      screenWidth: 1080,
      screenHeight: 2400,
      pressure: 32768,
    },
    fixedTs
  ).toString("hex");

  const pyScript = [
    "import json, sys",
    `sys.path.insert(0, ${JSON.stringify(path.join(DRIVERS_DIR, "sdk"))})`,
    "import atdp_sdk as sdk",
    `ts = ${fixedTs.toString()}`,
    `jpeg_pl = bytes.fromhex(${JSON.stringify(jpegPayload.toString("hex"))})`,
    "meta_hex = sdk.encode_screen_meta_frame(576, 1440, 1080, 2400, rotation=90, timestamp_us=ts).hex()",
    "jpeg_hex = sdk.encode_frame(sdk.FRAME_VIDEO_JPEG, 0, ts, jpeg_pl).hex()",
    "jpeg_helper_hex = sdk.encode_jpeg_frame(jpeg_pl, timestamp_us=ts).hex()",
    "touch_hex = sdk.encode_touch_frame(sdk.TOUCH_MOVE, 7, 320, 640, 1080, 2400, 32768, timestamp_us=ts).hex()",
    `hdr, pl = sdk.decode_frame(bytes.fromhex(${JSON.stringify(tsScreenMetaHex)}))`,
    "print(json.dumps({",
    '  "metaHex": meta_hex,',
    '  "jpegHex": jpeg_hex,',
    '  "jpegHelperHex": jpeg_helper_hex,',
    '  "touchHex": touch_hex,',
    '  "decodedFromTs": {"version": hdr.version, "type": hdr.frame_type, "flags": hdr.flags, "timestampUs": hdr.timestamp_us, "payloadHex": pl.hex()},',
    "}))",
  ].join("\n");

  const pyOut = JSON.parse(execFileSync("python3", ["-B", "-c", pyScript], { encoding: "utf8" }));
  assert.equal(pyOut.metaHex, tsScreenMetaHex, "ScreenMeta wire bytes differ between TS and Python");
  assert.equal(pyOut.jpegHex, tsJpegHex, "VideoJPEG wire bytes differ between TS and Python");
  assert.equal(pyOut.jpegHelperHex, tsJpegHex, "encode_jpeg_frame wire bytes differ between TS and Python");
  assert.equal(pyOut.touchHex, tsTouchHex, "TouchEvent wire bytes differ between TS and Python");
  assert.deepEqual(pyOut.decodedFromTs, {
    version: PROTOCOL_VERSION,
    type: FrameType.ScreenMeta,
    flags: 90,
    timestampUs: Number(fixedTs),
    payloadHex: "024005a004380960",
  });

  // Verify Python SDK constant declarations match canonical FrameType table
  const pySrc = fs.readFileSync(pySdkPath, "utf8");
  for (const entry of CANONICAL_FRAME_TYPES) {
    const hex = `0x${entry.code.toString(16).padStart(2, "0")}`;
    assert.match(
      pySrc,
      new RegExp(`\\b${entry.py}\\s*=\\s*${hex}\\b`, "i"),
      `atdp_sdk.py missing or mismatched constant ${entry.py} = ${hex}`
    );
  }

  // 3. Go SDK constant parity + AST syntax verification
  const goSdkPath = path.join(DRIVERS_DIR, "sdk", "atdp_sdk.go");
  const goSrc = fs.readFileSync(goSdkPath, "utf8");

  assert.match(goSrc, /\bATDPProtocolV1\s*=\s*"atdp\/1"/);
  assert.match(goSrc, /\bProtocolVersion\s*=\s*(?:uint8\()?\s*1\s*\)?/);
  assert.match(goSrc, /\bFrameHeaderSize\s*=\s*12\b/);

  for (const entry of CANONICAL_FRAME_TYPES) {
    const hex = `0x${entry.code.toString(16).padStart(2, "0")}`;
    assert.match(
      goSrc,
      new RegExp(`\\b${entry.go}\\s+FrameType\\s*=\\s*${hex}\\b`, "i"),
      `atdp_sdk.go missing or mismatched constant ${entry.go} = ${hex}`
    );
  }

  // Embedded golden vectors in atdp_sdk.go must match TS encoder output
  assert.ok(
    goSrc.includes("0104005a00000000000f4240024005a0024005a0"),
    "atdp_sdk.go missing matching ScreenMeta golden vector"
  );
  assert.ok(
    goSrc.includes("0110000000000000001e848000000001012002d0024005a0ffff"),
    "atdp_sdk.go missing matching TouchEvent golden vector"
  );

  // If gofmt is in PATH, parse the full Go AST cleanly (works without go.mod)
  const gofmtRes = spawnSync("gofmt", ["-e", goSdkPath], { encoding: "utf8" });
  if (gofmtRes.error?.code !== "ENOENT") {
    assert.equal(gofmtRes.error, undefined, `gofmt failed to execute: ${gofmtRes.error?.message}`);
    assert.equal(gofmtRes.status, 0, `gofmt reported Go syntax errors:\n${gofmtRes.stderr}`);
    assert.equal(gofmtRes.stderr.trim(), "", `gofmt emitted diagnostics:\n${gofmtRes.stderr}`);
  }

  // If go toolchain is in PATH, execute Go SDK's built-in --self-test golden vector check
  const goRunRes = spawnSync("go", ["run", goSdkPath, "--self-test"], { encoding: "utf8" });
  if (goRunRes.error?.code !== "ENOENT") {
    assert.equal(goRunRes.error, undefined, `go run failed to execute: ${goRunRes.error?.message}`);
    assert.equal(goRunRes.status, 0, `go run --self-test failed:\n${goRunRes.stderr}`);
    assert.match(goRunRes.stdout, /atdp_sdk\.go golden vectors OK/);
  }
});

test("Official ATDP v1 driver manifests, stdio handshake & full 21/21 registry.json SHA-256 verification", () => {
  const actualDriverDirs = fs
    .readdirSync(DRIVERS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== "sdk")
    .map((d) => d.name)
    .sort();
  assert.deepEqual(actualDriverDirs, [...EXPECTED_DRIVERS].sort());

  // Validate all 3 official ATDP v1 driver manifests & live JSON-RPC handshake
  const driverManifests = new Map();
  for (const dir of EXPECTED_DRIVERS) {
    const manifestPath = path.join(DRIVERS_DIR, dir, "plugin.json");
    assert.ok(fs.existsSync(manifestPath), `${dir}: plugin.json missing`);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    driverManifests.set(dir, manifest);

    assert.equal(manifest.id, dir, `${dir}: id must match directory name`);
    assert.match(manifest.version, /^\d+\.\d+\.\d+/);
    assert.equal(manifest.category, "device-driver");
    assert.equal(manifest.kind, "device-driver");
    assert.equal(manifest.trustTier, "native-process");
    assert.ok(
      Array.isArray(manifest.capabilities) && manifest.capabilities.length >= 1,
      `${dir}: capabilities must be a non-empty array`
    );
    assert.equal(manifest.driver?.protocol, ATDP_PROTOCOL_V1);
    assert.equal(manifest.driver?.entry?.default, "driver.py");

    const scriptPath = path.join(DRIVERS_DIR, dir, "driver.py");
    assert.ok(fs.existsSync(scriptPath), `${dir}: driver.py missing`);
    assert.ok(fs.statSync(scriptPath).size > 0, `${dir}: driver.py is empty`);
    assert.equal(
      manifest.driver?.sha256?.default,
      sha256File(scriptPath),
      `${dir}: plugin.json driver.sha256.default mismatch`
    );

    // Verify stdio NDJSON JSON-RPC 2.0 handshake against each driver process
    const rpcInput = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "handshake",
      params: { protocol: ATDP_PROTOCOL_V1 },
    }) + "\n";
    const rpcRes = execFileSync("python3", ["-B", scriptPath], {
      input: rpcInput,
      encoding: "utf8",
      timeout: 5000,
    });
    const firstLine = rpcRes.trim().split(/\r?\n/)[0];
    const parsed = JSON.parse(firstLine);
    assert.equal(parsed.jsonrpc, "2.0");
    assert.equal(parsed.id, 1);
    assert.equal(parsed.result?.protocol, ATDP_PROTOCOL_V1);
    assert.equal(parsed.result?.driverId, dir);
    assert.equal(parsed.result?.version, manifest.version);
    assert.deepEqual(parsed.result?.capabilities, manifest.capabilities);
  }

  // Full 21/21 registry.json SHA-256 & integrity verification
  const registryPath = path.join(ROOT, "registry.json");
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  assert.ok(Array.isArray(registry.plugins), "registry.json must contain a plugins array");
  assert.equal(registry.plugins.length, 21, `Expected 21 entries in registry.json, got ${registry.plugins.length}`);

  const validCategories = new Set((registry.categories ?? []).map((c) => c.id));
  const seenIds = new Set();
  const categoryCounts = new Map();

  for (const entry of registry.plugins) {
    assert.ok(typeof entry.id === "string" && entry.id.length > 0, "registry entry missing id");
    assert.equal(seenIds.has(entry.id), false, `duplicate id in registry.json: ${entry.id}`);
    seenIds.add(entry.id);

    assert.ok(validCategories.has(entry.category), `${entry.id}: unknown category ${entry.category}`);
    categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1);

    assert.match(entry.sha256 ?? "", /^[0-9a-f]{64}$/, `${entry.id}: invalid sha256 format`);
    assert.ok(
      typeof entry.repoPath === "string" && entry.repoPath.length > 0 && !entry.repoPath.includes(".."),
      `${entry.id}: invalid repoPath ${entry.repoPath}`
    );

    let hashTarget;
    if (entry.category === "device-driver") {
      hashTarget = path.join(ROOT, entry.repoPath, "driver.py");
      const manifest = driverManifests.get(entry.id);
      assert.ok(manifest, `${entry.id}: device-driver not found in drivers/`);
      assert.equal(entry.sha256, manifest.driver.sha256.default, `${entry.id}: registry sha256 != plugin.json sha256`);
    } else if (entry.category === "rom-quirks") {
      hashTarget = path.join(ROOT, entry.repoPath);
    } else if (entry.category === "studio-panel") {
      hashTarget = path.join(ROOT, entry.repoPath, "plugin.json");
      const panelManifest = JSON.parse(fs.readFileSync(hashTarget, "utf8"));
      assert.equal(panelManifest.id, entry.id, `${entry.id}: studio-panel plugin.json id mismatch`);
    } else {
      assert.fail(`${entry.id}: unhandled registry category "${entry.category}"`);
    }

    assert.ok(fs.existsSync(hashTarget), `${entry.id}: hash target missing (${hashTarget})`);
    const actualSha = sha256File(hashTarget);
    assert.equal(
      actualSha,
      entry.sha256,
      `${entry.id}: SHA-256 mismatch for ${path.relative(ROOT, hashTarget)} (expected ${entry.sha256}, actual ${actualSha})`
    );
  }

  assert.equal(categoryCounts.get("device-driver"), 3);
  assert.equal(categoryCounts.get("rom-quirks"), 8);
  assert.equal(categoryCounts.get("studio-panel"), 10);
});

test("hardware/esp32-s3-hid firmware files, PlatformIO config & C++ USB HID sanity", () => {
  const readmePath = path.join(HARDWARE_HID_DIR, "README.md");
  const pioPath = path.join(HARDWARE_HID_DIR, "platformio.ini");
  const mainCppPath = path.join(HARDWARE_HID_DIR, "src", "main.cpp");

  for (const filePath of [readmePath, pioPath, mainCppPath]) {
    assert.ok(fs.existsSync(filePath), `Missing firmware file: ${path.relative(ROOT, filePath)}`);
    assert.ok(fs.statSync(filePath).size > 0, `Empty firmware file: ${path.relative(ROOT, filePath)}`);
  }

  const readme = fs.readFileSync(readmePath, "utf8");
  const pio = fs.readFileSync(pioPath, "utf8");
  const mainCpp = fs.readFileSync(mainCppPath, "utf8");

  // platformio.ini targets ESP32-S3 with Arduino framework
  assert.match(pio, /^\[env:[^\]]*esp32-s3[^\]]*\]/m, "platformio.ini missing esp32-s3 environment section");
  assert.match(pio, /^platform\s*=\s*espressif32\b/m, "platformio.ini missing platform = espressif32");
  assert.match(pio, /^board\s*=\s*esp32-s3\S*/m, "platformio.ini missing esp32-s3 board");
  assert.match(pio, /^framework\s*=\s*arduino\b/m, "platformio.ini missing framework = arduino");

  // src/main.cpp USB HID setup, protocol parity with README, Arduino entrypoints & balanced syntax
  assert.match(mainCpp, /#include\s*<USB\.h>/, "src/main.cpp missing #include <USB.h>");
  assert.match(mainCpp, /#include\s*<USBHID\.h>/, "src/main.cpp missing #include <USBHID.h>");
  assert.match(mainCpp, /\bUSBHIDDevice\b/, "src/main.cpp missing USBHIDDevice implementation");
  assert.match(mainCpp, /\bUSB\.begin\s*\(\s*\)/, "src/main.cpp missing USB.begin()");
  assert.match(mainCpp, /\bSendReport\s*\(/, "src/main.cpp missing HID SendReport call");
  assert.match(mainCpp, /\bvoid\s+setup\s*\(\s*\)/, "src/main.cpp missing Arduino setup()");
  assert.match(mainCpp, /\bvoid\s+loop\s*\(\s*\)/, "src/main.cpp missing Arduino loop()");
  assert.ok(mainCpp.includes("aerotest-hid/1"), "src/main.cpp missing aerotest-hid/1 protocol constant");
  assert.ok(readme.includes("aerotest-hid/1"), "hardware/esp32-s3-hid/README.md missing aerotest-hid/1 protocol docs");

  assertBalancedCppDelimiters(mainCpp, "hardware/esp32-s3-hid/src/main.cpp");
});
