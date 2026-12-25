# Contributing to AeroTest Open Ecosystem (开源生态贡献指南)

Thank you for contributing to the **AeroTest Open Ecosystem** (`yingshuaichen/aerotest`)! This public repository hosts the MIT-licensed extensions around AeroTest:

- [`plugins/`](./plugins/) — 3rd-pane sandboxed UI plugins (`index.html` + `plugin.json`)
- [`skills/`](./skills/) — Dual-Habitat `SKILL.md` workflows & declarative patrol templates
- [`device-quirks/`](./device-quirks/) — Declarative OEM/ROM popup & stream compatibility rule packs
- [`sdk/`](./sdk/) — Zero-dependency TypeScript Plugin SDK (`plugin-runtime.d.ts`, `plugin-client.ts`, `tsconfig.json`, `plugin-base.css`)
- [`examples/`](./examples/) — GitHub Actions CI templates, dual-mode iframe embed demo, and YAML cases
- [`docs-site/`](./docs-site/) — Bilingual (EN / 简体中文) VitePress documentation portal

> **Security issues / 安全漏洞报告**: Please do **not** open public PRs or Issues for unpatched security vulnerabilities. Follow the private disclosure process in [`SECURITY.md`](./SECURITY.md).

---

## Local Validation & Test Suite (本地校验与测试)

### Prerequisites (环境要求)

- **Node.js `>= 22.12.0`** (uses built-in `node --test` and native TypeScript type-stripping — **zero external npm dependencies** required for the root test suite).
- **pnpm** (only needed if editing or building [`docs-site/`](./docs-site/)).

### Run All 6 Automated Test Suites (运行全部 6 套自动化测试)

Before opening a Pull Request, run the full ecosystem test suite from the repository root:

```bash
npm test
```

Targeted suite commands:

| Command | Test File | What It Verifies |
| :--- | :--- | :--- |
| `npm run test:sdk` | `tests/sdk.test.mjs` | `sdk/plugin-client.ts` origin lock, `event.source` check, RPC correlation/timeouts, listener isolation, docs snippet parity |
| `npm run test:quirks` | `tests/device-quirks.test.mjs` | `device-quirks/schema.json` strict conformance, `index.json` sync, Adversarial Safety Corpus (zero payment/OAuth/uninstall false positives), Regression Recall Corpus |
| `npm run test:plugins` | `tests/plugins.test.mjs` | Manifest validation, JS syntax, zero-CDN offline check, `event.source === window.parent`, XSS & live `/bin/sh` double-layer quoting tests, WCAG 2.1 AA tokens & `:focus-visible` |
| `npm run test:skills` | `tests/skills.test.mjs` | `SKILL.md` frontmatter schema, numeric defaults, `secret: true` non-leakage in step names, guardrails/teardown, verified CLI/MCP names |
| `npm run test:scripts` | `tests/scripts-examples.test.mjs` | `install.sh` / `install.ps1` syntax, LF endings, TLS 1.2+, CI permissions/concurrency, iframe embed token hygiene |
| `npm run test:docs` | `tests/docs-consistency.test.mjs` | Version single-source consistency, zero stale `:9527` references, disk inventory counts, 1:1 EN/ZH docs parity, local asset checks |

### Build the Documentation Site (构建文档站)

If you touch `docs-site/` (or any documented inventory/anchors), verify the full VitePress production build:

```bash
pnpm --dir docs-site install --frozen-lockfile && pnpm --dir docs-site build
```

### Type-Check the TypeScript SDK (可选：SDK 严格类型检查)

If you modify `sdk/plugin-runtime.d.ts` or `sdk/plugin-client.ts`, verify against [`sdk/tsconfig.json`](./sdk/tsconfig.json):

```bash
npx -p typescript tsc -p sdk/tsconfig.json
```

---

## PR Checklists by Ecosystem Pillar (分类 PR 自检清单)

### 1. New or Updated UI Plugin (`plugins/` · 第三方沙箱 UI 插件)

See [`plugins/README.md`](./plugins/README.md) for directory layout and local hot-reload instructions (`~/.aerotest/plugins/`).

