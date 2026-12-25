import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { validateQuirkPack } from "./helpers/quirks-validator.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUGINS_DIR = path.join(ROOT, "plugins");

const ALLOWED_PERMISSIONS = new Set([
  "device:read",
  "ui-tree:read",
  "screenshot:read",
  "network:read",
  "device:act",
  "storage:plugin",
  "clipboard:write",
]);

const PLUGIN_DIRS = fs
  .readdirSync(PLUGINS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

function extractScripts(html) {
  const scripts = [];
  const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    scripts.push(m[1]);
  }
  return scripts;
}

function runPluginInSandbox(code, exposeExpr, initialValues = {}) {
  const noopEl = (id = "") => ({
    id,
    value: initialValues[id] ?? "",
    checked: false,
    textContent: "",
    innerHTML: "",
    className: "",
    disabled: false,
    title: "",
    dataset: {},
    style: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {},
    appendChild() {},
    removeChild() {},
    setAttribute() {},
    removeAttribute() {},
    focus() {},
    select() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  });
  const elements = new Map();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    RegExp,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Set,
    Map,
    Promise,
    Error,
    URL,
    URLSearchParams,
    setTimeout: () => 1,
    clearTimeout: () => {},
    crypto: globalThis.crypto,
    navigator: {},
    localStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
    },
    document: {
      documentElement: { setAttribute() {}, getAttribute: () => "light" },
      body: noopEl("body"),
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, noopEl(id));
        return elements.get(id);
      },
      createElement: () => noopEl(),
      createTextNode: (text) => ({ nodeValue: String(text ?? "") }),
      querySelector: () => null,
      querySelectorAll: () => [],
      execCommand: () => false,
    },
    window: {
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({ matches: false }),
    },
  };
  sandbox.window.parent = sandbox.window;
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = sandbox.localStorage;

  // Inject exports right before the closing `})();` of the plugin IIFE
  const lastIifeClose = code.lastIndexOf("})();");
  assert.ok(lastIifeClose !== -1, "Expected IIFE wrapper closing `})();`");
  const instrumented =
    code.slice(0, lastIifeClose) +
    `\n;globalThis.__exposed__ = (${exposeExpr});\n` +
    code.slice(lastIifeClose);

  vm.createContext(sandbox);
  vm.runInContext(instrumented, sandbox);
  return sandbox.__exposed__;
}

