import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOKEN_SCRIPT = path.join(ROOT, "benchmarks/run-token-benchmark.mjs");
const SOAK_SCRIPT = path.join(ROOT, "benchmarks/run-soak-benchmark.mjs");

function runNodeAsync(scriptPath, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

test("run-token-benchmark.mjs --json returns valid deterministic fixture metrics across 3 realistic scenarios", () => {
  const raw = execFileSync(process.execPath, [TOKEN_SCRIPT, "--json"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  const data = JSON.parse(raw);

  assert.equal(data.mode, "fixture");
  assert.equal(data.measurementType, "deterministic-structural");
  assert.equal(Array.isArray(data.scenarios), true);
  assert.equal(data.scenarios.length, 3);

  const ids = data.scenarios.map((s) => s.id);
  assert.deepEqual(ids, [
    "ecommerce_checkout",
    "social_feed_scroll",
    "settings_permission_flow",
  ]);

  for (const sc of data.scenarios) {
    assert.ok(sc.screens.length >= 3, `${sc.id} should contain multiple realistic screens`);
    for (const scr of sc.screens) {
      assert.match(scr.snapshotId, /^snap_[0-9a-f]{16}$/);
      assert.ok(scr.interactiveElementCount > 0);
      assert.ok(scr.compactE1.tokens > 0);
      assert.ok(
        scr.compactE1.tokens < scr.rawXml.tokens,
        `${sc.id}/${scr.name}: #E1 tokens (${scr.compactE1.tokens}) must be < raw XML tokens (${scr.rawXml.tokens})`
      );
      assert.ok(
        scr.compactE1.tokens < scr.vision.openaiHighDetailTokens,
        `${sc.id}/${scr.name}: #E1 tokens (${scr.compactE1.tokens}) must be < OpenAI vision tokens (${scr.vision.openaiHighDetailTokens})`
      );
    }

    assert.ok(sc.averagesPerStep.compactE1Tokens < sc.averagesPerStep.rawXmlTokens);
    assert.ok(sc.journeyCost.compactE1Tokens < sc.journeyCost.rawXmlTokens);
    assert.ok(sc.journeyCost.compactE1Tokens < sc.journeyCost.openaiVisionTokens);
    assert.ok(sc.journeyCost.compactE1Tokens < sc.journeyCost.standardVlmTokensRange[0]);
    assert.equal(sc.journeyCost.crystallizedYamlReplayTokens, 0);
  }

  assert.ok(data.summary.avgCompactE1TokensPerStep < data.summary.avgRawXmlTokensPerStep);
  assert.ok(data.summary.avgJourneyCompactE1Tokens < data.summary.avgJourneyOpenAiVisionTokens);
  assert.ok(data.summary.avgJourneyCompactE1Tokens < data.summary.avgJourneyStandardVlmRange[0]);
  assert.equal(data.summary.crystallizedYamlReplayTokens, 0);
});

test("run-token-benchmark.mjs renders Markdown summary and writes --out report cleanly", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aerotest-token-bench-"));
  const outPath = path.join(tmpDir, "token-report.md");
  try {
    const md = execFileSync(process.execPath, [TOKEN_SCRIPT, "--out", outPath], {
      cwd: ROOT,
      encoding: "utf8",
    });
    assert.ok(md.includes("Deterministic Fixture Mode"));
    assert.ok(md.includes("ecommerce_checkout"));
    assert.ok(md.includes("social_feed_scroll"));
    assert.ok(md.includes("settings_permission_flow"));
    assert.ok(md.includes("10-Step User Journey"));
    assert.equal(fs.readFileSync(outPath, "utf8"), md);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("run-soak-benchmark.mjs --dry-run --iterations 10 --json returns valid deterministic metrics", () => {
  const raw1 = execFileSync(
    process.execPath,
    [SOAK_SCRIPT, "--dry-run", "--iterations", "10", "--json"],
    { cwd: ROOT, encoding: "utf8" }
  );
  const raw2 = execFileSync(
    process.execPath,
    [SOAK_SCRIPT, "--dry-run", "--iterations", "10", "--json"],
    { cwd: ROOT, encoding: "utf8" }
  );

  const data = JSON.parse(raw1);
  const data2 = JSON.parse(raw2);

  assert.equal(data.mode, "dry-run");
  assert.equal(data.measurementType, "synthetic-ci-validation");
  assert.match(data.warning, /SYNTHETIC DRY-RUN/i);
  assert.equal(data.iterations, 10);
  assert.equal(data.succeeded + data.failed, 10);

  for (const key of ["minMs", "meanMs", "p50Ms", "p95Ms", "p99Ms", "maxMs"]) {
    assert.equal(typeof data[key], "number", `${key} must be numeric`);
    assert.equal(Number.isFinite(data[key]), true, `${key} must be finite`);
    assert.ok(data[key] > 0, `${key} must be positive`);
  }
  assert.ok(data.minMs <= data.p50Ms);
  assert.ok(data.p50Ms <= data.p95Ms);
  assert.ok(data.p95Ms <= data.p99Ms);
  assert.ok(data.p99Ms <= data.maxMs);

  assert.equal(typeof data.successRate, "number");
  assert.ok(data.successRate >= 0 && data.successRate <= 1);

  for (const cat of ["timeout", "stale_snapshot", "http_5xx", "network"]) {
    assert.equal(typeof data.errorBreakdown[cat], "number");
  }
  assert.equal(typeof data.maxConsecutiveFailures, "number");
  assert.ok(data.estimatedMtbf && typeof data.estimatedMtbf === "object");

  // Deterministic across repeated CI runs
  assert.equal(data.p50Ms, data2.p50Ms);
  assert.equal(data.p95Ms, data2.p95Ms);
  assert.equal(data.p99Ms, data2.p99Ms);
});

test("run-soak-benchmark.mjs renders Markdown dry-run warning and writes --out cleanly", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aerotest-soak-bench-"));
  const outPath = path.join(tmpDir, "soak-report.md");
  try {
    const md = execFileSync(
      process.execPath,
      [SOAK_SCRIPT, "--dry-run", "--iterations", "5", "--out", outPath],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.ok(md.includes('mode: "dry-run"'));
    assert.ok(md.includes("Error Breakdown"));
    assert.ok(md.includes("Estimated MTBF"));
    assert.equal(fs.readFileSync(outPath, "utf8"), md);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Live HTTP modes for both benchmark runners work cleanly against a local AeroTest REST mock", async () => {
  let uiCalls = 0;
  const server = http.createServer((req, res) => {
    if (req.url === "/api/v1/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, version: "1.5.11" }));
      return;
    }
    if (req.url === "/api/v1/devices/TEST-DEV-01/ui-hierarchy") {
      uiCalls += 1;
      if (uiCalls === 3) {
        res.writeHead(409, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, staleSnapshot: true, code: "SNAPSHOT_STALE" }));
        return;
      }
      if (uiCalls === 4) {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "device busy" }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          serial: "TEST-DEV-01",
          width: 1080,
          height: 2400,
          activePackage: "com.example.shop",
          snapshotId: "snap_0123456789abcdef",
          compactElements: [
            {
              ref: "#E1",
              text: "Checkout",
              resourceId: "com.example.shop:id/btn_checkout",
              className: "android.widget.Button",
              clickable: true,
              centerX: 540,
              centerY: 2200,
            },
          ],
          root: { id: "0", className: "hierarchy", children: [] },
        })
      );
      return;
    }
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const tokenRes = await runNodeAsync(TOKEN_SCRIPT, [
      "--live",
      baseUrl,
      "--serial",
      "TEST-DEV-01",
      "--json",
    ]);
    assert.equal(tokenRes.code, 0, tokenRes.stderr);
    const tokenReport = JSON.parse(tokenRes.stdout);
    assert.equal(tokenReport.mode, "live");
    assert.equal(tokenReport.target.serial, "TEST-DEV-01");
    assert.equal(tokenReport.target.snapshotId, "snap_0123456789abcdef");
    assert.equal(tokenReport.target.interactiveElementCount, 1);
    assert.ok(tokenReport.measurements.compactE1.tokens > 0);

    const soakRes = await runNodeAsync(SOAK_SCRIPT, [
      "--server",
      baseUrl,
      "--serial",
      "TEST-DEV-01",
      "--iterations",
      "5",
      "--interval-ms",
      "0",
      "--json",
    ]);
    assert.equal(soakRes.code, 0, soakRes.stderr);
    const soakReport = JSON.parse(soakRes.stdout);
    assert.equal(soakReport.mode, "live");
    assert.equal(soakReport.iterations, 5);
    assert.equal(soakReport.succeeded, 3);
    assert.equal(soakReport.failed, 2);
    assert.equal(soakReport.errorBreakdown.stale_snapshot, 1);
    assert.equal(soakReport.errorBreakdown.http_5xx, 1);
    assert.equal(soakReport.maxConsecutiveFailures, 2);
    assert.equal(soakReport.successRate, 0.6);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Benchmark docs, compare matrix, VitePress sidebar registration, and README links exist and stay consistent", () => {
  const requiredFiles = [
    "benchmarks/README.md",
    "benchmarks/compare-matrix.md",
    "docs-site/guide/benchmarks.md",
    "docs-site/zh/guide/benchmarks.md",
  ];
  for (const rel of requiredFiles) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
    const body = fs.readFileSync(full, "utf8");
    assert.ok(body.trim().length > 500, `${rel} should have substantive content`);
    assert.equal(body.includes(":9527"), false, `${rel} must not contain legacy port 9527`);
    assert.equal(body.includes("EricChan-dev"), false, `${rel} must not contain legacy repo slug`);
  }

  const compareMatrix = fs.readFileSync(path.join(ROOT, "benchmarks/compare-matrix.md"), "utf8");
  for (const paradigm of [
    "AeroTest",
    "Traditional WebDriver Script Stack",
    "Declarative Local Flow CLI",
    "Pure-Vision VLM Runner",
    "Lightweight Protocol-Only MCP Bridge",
    "Image-Template & Game-RPC Tooling",
    "Multi-Service Self-Hosted Device Wall",
    "Public Cloud Device Farm SaaS",
  ]) {
    assert.ok(compareMatrix.includes(paradigm), `compare-matrix.md must cover ${paradigm}`);
  }
  for (const forbiddenCompetitor of [
    "Appium 2",
    "Maestro",
    "Midscene.js",
    "mobile-mcp",
    "Airtest",
    "Sonic Cloud",
    "OpenSTF",
    "BrowserStack",
    "Sauce Labs",
  ]) {
    assert.equal(
      compareMatrix.includes(forbiddenCompetitor),
      false,
      `compare-matrix.md must not name third-party competitor ${forbiddenCompetitor}`
    );
  }

  const vpConfig = fs.readFileSync(path.join(ROOT, "docs-site/.vitepress/config.mts"), "utf8");
  assert.ok(
    vpConfig.includes('link: "/guide/benchmarks"'),
    "docs-site/.vitepress/config.mts must register EN /guide/benchmarks"
  );
  assert.ok(
    vpConfig.includes('link: "/zh/guide/benchmarks"'),
    "docs-site/.vitepress/config.mts must register ZH /zh/guide/benchmarks"
  );

  const readmeEn = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const readmeZh = fs.readFileSync(path.join(ROOT, "README.zh-CN.md"), "utf8");
  assert.ok(readmeEn.includes("./benchmarks/"), "README.md must link ./benchmarks/");
  assert.ok(readmeEn.includes("/guide/benchmarks"), "README.md must link official benchmarks docs");
  assert.ok(readmeZh.includes("./benchmarks/"), "README.zh-CN.md must link ./benchmarks/");
  assert.ok(readmeZh.includes("/zh/guide/benchmarks"), "README.zh-CN.md must link official ZH benchmarks docs");
});