- [ ] **Manifest (`plugin.json`)**:
  - `id` matches the directory name (`plugins/<plugin-id>/`).
  - `kind` is `"ui-panel"`, `version` is valid semver, and `ui.title` is concise (`<= 14` chars, no decorative emojis).
  - `permissions` follows least privilege using only documented host capabilities (`device:read`, `ui-tree:read`, `screenshot:read`, `device:act`, `network:read`, `clipboard:write`, `storage:plugin`).
- [ ] **Visual System & WCAG 2.1 AA Accessibility (`sdk/plugin-base.css`)**:
  - Base styling on [`sdk/plugin-base.css`](./sdk/plugin-base.css) with both **Paper Light** (`:root`) and **Matte Dark** (`[data-theme="dark"]` / `html.dark`) themes synced via `aerotest:plugin:theme-changed`.
  - Preserve verified WCAG 2.1 AA light-mode contrast tokens (`--status-warn: #B45309`, `--status-ok: #15803D`, `--text-muted: #52525B`).
  - Include visible `:focus-visible` outlines (`2px solid var(--brand-primary); outline-offset: 1px;`); never use bare `outline: none`.
  - Verify layout cleanly fits narrow 3rd-pane widths (`300px–420px`) with zero horizontal overflow and crisp monochrome inline SVGs (no decorative emojis).
- [ ] **Offline & Sandbox Security**:
  - **Zero CDN**: No external `<script src="https://...">` or `<link href="https://...">` links.
  - **Protocol & Origin Lock**: Use [`sdk/plugin-client.ts`](./sdk/plugin-client.ts) or enforce `aerotest-plugin-v1`, `aerotest:plugin:ready`, `event.source === window.parent`, `lockedOrigin` pinning, and a bounded RPC timeout (`10000`ms in inline plugins).
  - **No DOM XSS**: Never interpolate untrusted device/UI-tree/network/storage values into `innerHTML`; build DOM nodes with `document.createElement` + `textContent`.
  - **Safe CLI Command Copying**: Validate inputs (reject newlines/control chars) and use POSIX single-quoting (double-layer quoting for `adb shell`).
- [ ] **Verification & Inventory**:
  - Tested locally in AeroTest Studio via **Extensions (`Cmd+6`) -> Reload Local Plugins** in both Light and Dark themes.
  - Passes `npm run test:plugins` and `npm test` (update inventory tables & counts if introducing a new official plugin).

---

### 2. New or Updated Device Quirk Pack (`device-quirks/` · 机型与 ROM 兼容规则包)

See [`device-quirks/README.md`](./device-quirks/README.md) for hot-reload endpoints and field details.

- [ ] **Strict Schema & Index Sync**:
  - Strictly conforms to [`device-quirks/schema.json`](./device-quirks/schema.json) (JSON Schema Draft 2020-12, `additionalProperties: false`).
  - Filename matches `<pack.id>.json`, `version` is bumped with valid semver, and [`device-quirks/index.json`](./device-quirks/index.json) matches `id`, `name`, `file`, `platform`, `version`, and `brands`.
  - `tap_button` matchers declare non-empty `buttonTexts`; `warn_manual` matchers leave `buttonTexts` omitted/empty.
- [ ] **Mandatory Safety Guards (Zero Dangerous False Positives)**:
  - Scope every auto-tap (`tap_button`) matcher with explicit OS/OEM `packageNames` (e.g., `com.miui.securitycenter`, `com.google.android.permissioncontroller`, `com.apple.springboard`) so in-app dialogs cannot match.
  - Add `excludeTitlePattern` to block financial/payment, fund transfer, purchase, OAuth/app-switch, and uninstall confirmation dialogs.
  - Order narrower/safer matchers (e.g., denying iOS ATT tracking) *before* broader generic permission matchers.
- [ ] **Go RE2 + JavaScript `RegExp` Compatibility**:
  - Patterns run in both Go's RE2 engine (server) and JS `RegExp` (validator/tests): **do NOT use** lookaheads (`(?=...)`), lookbehinds (`(?<=...)`), or backreferences (`\1`).
  - Use `caseInsensitive: true` rather than engine-specific inline flags when possible, and ensure neither `titlePattern` nor `excludeTitlePattern` matches the empty string `""`.