test("All 10 official plugins pass manifest, JS syntax, offline, security & WCAG checks", () => {
  assert.equal(PLUGIN_DIRS.length, 10);

  for (const dir of PLUGIN_DIRS) {
    const manifestPath = path.join(PLUGINS_DIR, dir, "plugin.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

    assert.equal(manifest.id, dir, `${dir}: manifest.id must match folder name`);
    assert.match(manifest.version, /^\d+\.\d+\.\d+/);
    assert.equal(manifest.kind, "ui-panel");
    assert.ok(manifest.ui?.title && manifest.ui.title.length <= 14, `${dir}: ui.title too long`);
    assert.ok(Array.isArray(manifest.permissions) && manifest.permissions.length >= 1);
    for (const perm of manifest.permissions) {
      assert.ok(ALLOWED_PERMISSIONS.has(perm), `${dir}: unknown permission ${perm}`);
    }

    const entryPath = path.join(PLUGINS_DIR, dir, manifest.ui.entry);
    assert.ok(fs.existsSync(entryPath), `${dir}: entry file missing`);
    const html = fs.readFileSync(entryPath, "utf8");

    // 100% offline zero-CDN check
    assert.equal(
      /<(?:script|link)\b[^>]+(?:src|href)\s*=\s*["']https?:\/\//i.test(html),
      false,
      `${dir}: must not load external CDN scripts or stylesheets`
    );

    const scripts = extractScripts(html);
    assert.ok(scripts.length >= 1, `${dir}: expected inline <script>`);
    for (const code of scripts) {
      assert.doesNotThrow(() => new vm.Script(code), `${dir}: inline JS syntax error`);
    }
    const allJs = scripts.join("\n");

    // Protocol & security checks
    assert.ok(allJs.includes("aerotest-plugin-v1"), `${dir}: missing protocol channel`);
    assert.ok(allJs.includes("aerotest:plugin:ready"), `${dir}: missing ready handshake`);
    assert.ok(
      allJs.includes("event.source !== window.parent") || allJs.includes("e.source !== window.parent"),
      `${dir}: missing event.source === window.parent validation`
    );
    assert.ok(allJs.includes("10000"), `${dir}: expected unified 10000ms RPC timeout`);

    // XSS regression checks
    assert.equal(
      /innerHTML\s*=\s*[\s\S]{0,200}route\.status/.test(allJs),
      false,
      `${dir}: unsafe route.status interpolation into innerHTML`
    );
    assert.equal(
      /innerHTML\s*=\s*[\s\S]{0,200}\bb\.[xy]\b/.test(allJs),
      false,
      `${dir}: unsafe node.bounds interpolation into innerHTML`
    );

    // WCAG 2.1 AA contrast & keyboard focus checks
    assert.ok(html.includes("#B45309"), `${dir}: missing WCAG AA --status-warn (#B45309)`);
    assert.ok(html.includes("#15803D"), `${dir}: missing WCAG AA --status-ok (#15803D)`);
    assert.ok(html.includes("#52525B"), `${dir}: missing WCAG AA --text-muted (#52525B)`);
    assert.ok(html.includes(":focus-visible"), `${dir}: missing :focus-visible styling`);
    assert.equal(/outline\s*:\s*none\b/.test(html), false, `${dir}: contains bare outline: none`);
    assert.match(
      html,
      /button\.primary:hover:not\(:disabled\)\s*\{[^}]*color:\s*var\(--action-ink-text\)/,
      `${dir}: button.primary:hover must preserve var(--action-ink-text) contrast`
    );
    assert.match(
      html,
      /\n\s*button\s*\{[^}]*white-space:\s*nowrap/,
      `${dir}: button must set white-space: nowrap to prevent narrow-pane wrapping`
    );
  }
});

test("device-quirk-collector buildQuirkRule() generates valid device-quirks/schema.json output", () => {
  const html = fs.readFileSync(path.join(PLUGINS_DIR, "device-quirk-collector/index.html"), "utf8");
  const code = extractScripts(html).join("\n");
  const { buildQuirkRule } = runPluginInSandbox(code, "{ buildQuirkRule }", {
    categorySelect: "install_confirm",
  });

  const rule = buildQuirkRule();
  validateQuirkPack(rule, "device-quirk-collector output");
});

test("deeplink-scheme-runner & api-error-radar shell quoting blocks command injection", () => {
  // 1. deeplink-scheme-runner buildCliCommand
  const dlHtml = fs.readFileSync(path.join(PLUGINS_DIR, "deeplink-scheme-runner/index.html"), "utf8");
  const dlCode = extractScripts(dlHtml).join("\n");
  const { buildCliCommand, validateRouteUri } = runPluginInSandbox(
    dlCode,
    "{ buildCliCommand, validateRouteUri }"
  );

  // Rejects newlines/control chars & missing scheme
  assert.equal(validateRouteUri("shopapp://ok\nid").ok, false);
  assert.equal(validateRouteUri("not-a-uri").ok, false);

  // Demo URI containing '&' must stay intact through outer sh -c AND inner sh -c!
  const demoUri = "shopapp://item/detail?sku=202601&from=push";
  const adbCmd = buildCliCommand(demoUri);
  assert.ok(adbCmd.startsWith("adb shell "));
  const innerShellArg = execFileSync("/bin/sh", ["-c", `printf '%s' ${adbCmd.slice("adb shell ".length)}`], {
    encoding: "utf8",
  });
  const parsedUri = execFileSync(
    "/bin/sh",
    ["-c", `am() { while [ "$#" -gt 0 ]; do if [ "$1" = "-d" ]; then printf '%s' "$2"; return; fi; shift; done; }; ${innerShellArg}`],
    { encoding: "utf8" }
  );
  assert.equal(parsedUri, demoUri);

  // Malicious payload with ; $(...) `...` must be treated as literal URI text, never executed
  const evilUri = "shopapp://x?a=1';echo PWNED;$(id)`uname`&b=2";
  const evilCmd = buildCliCommand(evilUri);
  const evilInner = execFileSync("/bin/sh", ["-c", `printf '%s' ${evilCmd.slice("adb shell ".length)}`], {
    encoding: "utf8",
  });
  const evilParsed = execFileSync(
    "/bin/sh",
    ["-c", `am() { while [ "$#" -gt 0 ]; do if [ "$1" = "-d" ]; then printf '%s' "$2"; return; fi; shift; done; }; ${evilInner}`],
    { encoding: "utf8" }
  );
  assert.equal(evilParsed, evilUri);
  assert.equal(evilParsed.includes("uid="), false);

  // 2. api-error-radar buildCurlCommand
  const apiHtml = fs.readFileSync(path.join(PLUGINS_DIR, "api-error-radar/index.html"), "utf8");
  const apiCode = extractScripts(apiHtml).join("\n");
  const { buildCurlCommand } = runPluginInSandbox(apiCode, "{ buildCurlCommand }");

  const safeCurl = buildCurlCommand({
    method: "POST; rm -rf /",
    url: "https://api.example.com/v1/pay?a=1\n$(whoami)",
  });
  assert.ok(safeCurl.startsWith("curl -g -i -X GET "), `Injected method not sanitized: ${safeCurl}`);
  assert.equal(safeCurl.includes("\n"), false);
  assert.equal(safeCurl.includes("rm -rf"), false);
});
