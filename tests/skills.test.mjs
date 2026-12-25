import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_DIR = path.join(ROOT, "skills");

const SKILL_DIRS = fs
  .readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, d.name, "SKILL.md")))
  .map((d) => d.name)
  .sort();

function parseFrontmatter(md, fileLabel) {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, `${fileLabel}: missing YAML frontmatter`);
  return match[1];
}

test("All 12 official SKILL.md files have valid frontmatter, safe secret handling, and numeric defaults", () => {
  assert.equal(SKILL_DIRS.length, 12);

  for (const dir of SKILL_DIRS) {
    const filePath = path.join(SKILLS_DIR, dir, "SKILL.md");
    const content = fs.readFileSync(filePath, "utf8");
    const fm = parseFrontmatter(content, dir);

    // Required metadata in every skill frontmatter
    const nameMatch = fm.match(/^name:\s*["']?([^\s"']+)["']?\s*$/m);
    assert.ok(nameMatch, `${dir}: missing frontmatter name`);
    assert.equal(nameMatch[1], dir, `${dir}: frontmatter name must match folder name`);

    for (const key of ["description", "title", "category", "habitat", "executionMode", "version"]) {
      assert.match(fm, new RegExp(`^${key}:`, "m"), `${dir}: missing frontmatter field "${key}"`);
    }

    // No quoted numeric string defaults for type: number parameters
    const numberBlocks = fm.matchAll(/type:\s*number[\s\S]{0,160}?default:\s*([^\n]+)/g);
    for (const nb of numberBlocks) {
      const val = nb[1].trim();
      assert.equal(
        /^["']\d+(\.\d+)?["']$/.test(val),
        false,
        `${dir}: numeric parameter default must be unquoted number, found ${val}`
      );
    }

    // Secret parameter redaction check: any secret: true parameter must NEVER be interpolated in a step name:
    const secretParams = [];
    const paramBlocks = fm.split(/\r?\n(?=\s*-\s+name:)/);
    for (const block of paramBlocks) {
      const m = block.match(/^\s*-\s+name:\s*([a-zA-Z0-9_]+)/);
      if (m && /^\s+secret:\s*true\b/m.test(block)) {
        secretParams.push(m[1]);
      }
    }
    for (const secretName of secretParams) {
      const stepNameLeak = new RegExp(`^\\s*name:.*\\{\\{${secretName}\\}\\}`, "m");
      assert.equal(
        stepNameLeak.test(content),
        false,
        `${dir}: SECURITY LEAK — secret {{${secretName}}} interpolated in step name`
      );
    }

    // Deprecated/broken CLI flags & typos must not regress
    assert.equal(content.includes("--agent claude"), false, `${dir}: deprecated --agent claude flag`);
    assert.equal(content.includes("aerotest device list"), false, `${dir}: wrong CLI 'aerotest device list'`);
    assert.equal(content.includes("使用App时允许"), false, `${dir}: missing spaces in '使用 App 时允许'`);
  }
});

test("High-risk skills include explicit guardrails and mandatory teardown", () => {
  const login = fs.readFileSync(path.join(SKILLS_DIR, "universal-login-env-switch/SKILL.md"), "utf8");
  assert.match(login, /^guardrails:/m, "universal-login-env-switch must declare guardrails");
  assert.ok(login.includes("clearFirst: true"), "universal-login-env-switch must clear inputs before typing");

  const popup = fs.readFileSync(path.join(SKILLS_DIR, "first-screen-popup-cleaner/SKILL.md"), "utf8");
  assert.match(popup, /^guardrails:/m, "first-screen-popup-cleaner must declare guardrails");
  assert.ok(popup.includes("使用 App 时允许"), "first-screen-popup-cleaner should match exact iOS spacing");

  const weakNet = fs.readFileSync(path.join(SKILLS_DIR, "weak-net-502-fault-walkthrough/SKILL.md"), "utf8");
  assert.ok(weakNet.includes("control_network_capture"), "weak-net-502 must name control_network_capture");
  assert.ok(weakNet.includes("upsert_network_mock"), "weak-net-502 must name upsert_network_mock");
  assert.ok(weakNet.includes("emerging_2g"), "weak-net-502 must list emerging_2g preset");

  const iosSkill = fs.readFileSync(path.join(SKILLS_DIR, "ios-17-26-compat-checklist/SKILL.md"), "utf8");
  assert.ok(iosSkill.includes("HOME"), "ios-17-26-compat-checklist must specify HOME key");

  const master = fs.readFileSync(path.join(SKILLS_DIR, "aerotest-cli-mcp/SKILL.md"), "utf8");
  assert.ok(master.includes("--target claude-code"), "master skill must use --target claude-code");
  assert.ok(master.includes("aerotest devices"), "master skill must use aerotest devices");
  assert.ok(master.includes("emerging_2g"), "master skill must include emerging_2g");
});

test("patrol-templates/pre-release-multi-persona.yaml defines all 4 personas and aligned guardrails", () => {
  const yaml = fs.readFileSync(path.join(SKILLS_DIR, "patrol-templates/pre-release-multi-persona.yaml"), "utf8");
  for (const persona of ["dark_mode", "large_font", "multi_lang_i18n", "weak_net_jitter"]) {
    assert.match(yaml, new RegExp(`id:\\s*["']?${persona}["']?`), `Missing persona "${persona}"`);
  }
  assert.ok(yaml.includes("pauseOnHumanVerify"), "Patrol template must use aligned pauseOnHumanVerify key");
  assert.ok(yaml.includes("restoreEnvOnExit"), "Patrol template must use aligned restoreEnvOnExit key");
  assert.match(yaml, /locale:/, "multi_lang_i18n persona must define locale precondition");
});

test("100% MCP tool registry parity between skills/ and EN/ZH mcp-server.md (34 core + 3 Skill Bridge)", () => {
  const enMcp = fs.readFileSync(path.join(ROOT, "docs-site/guide/mcp-server.md"), "utf8");
  const zhMcp = fs.readFileSync(path.join(ROOT, "docs-site/zh/guide/mcp-server.md"), "utf8");
  const master = fs.readFileSync(path.join(SKILLS_DIR, "aerotest-cli-mcp/SKILL.md"), "utf8");

  const expectedTools = [
    // 12 core readonly
    "list_devices", "dump_ui_hierarchy", "capture_screenshot", "read_device_logs",
    "get_device_performance", "list_network_requests", "capture_bug_triage_pack",
    "list_webviews", "webview_get_dom", "webview_inspect_storage",
    "compare_visual_baseline", "list_scheduled_patrols",
    // 20 core standard additions
    "acquire_device_lease", "release_device_lease", "install_app", "launch_app",
    "tap", "swipe", "input_text", "press_key", "batch_actions", "push_file",
    "control_network_capture", "set_network_throttle", "upsert_network_mock",
    "webview_click", "webview_fill", "webview_navigate", "webview_eval",
    "trigger_scheduled_patrol", "request_human_takeover", "export_session_to_testcase",
    // 2 core full additions
    "run_device_shell", "webview_cdp_command",
    // 3 Dual-Habitat Skill Bridge tools
    "list_skills", "get_skill", "run_skill",
  ];
  assert.equal(expectedTools.length, 37);

  for (const tool of expectedTools) {
    assert.ok(enMcp.includes(`\`${tool}\``), `docs-site/guide/mcp-server.md missing tool: ${tool}`);
    assert.ok(zhMcp.includes(`\`${tool}\``), `docs-site/zh/guide/mcp-server.md missing tool: ${tool}`);
    assert.ok(master.includes(`\`${tool}\``), `skills/aerotest-cli-mcp/SKILL.md missing tool: ${tool}`);
  }
});
