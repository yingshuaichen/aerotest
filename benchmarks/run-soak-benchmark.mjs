#!/usr/bin/env node
/**
 * AeroTest Reproducible Soak & Reliability Benchmark Runner
 * Zero external dependencies · Node.js >= 22
 *
 * Modes:
 *   1. Live mode (default):
 *      Polls AeroTest server health + live UI hierarchy capture on a physical device
 *      across N iterations, recording p50/p95/p99/max latency, success rate,
 *      error breakdown (timeout / stale_snapshot / http_5xx / http_4xx / network),
 *      consecutive failure streaks, and estimated MTBF.
 *   2. Dry-run mode (--dry-run):
 *      Deterministic synthetic validation mode for offline CI testing.
 *      Explicitly labeled `mode: "dry-run"` so it can NEVER be mistaken for live hardware metrics.
 */

import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const DEFAULT_SERVER = "http://127.0.0.1:8080";
const DEFAULT_ITERATIONS = 50;
const DEFAULT_INTERVAL_MS = 500;
const DEFAULT_TIMEOUT_MS = 5000;

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

/**
 * Computes nearest-rank percentile on a numeric array (0 <= p <= 100).
 */
export function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  const idx = Math.min(sorted.length - 1, Math.max(0, rank - 1));
  return round2(sorted[idx]);
}

/**
 * Deterministic Mulberry32 PRNG for reproducible --dry-run CI harness verification.
 */
function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function classifyHttpOrFetchError(err, status) {
  if (status === 408 || status === 504) return "timeout";
  if (status === 409) return "stale_snapshot";
  if (status >= 500 && status <= 599) return "http_5xx";
  if (status >= 400 && status <= 499) return "http_4xx";
  if (err) {
    const name = String(err.name || "");
    const msg = String(err.message || "");
    if (name === "TimeoutError" || name === "AbortError" || /timeout|timed out/i.test(msg)) {
      return "timeout";
    }
  }
  return "network";
}

function extractSnapshotMeta(parsed) {
  const src = parsed?.data ?? parsed ?? {};
  const snapshotId = typeof src.snapshotId === "string" && src.snapshotId.length > 0 ? src.snapshotId : null;
  const stale =
    src.staleSnapshot === true ||
    src.code === "SNAPSHOT_STALE" ||
    src.error === "SNAPSHOT_STALE";
  const count = Array.isArray(src.compactElements)
    ? src.compactElements.length
    : Array.isArray(src.elements)
      ? src.elements.length
      : null;
  return { snapshotId, stale, elementCount: count };
}

