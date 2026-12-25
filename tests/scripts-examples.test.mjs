import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_PKG = JSON.parse(fs.readFileSync(path.join(ROOT, "docs-site/package.json"), "utf8"));

test("scripts/install.sh passes sh/bash syntax, uses pure LF, enforces TLS 1.2+ and version parity", () => {
  const scriptPath = path.join(ROOT, "scripts/install.sh");
  const raw = fs.readFileSync(scriptPath, "utf8");

  assert.equal(raw.includes("\r\n"), false, "install.sh must use LF line endings only");
  execFileSync("sh", ["-n", scriptPath]);
  execFileSync("bash", ["-n", scriptPath]);

  assert.ok(raw.includes("--proto '=https' --tlsv1.2"), "install.sh must enforce HTTPS TLS 1.2+");
  assert.ok(raw.includes(`FALLBACK_VERSION="${DOCS_PKG.version}"`), "install.sh FALLBACK_VERSION must match docs-site/package.json");
  assert.equal(raw.includes("checksums.txt"), false, "install.sh must refer to SHA256SUMS.txt, not checksums.txt");
  assert.ok(raw.includes("sysctl.proc_translated"), "install.sh should detect Apple Silicon under Rosetta 2");
  assert.ok(raw.includes("grep -Fq --"), "install.sh must pass -- to grep for safe INSTALL_DIR paths");
});

test("scripts/install.ps1 preserves TLS 1.3, supports nested zip extraction and unified binary upgrades", () => {
  const psPath = path.join(ROOT, "scripts/install.ps1");
  const raw = fs.readFileSync(psPath, "utf8");

  assert.ok(
    raw.includes("-bor [Net.SecurityProtocolType]::Tls12"),
    "install.ps1 must OR-in Tls12 instead of overwriting TLS 1.3"
  );
  assert.ok(
    raw.includes(`$FallbackVersion = "${DOCS_PKG.version}"`),
    "install.ps1 FallbackVersion must match docs-site/package.json"
  );
  assert.ok(
    raw.includes("-Recurse") && raw.includes("-Depth 3"),
    "install.ps1 must search nested zip directories up to depth 3"
  );
  assert.ok(
    raw.includes("$InstalledUnified"),
    "install.ps1 must track $InstalledUnified so aerotest.exe upgrades properly"
  );
});

test("examples/iframe-dual-mode-embed.html parses cleanly and enforces URL/token security", () => {
  const html = fs.readFileSync(path.join(ROOT, "examples/iframe-dual-mode-embed.html"), "utf8");
  const scriptMatch = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(scriptMatch, "Expected inline <script> in iframe-dual-mode-embed.html");
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]));

  assert.match(html, /id="tokenInput"[^>]*type="password"/, "tokenInput must be type=password");
  assert.ok(html.includes('autocomplete="off"'), "tokenInput should disable autocomplete");
  assert.ok(html.includes('referrerpolicy="no-referrer"'), "iframe must set referrerpolicy=no-referrer");
  assert.ok(html.includes("embedToken=***"), "URL preview must mask embedToken");
  assert.ok(html.includes("hideBranding"), "embed demo should support hideBranding option");
  assert.ok(html.includes("http:") && html.includes("https:"), "hostInput must validate http:/https: protocol");
  assert.ok(html.includes("prefers-color-scheme: dark"), "embed demo should support dark theme");
});

test("examples/github-actions-ci.yml enforces security permissions, concurrency, and failure-safe report upload", () => {
  const ci = fs.readFileSync(path.join(ROOT, "examples/github-actions-ci.yml"), "utf8");

  assert.match(ci, /^permissions:\s*\n\s+contents:\s*read/m, "CI example must declare minimal permissions");
  assert.match(ci, /^concurrency:/m, "CI example must declare concurrency to avoid USB contention");
  assert.ok(ci.includes(`v${DOCS_PKG.version}`), "CI example should pin current release version");
  assert.ok(ci.includes("EXIT_CODE="), "CI example must capture exit code before report upload under set -e");
  assert.ok(ci.includes("if: always()"), "CI artifact upload must run with if: always()");
  assert.ok(ci.includes("aerotest devices"), "CI example must use aerotest devices");
  assert.equal(ci.includes("aerotest device list"), false, "CI example must not use deprecated aerotest device list");
});

test("examples/checkout-smoke-case.yaml uses deterministic cart reset and value-level price assertion", () => {
  const yaml = fs.readFileSync(path.join(ROOT, "examples/checkout-smoke-case.yaml"), "utf8");

  assert.match(yaml, /clearAppDataBeforeRun:\s*true/, "checkout-smoke-case should reset app data for deterministic cart");
  assert.match(yaml, /expectedTextPattern:/, "checkout-smoke-case should assert currency/price text pattern, not visibility alone");
  assert.ok(yaml.includes("step_05b_assert_cart_badge"), "checkout-smoke-case should verify cart badge after add_to_cart");
});