- [ ] **Real-Device Evidence & Testing**:
  - Hot-reloaded locally via `~/.aerotest/quirks/` + `POST /api/v1/quirks/reload` and tested with `GET /api/v1/quirks/match`.
  - PR description notes tested device model, OS/ROM version, and popup trigger scenario.
  - Passes `npm run test:quirks` (including the Adversarial Safety Corpus and Regression Recall Corpus; add a regression case for new OEM dialogs when appropriate).

---

### 3. New or Updated Dual-Habitat `SKILL.md` (`skills/` · 双栖技能工作流)

See [`skills/README.md`](./skills/README.md) for Dual-Habitat installation and Studio import/fork commands.

- [ ] **Frontmatter Schema**:
  - Located at `skills/<slug>/SKILL.md` with valid YAML frontmatter where `name` matches `<slug>`.
  - Declares all required keys: `name`, `description`, `title`, `category`, `habitat`, `executionMode`, `version`.
  - Parameters with `type: number` use **unquoted** numeric defaults (e.g., `default: 3`, not `default: "3"`).
- [ ] **Secret Redaction**:
  - Sensitive inputs (passwords, tokens, PINs, OTPs) declare `secret: true`.
  - **NEVER** interpolate any `secret: true` parameter (`{{password}}`, etc.) inside a step `name:` field.
- [ ] **Explicit Guardrails & Teardown**:
  - High-risk workflows (login, payments, popups, fault injection, multi-persona patrols) include explicit `guardrails` (`pauseOnHumanVerify` for OTP/CAPTCHA/payments, `clearFirst: true` before text entry).
  - Workflows that change device state (dark mode, font scale, locale, weak-network presets, API mocks) specify mandatory teardown / `restoreEnvOnExit`.
- [ ] **Verified MCP Tool & CLI Names**:
  - Use verified current CLI/MCP names and presets (`aerotest devices`, `--target claude-code`, `control_network_capture`, `upsert_network_mock`, `emerging_2g`, exact iOS spacing such as `使用 App 时允许`).
  - Avoid deprecated/invalid flags (`--agent claude`, `aerotest device list`).
- [ ] **Verification**:
  - Passes `npm run test:skills` and `npm test`.

---

### 4. SDK, Examples & Docs Contributions (`sdk/`, `examples/`, `docs-site/`)

- **`sdk/`**: Keep zero runtime dependencies, preserve `verbatimModuleSyntax` compatibility with Node `>= 22.12` native type-stripping, verify with `sdk/tsconfig.json` and `npm run test:sdk`.
- **`examples/`**: Use least-privilege GitHub Actions `permissions` (`contents: read`), `concurrency` guards against USB contention, `if: always()` report uploads, masked embed tokens, and verify `npm run test:scripts`.
- **`docs-site/`**: Maintain **1:1 EN / 简体中文 file parity** across `docs-site/guide/` and `docs-site/reference/`, always reference default port `8080` (never legacy `9527`), and verify both `npm run test:docs` and `pnpm --dir docs-site build`.

---

## Pull Request Workflow (提交流程)

1. Fork `yingshuaichen/aerotest` and create a focused branch (e.g., `feat/quirks-honor-magicos9`, `fix/plugin-a11y-contrast`).
2. Keep commits clean, atomic, and scoped to one logical change.
3. Run `npm test` (and `pnpm --dir docs-site build` if docs changed) locally before pushing.
4. Open a Pull Request describing the motivation, real-device / browser verification performed, and any linked Issues.

---

## Licensing (开源许可声明)

AeroTest uses a **Core-Closed, Ecosystem-Open** model as detailed in [`LICENSE`](./LICENSE):

- All contributions submitted to this public ecosystem repository (`sdk/`, `plugins/`, `skills/`, `device-quirks/`, `examples/`, `scripts/`, and documentation) are contributed under the **MIT License**.
- By submitting a Pull Request, you confirm that you have the right to license your contribution under the MIT License in [`LICENSE`](./LICENSE).
