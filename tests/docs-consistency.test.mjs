import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_DIR = path.join(ROOT, "docs-site");
const DOCS_PKG = JSON.parse(fs.readFileSync(path.join(DOCS_DIR, "package.json"), "utf8"));
const VERSION = DOCS_PKG.version;

function walkMarkdown(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".vitepress") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out.sort();
}

test("Single-source version consistency across docs config, READMEs, and installers", () => {
  const config = fs.readFileSync(path.join(DOCS_DIR, ".vitepress/config.mts"), "utf8");
  assert.ok(config.includes(`v${VERSION}`), `config.mts should reference v${VERSION}`);

  for (const name of ["README.md", "README.zh-CN.md"]) {
    const md = fs.readFileSync(path.join(ROOT, name), "utf8");
    assert.ok(md.includes(`v${VERSION}`), `${name} should reference v${VERSION}`);
  }
});

test("LICENSE matches v1.5.13 4-tier edition quotas, topology, and MIT ecosystem scope", () => {
  const lic = fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8");
  const normalized = lic.replace(/\s+/g, " ");
  for (const dir of ["`sdk/`", "`plugins/`", "`skills/`", "`device-quirks/`", "`drivers/`", "`hardware/`"]) {
    assert.ok(lic.includes(dir), `LICENSE must include ${dir} in MIT scope`);
  }
  assert.match(normalized, /up to 5 local USB devices/i, "LICENSE Personal cap must be 5 devices");
  assert.match(normalized, /Pro Tier/i, "LICENSE must document Pro Tier");
  assert.match(normalized, /up to 2 nodes \/ 15 concurrent online devices/i, "LICENSE Team tier must allow 2 nodes / 15 devices");
  assert.match(normalized, /Enterprise Tier/i, "LICENSE must document Enterprise Tier");
});

test("Zero stale port 9527 references across device-quirks and docs-site", () => {
  const files = [
    path.join(ROOT, "device-quirks/README.md"),
    ...walkMarkdown(DOCS_DIR),
  ];
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    assert.equal(
      content.includes(":9527"),
      false,
      `${path.relative(ROOT, file)} still references legacy port 9527 instead of 8080`
    );
  }
});

test("Disk inventory matches documented ecosystem counts (10 plugins, 12 skills, 8 quirk packs, 21 registry items)", () => {
  const plugins = fs
    .readdirSync(path.join(ROOT, "plugins"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, "plugins", d.name, "plugin.json")));
  const skills = fs
    .readdirSync(path.join(ROOT, "skills"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, "skills", d.name, "SKILL.md")));
  const quirks = fs
    .readdirSync(path.join(ROOT, "device-quirks"))
    .filter((f) => f.endsWith(".json") && f !== "schema.json" && f !== "index.json");
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry.json"), "utf8"));

  assert.equal(plugins.length, 10);
  assert.equal(skills.length, 12);
  assert.equal(quirks.length, 8);
  assert.equal(registry.plugins.length, 21);
});

test("1:1 EN/ZH documentation file parity in docs-site/guide and docs-site/reference", () => {
  for (const sub of ["guide", "reference"]) {
    const enFiles = fs.readdirSync(path.join(DOCS_DIR, sub)).filter((f) => f.endsWith(".md")).sort();
    const zhFiles = fs.readdirSync(path.join(DOCS_DIR, "zh", sub)).filter((f) => f.endsWith(".md")).sort();
    assert.deepEqual(enFiles, zhFiles, `EN/ZH file parity mismatch in docs-site/${sub}`);
  }
});