async function runSingleLiveIteration({ serverUrl, serial, token, timeoutMs, uiEndpointCache }) {
  const base = serverUrl.replace(/\/+$/, "");
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const started = performance.now();
  try {
    // 1. Lightweight health probe
    const healthRes = await fetch(`${base}/api/v1/health`, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!healthRes.ok) {
      const latencyMs = round2(performance.now() - started);
      return {
        ok: false,
        latencyMs,
        status: healthRes.status,
        errorCategory: classifyHttpOrFetchError(null, healthRes.status),
        detail: `Health check returned HTTP ${healthRes.status}`,
      };
    }

    // 2. UI hierarchy capture (auto-select /ui-hierarchy or fallback /ui-tree)
    const candidates = uiEndpointCache.path
      ? [uiEndpointCache.path]
      : [
          `/api/v1/devices/${encodeURIComponent(serial)}/ui-hierarchy`,
          `/api/v1/devices/${encodeURIComponent(serial)}/ui-tree`,
        ];

    let uiRes = null;
    let usedPath = candidates[0];
    for (const relPath of candidates) {
      usedPath = relPath;
      const res = await fetch(`${base}${relPath}`, {
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 404 && candidates.length > 1 && relPath === candidates[0]) {
        continue;
      }
      uiRes = res;
      if (res.ok) uiEndpointCache.path = relPath;
      break;
    }

    const latencyMs = round2(performance.now() - started);
    if (!uiRes) {
      return {
        ok: false,
        latencyMs,
        status: 404,
        errorCategory: "http_4xx",
        detail: "UI hierarchy endpoint returned HTTP 404",
      };
    }

    const bodyText = await uiRes.text();
    let parsed = null;
    try {
      parsed = JSON.parse(bodyText);
    } catch {
      // non-JSON response handled below
    }

    if (!uiRes.ok) {
      const meta = extractSnapshotMeta(parsed);
      return {
        ok: false,
        latencyMs,
        status: uiRes.status,
        errorCategory: meta.stale ? "stale_snapshot" : classifyHttpOrFetchError(null, uiRes.status),
        detail: `GET ${usedPath} returned HTTP ${uiRes.status}`,
      };
    }

    const meta = extractSnapshotMeta(parsed);
    if (meta.stale) {
      return {
        ok: false,
        latencyMs,
        status: uiRes.status,
        errorCategory: "stale_snapshot",
        detail: "Server flagged SNAPSHOT_STALE",
      };
    }

    return {
      ok: true,
      latencyMs,
      status: uiRes.status,
      snapshotId: meta.snapshotId,
      elementCount: meta.elementCount,
      bytes: Buffer.byteLength(bodyText, "utf8"),
    };
  } catch (err) {
    const latencyMs = round2(performance.now() - started);
    return {
      ok: false,
      latencyMs,
      status: 0,
      errorCategory: classifyHttpOrFetchError(err, 0),
      detail: String(err?.message || err),
    };
  }
}

function runDryRunSamples(iterations, intervalMs) {
  const rand = mulberry32(0xae207e57 ^ iterations);
  const samples = [];
  for (let i = 0; i < iterations; i++) {
    // Deterministic synthetic latency curve (24ms..78ms with an occasional synthetic tail)
    const u = rand();
    const baseMs = 24 + u * 36;
    const tailMs = i === iterations - 1 && iterations >= 5 ? 18.5 : u > 0.92 ? 22.0 : 0;
    const latencyMs = round2(baseMs + tailMs);
    samples.push({
      iteration: i + 1,
      ok: true,
      latencyMs,
      status: 200,
      snapshotId: `snap_dryrun_${String(i + 1).padStart(4, "0")}`,
      elementCount: 16,
      bytes: 1420,
    });
  }
  const simulatedElapsedSec = round2(((iterations - 1) * intervalMs + samples.reduce((s, x) => s + x.latencyMs, 0)) / 1000);
  return { samples, elapsedSeconds: Math.max(0.01, simulatedElapsedSec) };
}

function summarizeSoakRun({ mode, serverUrl, serial, iterations, intervalMs, timeoutMs, samples, elapsedSeconds, uiEndpoint }) {
  const succeeded = samples.filter((s) => s.ok).length;
  const failed = samples.length - succeeded;
  const successRate = samples.length > 0 ? round4(succeeded / samples.length) : 0;

  const errorBreakdown = {
    timeout: 0,
    stale_snapshot: 0,
    http_5xx: 0,
    http_4xx: 0,
    network: 0,
  };

  let currentStreak = 0;
  let maxConsecutiveFailures = 0;
  const failureStreaks = [];

  for (const s of samples) {
    if (!s.ok) {
      const cat = s.errorCategory in errorBreakdown ? s.errorCategory : "network";
      errorBreakdown[cat] += 1;
      currentStreak += 1;
      if (currentStreak > maxConsecutiveFailures) maxConsecutiveFailures = currentStreak;
    } else if (currentStreak > 0) {
      failureStreaks.push(currentStreak);
      currentStreak = 0;
    }
  }
  if (currentStreak > 0) failureStreaks.push(currentStreak);

  const okLatencies = samples.filter((s) => s.ok).map((s) => s.latencyMs);
  const latencyBasis = okLatencies.length > 0 ? okLatencies : samples.map((s) => s.latencyMs);
  const minMs = latencyBasis.length > 0 ? round2(Math.min(...latencyBasis)) : 0;
  const maxMs = latencyBasis.length > 0 ? round2(Math.max(...latencyBasis)) : 0;
  const meanMs =
    latencyBasis.length > 0
      ? round2(latencyBasis.reduce((acc, v) => acc + v, 0) / latencyBasis.length)
      : 0;
  const p50Ms = percentile(latencyBasis, 50);
  const p95Ms = percentile(latencyBasis, 95);
  const p99Ms = percentile(latencyBasis, 99);

  const estimatedMtbf =
    failed === 0
      ? {
          observedFailures: 0,
          meanIterationsBetweenFailures: null,
          meanSecondsBetweenFailures: null,
          lowerBoundIterations: iterations,
          lowerBoundSeconds: round2(elapsedSeconds),
          note: `Zero failures observed across ${iterations} iterations (empirical lower bound > ${iterations} iterations / ${round2(elapsedSeconds)}s).`,
        }
      : {
          observedFailures: failed,
          meanIterationsBetweenFailures: round2(iterations / failed),
          meanSecondsBetweenFailures: round2(elapsedSeconds / failed),
          lowerBoundIterations: null,
          lowerBoundSeconds: null,
          note: "Observed mean iterations and wall-clock seconds between failures.",
        };

  return {
    benchmark: "aerotest-soak-reliability",
    version: "1.5.12",
    mode,
    measurementType: mode === "dry-run" ? "synthetic-ci-validation" : "live-hardware",
    ...(mode === "dry-run"
      ? {
          warning:
            "SYNTHETIC DRY-RUN DATA — FOR HARNESS/CI VALIDATION ONLY, NOT LIVE HARDWARE MEASUREMENTS.",
        }
      : {}),
    generatedAt: new Date().toISOString(),
    config: {
      serverUrl,
      serial,
      uiEndpoint: uiEndpoint || null,
      iterations,
      intervalMs,
      timeoutMs,
    },
    iterations,
    succeeded,
    failed,
    successRate,
    successRatePct: round2(successRate * 100),
    elapsedSeconds: round2(elapsedSeconds),
    minMs,
    meanMs,
    p50Ms,
    p95Ms,
    p99Ms,
    maxMs,
    latencyMs: {
      minMs,
      meanMs,
      p50Ms,
      p95Ms,
      p99Ms,
      maxMs,
    },
    errorBreakdown,
    maxConsecutiveFailures,
    failureStreaks,
    estimatedMtbf,
  };
}

function formatMarkdownReport(report) {
  const lines = [];
  const titleSuffix =
    report.mode === "dry-run" ? "Dry-Run Validation Mode — Synthetic" : "Live Hardware Mode";
  lines.push(`# AeroTest Soak & Reliability Benchmark (${titleSuffix})`);
  lines.push("");

  if (report.mode === "dry-run") {
    lines.push(`> **WARNING**: \`mode: "dry-run"\` — ${report.warning}`);
    lines.push("");
  }

  lines.push("## Run Summary");
  lines.push("");
  lines.push("| Metric | Value |");
  lines.push("| :--- | :--- |");
  lines.push(`| **Mode** | \`${report.mode}\` (\`${report.measurementType}\`) |`);
  lines.push(`| **Target Server / Serial** | \`${report.config.serverUrl}\` · \`${report.config.serial}\` |`);
  lines.push(`| **Iterations / Interval** | ${report.iterations} iterations · ${report.config.intervalMs} ms interval |`);
  lines.push(`| **Success Rate** | **${report.successRatePct.toFixed(2)}%** (${report.succeeded}/${report.iterations}, \`successRate=${report.successRate}\`) |`);
  lines.push(`| **Latency (\`min\` / \`mean\`)** | ${report.minMs} ms / ${report.meanMs} ms |`);
  lines.push(`| **Latency (\`p50\` / \`p95\` / \`p99\` / \`max\`)** | **${report.p50Ms} ms** / **${report.p95Ms} ms** / **${report.p99Ms} ms** / ${report.maxMs} ms |`);
  lines.push(`| **Max Consecutive Failures** | ${report.maxConsecutiveFailures} |`);
  lines.push(
    `| **Estimated MTBF** | ${
      report.failed === 0
        ? `> ${report.estimatedMtbf.lowerBoundIterations} iterations (> ${report.estimatedMtbf.lowerBoundSeconds}s, 0 failures)`
        : `${report.estimatedMtbf.meanIterationsBetweenFailures} iterations (${report.estimatedMtbf.meanSecondsBetweenFailures}s)`
    } |`
  );
  lines.push("");
  lines.push("## Error Breakdown");
  lines.push("");
  lines.push("| Category | Count |");
  lines.push("| :--- | ---: |");
  lines.push(`| \`timeout\` | ${report.errorBreakdown.timeout} |`);
  lines.push(`| \`stale_snapshot\` | ${report.errorBreakdown.stale_snapshot} |`);
  lines.push(`| \`http_5xx\` | ${report.errorBreakdown.http_5xx} |`);
  lines.push(`| \`http_4xx\` | ${report.errorBreakdown.http_4xx} |`);
  lines.push(`| \`network\` | ${report.errorBreakdown.network} |`);

  return `${lines.join("\n")}\n`;
}

function parseArgs(argv) {
  const opts = {
    serverUrl: DEFAULT_SERVER,
    serial: null,
    iterations: DEFAULT_ITERATIONS,
    intervalMs: DEFAULT_INTERVAL_MS,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    token: null,
    dryRun: false,
    json: false,
    out: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--server") {
      opts.serverUrl = argv[++i];
    } else if (arg === "--serial") {
      opts.serial = argv[++i];
    } else if (arg === "--iterations") {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val <= 0) {
        throw new Error("--iterations must be a positive integer");
      }
      opts.iterations = val;
    } else if (arg === "--interval-ms") {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val < 0) {
        throw new Error("--interval-ms must be a non-negative integer");
      }
      opts.intervalMs = val;
    } else if (arg === "--timeout-ms") {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val <= 0) {
        throw new Error("--timeout-ms must be a positive integer");
      }
      opts.timeoutMs = val;
    } else if (arg === "--token") {
      opts.token = argv[++i];
    } else if (arg === "--out") {
      opts.out = argv[++i];
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

function printHelp() {
  console.log(`AeroTest Reproducible Soak & Reliability Benchmark

Usage:
  node benchmarks/run-soak-benchmark.mjs [options]

Options:
  --server <url>       AeroTest server URL (default: http://127.0.0.1:8080)
  --serial <serial>    Target device serial (required unless --dry-run)
  --iterations <N>     Number of soak iterations (default: 50)
  --interval-ms <ms>   Delay between iterations in ms (default: 500)
  --timeout-ms <ms>    Per-request HTTP timeout in ms (default: 5000)
  --token <jwt>        Optional Bearer token for authenticated LAN/Enterprise servers
  --dry-run            Deterministic synthetic CI validation mode (never live metrics)
  --json               Print structured JSON report instead of Markdown
  --out <path>         Write report output to a file
  -h, --help           Show this help message
`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  let report;
  if (opts.dryRun) {
    const serial = opts.serial || "DRY-RUN-SYNTHETIC-001";
    const { samples, elapsedSeconds } = runDryRunSamples(opts.iterations, opts.intervalMs);
    report = summarizeSoakRun({
      mode: "dry-run",
      serverUrl: opts.serverUrl,
      serial,
      iterations: opts.iterations,
      intervalMs: opts.intervalMs,
      timeoutMs: opts.timeoutMs,
      samples,
      elapsedSeconds,
      uiEndpoint: "synthetic://dry-run",
    });
  } else {
    if (!opts.serial) {
      throw new Error("--serial <SERIAL> is required in live mode (or pass --dry-run for offline CI validation)");
    }
    const uiEndpointCache = { path: null };
    const samples = [];
    const runStart = performance.now();

    for (let i = 0; i < opts.iterations; i++) {
      const sample = await runSingleLiveIteration({
        serverUrl: opts.serverUrl,
        serial: opts.serial,
        token: opts.token,
        timeoutMs: opts.timeoutMs,
        uiEndpointCache,
      });
      samples.push({ iteration: i + 1, ...sample });
      if (i + 1 < opts.iterations && opts.intervalMs > 0) {
        await delay(opts.intervalMs);
      }
    }

    const elapsedSeconds = Math.max(0.001, (performance.now() - runStart) / 1000);
    report = summarizeSoakRun({
      mode: "live",
      serverUrl: opts.serverUrl,
      serial: opts.serial,
      iterations: opts.iterations,
      intervalMs: opts.intervalMs,
      timeoutMs: opts.timeoutMs,
      samples,
      elapsedSeconds,
      uiEndpoint: uiEndpointCache.path,
    });
  }

  const output = opts.json ? `${JSON.stringify(report, null, 2)}\n` : formatMarkdownReport(report);

  if (opts.out) {
    const outPath = path.resolve(opts.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, output, "utf8");
  }

  process.stdout.write(output);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`[aerotest-soak-benchmark] Error: ${err.message}`);
    process.exitCode = 1;
  });
}
