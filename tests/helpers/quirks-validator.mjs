import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const QUIRKS_DIR = path.join(ROOT, "device-quirks");
const SCHEMA = JSON.parse(fs.readFileSync(path.join(QUIRKS_DIR, "schema.json"), "utf8"));

const ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const SEMVER_RE = /^[0-9]+\.[0-9]+\.[0-9]+([-.][0-9A-Za-z.]+)?$/;
const PLATFORMS = new Set(["android", "ios", "harmonyos"]);
const ACTIONS = new Set(["tap_button", "dismiss", "warn_manual"]);
const CODECS = new Set(["h264", "h265", "mjpeg"]);

export function compilePattern(pattern, caseInsensitive = false) {
  let src = pattern;
  let flags = caseInsensitive ? "i" : "";
  if (src.startsWith("(?i:")) {
    flags = "i";
    src = src.slice(4, -1);
  } else if (src.startsWith("(?i)")) {
    flags = "i";
    src = src.slice(4);
  }
  return new RegExp(src, flags);
}

export function validateQuirkPack(pack, label) {
  const allowedTop = new Set(Object.keys(SCHEMA.properties));
  assert.equal(typeof pack, "object", `${label}: pack must be object`);
  assert.ok(pack && !Array.isArray(pack), `${label}: pack must be non-null object`);

  for (const key of Object.keys(pack)) {
    assert.ok(allowedTop.has(key), `${label}: unexpected top-level property "${key}"`);
  }
  for (const req of SCHEMA.required) {
    assert.ok(req in pack, `${label}: missing required top-level field "${req}"`);
  }

  assert.match(pack.id, ID_RE, `${label}: invalid id "${pack.id}"`);
  assert.ok(typeof pack.name === "string" && pack.name.length >= 1 && pack.name.length <= 160);
  assert.ok(PLATFORMS.has(pack.platform), `${label}: invalid platform "${pack.platform}"`);
  if ("version" in pack) {
    assert.match(pack.version, SEMVER_RE, `${label}: invalid semver "${pack.version}"`);
  }

  for (const arrField of ["brands", "models", "osVersionPrefix", "notes"]) {
    if (arrField in pack) {
      assert.ok(Array.isArray(pack[arrField]), `${label}: ${arrField} must be array`);
      for (const item of pack[arrField]) {
        assert.ok(typeof item === "string" && item.length >= 1, `${label}: invalid ${arrField} item`);
      }
    }
  }

  const allowedMatcher = new Set(Object.keys(SCHEMA.$defs.popupMatcher.properties));
  const checkMatchers = (matchers, ctx) => {
    if (!matchers) return;
    assert.ok(Array.isArray(matchers), `${ctx}: popupMatchers must be array`);
    for (const m of matchers) {
      for (const key of Object.keys(m)) {
        assert.ok(allowedMatcher.has(key), `${ctx}/${m.id}: unexpected property "${key}"`);
      }
      assert.match(m.id, ID_RE, `${ctx}: invalid matcher id "${m.id}"`);
      assert.ok(ACTIONS.has(m.action), `${ctx}/${m.id}: invalid action "${m.action}"`);
      if (m.action === "tap_button") {
        assert.ok(
          Array.isArray(m.buttonTexts) && m.buttonTexts.length >= 1,
          `${ctx}/${m.id}: tap_button requires non-empty buttonTexts`
        );
      }
      if (m.action === "warn_manual" && m.buttonTexts) {
        assert.equal(
          m.buttonTexts.length,
          0,
          `${ctx}/${m.id}: warn_manual should not populate actionable buttonTexts`
        );
      }
      if ("titlePattern" in m) {
        const re = compilePattern(m.titlePattern, Boolean(m.caseInsensitive));
        assert.equal(re.test(""), false, `${ctx}/${m.id}: titlePattern must not match empty string`);
      }
      if ("excludeTitlePattern" in m) {
        const re = compilePattern(m.excludeTitlePattern, Boolean(m.caseInsensitive));
        assert.equal(re.test(""), false, `${ctx}/${m.id}: excludeTitlePattern must not match empty string`);
      }
    }
  };

  const checkStream = (stream, ctx) => {
    if (!stream) return;
    const allowedStream = new Set(Object.keys(SCHEMA.$defs.recommendedStream.properties));
    for (const key of Object.keys(stream)) {
      assert.ok(allowedStream.has(key), `${ctx}: unexpected stream property "${key}"`);
    }
    if ("maxSize" in stream) assert.ok(Number.isInteger(stream.maxSize) && stream.maxSize >= 360 && stream.maxSize <= 4096);
    if ("maxFps" in stream) assert.ok(Number.isInteger(stream.maxFps) && stream.maxFps >= 5 && stream.maxFps <= 120);
    if ("bitRateKbps" in stream) assert.ok(Number.isInteger(stream.bitRateKbps) && stream.bitRateKbps >= 500 && stream.bitRateKbps <= 32000);
    if ("codec" in stream) assert.ok(CODECS.has(stream.codec));
  };

  checkMatchers(pack.popupMatchers, label);
  checkStream(pack.recommendedStream, label);

  if (pack.rules) {
    const allowedRule = new Set(Object.keys(SCHEMA.$defs.quirkRule.properties));
    for (const rule of pack.rules) {
      for (const key of Object.keys(rule)) {
        assert.ok(allowedRule.has(key), `${label}/rules/${rule.id}: unexpected property "${key}"`);
      }
      assert.match(rule.id, ID_RE);
      assert.ok(typeof rule.name === "string" && rule.name.length >= 1);
      checkMatchers(rule.popupMatchers, `${label}/rules/${rule.id}`);
      checkStream(rule.recommendedStream, `${label}/rules/${rule.id}`);
    }
  }
}
