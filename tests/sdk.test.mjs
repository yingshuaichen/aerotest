import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import vm from "node:vm";

import {
  AEROTEST_PLUGIN_CHANNEL,
  createAeroTestPluginClient,
} from "../sdk/plugin-client.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function createMockWindow() {
  const listeners = new Map();
  const posted = [];
  const parent = {
    postMessage(msg, targetOrigin) {
      posted.push({ msg, targetOrigin });
    },
  };
  const win = {
    parent,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchMessage(data, { source = parent, origin = "http://127.0.0.1:8080" } = {}) {
      for (const fn of Array.from(listeners.get("message") ?? [])) {
        fn({ data, source, origin });
      }
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  return { win, parent, posted };
}

test("SDK ready() handshake locks hostOrigin and rejects spoofed sources", async () => {
  const { win, parent, posted } = createMockWindow();
  const client = createAeroTestPluginClient("demo.plugin", { windowRef: win });

  // Spoofed message from a foreign window must be ignored
  const readyPromise = client.ready();
  assert.equal(posted.length, 1);
  assert.equal(posted[0].msg.type, "aerotest:plugin:ready");
  assert.equal(posted[0].msg.channel, AEROTEST_PLUGIN_CHANNEL);
  assert.equal(posted[0].targetOrigin, "*");

  const evilSource = { postMessage() {} };
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:init",
      payload: {
        sdkVersion: "1.0",
        pluginId: "demo.plugin",
        theme: "dark",
        locale: "en-US",
        fontScale: 1.12,
        grantedPermissions: ["ui-tree:read"],
        activeDevice: null,
      },
    },
    { source: evilSource, origin: "https://evil.example" }
  );

  // Legitimate init from parent locks origin
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:init",
      payload: {
        sdkVersion: "1.0",
        pluginId: "demo.plugin",
        theme: "light",
        locale: "zh-CN",
        fontScale: 1,
        grantedPermissions: ["ui-tree:read", "screenshot:read", "network:read"],
        activeDevice: {
          serial: "emulator-5554",
          name: "Pixel 9 Pro",
          platform: "android",
          online: true,
        },
      },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );

  const init = await readyPromise;
  assert.equal(init.theme, "light");
  assert.equal(init.locale, "zh-CN");
  assert.equal(init.activeDevice?.serial, "emulator-5554");

  // Subsequent outbound calls must target the locked host origin, not "*"
  client.highlightBounds({ x: 10, y: 20, width: 100, height: 40 }, "Pay");
  assert.equal(posted.at(-1).targetOrigin, "http://127.0.0.1:8080");

  // Messages from a different origin after lock must be dropped
  let themeCount = 0;
  client.onThemeChanged(() => {
    themeCount += 1;
  });
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:theme-changed",
      payload: { theme: "dark" },
    },
    { source: parent, origin: "https://attacker.example" }
  );
  assert.equal(themeCount, 0);

  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:theme-changed",
      payload: { theme: "dark" },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );
  assert.equal(themeCount, 1);

  client.dispose();
  assert.equal(win.listenerCount("message"), 0);
});

test("SDK explicit targetOrigin rejects mismatched origins including opaque null", async () => {
  const { win, parent } = createMockWindow();
  const client = createAeroTestPluginClient("strict.plugin", {
    windowRef: win,
    targetOrigin: "https://studio.internal.example",
    readyTimeoutMs: 40,
  });

  const p = client.ready();
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:init",
      payload: {
        sdkVersion: "1.0",
        pluginId: "strict.plugin",
        theme: "dark",
        grantedPermissions: [],
        activeDevice: null,
      },
    },
    { source: parent, origin: "null" }
  );

  await assert.rejects(p, /timed out/i);
  client.dispose();
});