test("Critical internal anchors, local screenshot/media assets, and Lightbox CSS isolation", () => {
  // 1. Troubleshooting custom anchors exist and are referenced cleanly
  for (const prefix of ["guide", "zh/guide"]) {
    const androidDoc = fs.readFileSync(path.join(DOCS_DIR, prefix, "troubleshooting-android.md"), "utf8");
    const autoDoc = fs.readFileSync(path.join(DOCS_DIR, prefix, "troubleshooting-automation.md"), "utf8");
    assert.ok(androidDoc.includes("{#oem-rom-permissions}"), `${prefix}/troubleshooting-android.md missing {#oem-rom-permissions}`);
    assert.ok(androidDoc.includes("{#background-freezing}"), `${prefix}/troubleshooting-android.md missing {#background-freezing}`);
    assert.ok(autoDoc.includes("#oem-rom-permissions"), `${prefix}/troubleshooting-automation.md missing #oem-rom-permissions link`);
    assert.ok(autoDoc.includes("#background-freezing"), `${prefix}/troubleshooting-automation.md missing #background-freezing link`);
  }

  // 2. Lightbox CSS backdrop hardening
  const css = fs.readFileSync(path.join(DOCS_DIR, ".vitepress/theme/custom.css"), "utf8");
  assert.ok(css.includes("isolation: isolate"), "Lightbox CSS must enforce isolation: isolate");

  // 3. All screenshot/logo/QR paths referenced in READMEs & docs-site exist on disk
  for (const readme of ["README.md", "README.zh-CN.md"]) {
    const md = fs.readFileSync(path.join(ROOT, readme), "utf8");
    for (const m of md.matchAll(/(?:src=|\]\()(?:\.\/docs-site\/public\/|https:\/\/yingshuaichen\.github\.io\/aerotest\/)((?:screenshots|logo|feishu|wechat)[^)"'\s]+)/g)) {
      const target = path.join(DOCS_DIR, "public", m[1]);
      assert.ok(fs.existsSync(target), `${readme}: missing referenced asset docs-site/public/${m[1]}`);
    }
  }
  for (const mdPath of walkMarkdown(DOCS_DIR)) {
    const md = fs.readFileSync(mdPath, "utf8");
    for (const m of md.matchAll(/(?:src=|poster=|\]\()(\/(?:screenshots|logo|favicon|wechat)[^)"'\s]+)/g)) {
      const target = path.join(DOCS_DIR, "public", m[1].replace(/^\//, ""));
      assert.ok(fs.existsSync(target), `${path.relative(ROOT, mdPath)}: missing public asset ${m[1]}`);
    }
  }
});

test("Docker Quick Start, Diagnostics Lab Android 7+ caveat, Tri-Platform Matrix, and /wd/hub Matrix", () => {
  for (const prefix of ["guide", "zh/guide"]) {
    const gs = fs.readFileSync(path.join(DOCS_DIR, prefix, "getting-started.md"), "utf8");
    assert.ok(gs.includes("--privileged") && gs.includes("/dev/bus/usb"), `${prefix}/getting-started.md Docker snippet missing USB passthrough`);

    const diag = fs.readFileSync(path.join(DOCS_DIR, prefix, "diagnostics-lab.md"), "utf8");
    assert.ok(diag.includes("network_security_config.xml"), `${prefix}/diagnostics-lab.md missing Android 7+ network_security_config.xml caveat`);

    const devices = fs.readFileSync(path.join(DOCS_DIR, prefix, "devices.md"), "utf8");
    assert.ok(devices.includes("MJPEG") && devices.includes("30fps"), `${prefix}/devices.md missing honest iOS/HarmonyOS stream capability matrix`);

    const ent = fs.readFileSync(path.join(DOCS_DIR, prefix, "enterprise-ha.md"), "utf8");
    assert.ok(ent.includes("/wd/hub") && ent.includes("AERO1"), `${prefix}/enterprise-ha.md missing /wd/hub matrix and AERO1 lifecycle guide`);
  }
});

test("Repo governance, canonical owner slug, and SDK design system files are present and clean", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "SECURITY.md")), "SECURITY.md must exist");
  assert.ok(fs.existsSync(path.join(ROOT, "CONTRIBUTING.md")), "CONTRIBUTING.md must exist");

  const tsconfig = JSON.parse(fs.readFileSync(path.join(ROOT, "sdk/tsconfig.json"), "utf8"));
  assert.equal(tsconfig.compilerOptions?.strict, true);

  const baseCss = fs.readFileSync(path.join(ROOT, "sdk/plugin-base.css"), "utf8");
  assert.ok(baseCss.includes("#B45309") && baseCss.includes("#15803D") && baseCss.includes("#52525B"));
  assert.ok(baseCss.includes(":focus-visible"));
  assert.equal(/outline\s*:\s*none\b/.test(baseCss), false);

  const checkedFiles = [
    path.join(ROOT, "README.md"),
    path.join(ROOT, "README.zh-CN.md"),
    path.join(ROOT, "SECURITY.md"),
    path.join(ROOT, "CONTRIBUTING.md"),
    path.join(ROOT, "scripts/install.sh"),
    path.join(ROOT, "scripts/install.ps1"),
    path.join(ROOT, "device-quirks/schema.json"),
    path.join(ROOT, "examples/github-actions-ci.yml"),
    path.join(DOCS_DIR, ".vitepress/config.mts"),
    ...walkMarkdown(DOCS_DIR),
  ];
  for (const file of checkedFiles) {
    const content = fs.readFileSync(file, "utf8");
    assert.equal(
      content.includes("EricChan-dev"),
      false,
      `${path.relative(ROOT, file)} contains legacy EricChan-dev repo slug instead of yingshuaichen`
    );
  }
});