test("SDK RPC correlation, random requestId, new helpers, error propagation & listener isolation", async () => {
  const { win, parent, posted } = createMockWindow();
  const client = createAeroTestPluginClient("rpc.plugin", {
    windowRef: win,
    rpcTimeoutMs: 200,
  });

  const initP = client.ready();
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:init",
      payload: {
        sdkVersion: "1.0",
        pluginId: "rpc.plugin",
        theme: "light",
        grantedPermissions: ["screenshot:read", "network:read"],
        activeDevice: null,
      },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );
  await initP;

  // Test captureScreenshot() & random requestId format
  const shotP = client.captureScreenshot("SER-1");
  const req1 = posted.at(-1).msg;
  assert.equal(req1.method, "screenshot.capture");
  assert.match(req1.requestId, /^rpc\.plugin:[a-z0-9-]{8,}:1$/i);
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:rpc-response",
      requestId: req1.requestId,
      ok: true,
      result: { base64Png: "iVBORw0KGgo=", width: 1080, height: 2400 },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );
  const shot = await shotP;
  assert.equal(shot.width, 1080);

  // Test listRecentNetwork() & error propagation
  const netP = client.listRecentNetwork({ statusFilter: "error", limit: 20 });
  const req2 = posted.at(-1).msg;
  assert.equal(req2.method, "network.listRecent");
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:rpc-response",
      requestId: req2.requestId,
      ok: false,
      error: { code: "PERMISSION_DENIED", message: "missing network:read" },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );
  await assert.rejects(netP, /\[PERMISSION_DENIED\] missing network:read/);

  // Test listener isolation + onLocaleChanged
  let secondCalled = false;
  client.onLocaleChanged(() => {
    throw new Error("boom");
  });
  client.onLocaleChanged((payload) => {
    secondCalled = payload.locale === "en-US" && payload.fontScale === 1.12;
  });
  win.dispatchMessage(
    {
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:locale-changed",
      payload: { locale: "en-US", fontScale: 1.12 },
    },
    { source: parent, origin: "http://127.0.0.1:8080" }
  );
  assert.equal(secondCalled, true);

  client.dispose();
});

test("SDK dispose() rejects pending ready() and pending RPCs cleanly", async () => {
  const { win } = createMockWindow();
  const client = createAeroTestPluginClient("dispose.plugin", { windowRef: win });
  const readyP = client.ready();
  const rpcP = client.captureUITree();

  client.dispose();

  await assert.rejects(readyP, /disposed/i);
  await assert.rejects(rpcP, /disposed/i);
  await assert.rejects(() => client.ready(), /disposed/i);
});

test("SDK docs quickstart snippets (EN & ZH) match real SDK API and strip cleanly", () => {
  const docPaths = [
    path.join(ROOT, "docs-site/guide/plugins-and-harness.md"),
    path.join(ROOT, "docs-site/zh/guide/plugins-and-harness.md"),
  ];
  for (const docPath of docPaths) {
    const content = fs.readFileSync(docPath, "utf8");
    const tsMatch = content.match(/```ts\n([\s\S]*?)```/);
    assert.ok(tsMatch, `Expected a ts code block in ${docPath}`);
    const snippet = tsMatch[1];

    // Guard against the 6 historical broken API names
    for (const forbidden of [
      "init.device",
      "onDeviceChange(",
      "onNodeSelect(",
      "node.handle",
      "getUISnapshot(",
      "snapshot.nodes",
    ]) {
      assert.equal(
        snippet.includes(forbidden),
        false,
        `${docPath} still contains broken SDK reference: ${forbidden}`
      );
    }

    // Must use real API names
    for (const required of [
      "init.activeDevice",
      "onDeviceChanged(",
      "onNodeSelected(",
      "node.refId",
      "captureUITree(",
      "snapshot.root",
    ]) {
      assert.ok(
        snippet.includes(required),
        `${docPath} missing real SDK reference: ${required}`
      );
    }

    // Strip TS types and verify valid JS syntax (wrap top-level await in async function for vm.Script)
    const stripped = stripTypeScriptTypes(snippet, { mode: "strip" });
    const checkable = `async function __docCheck__() {\n${stripped.replace(/^import\s+[\s\S]*?;\s*$/gm, "")}\n}`;
    assert.doesNotThrow(() => new vm.Script(checkable));
  }
});
