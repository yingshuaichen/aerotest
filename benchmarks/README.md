# AeroTest Reproducible Benchmark & Evaluation Harness

Zero-dependency Node.js (`>= 22`) benchmark suite for evaluating **AI token efficiency**, **UI hierarchy capture latency**, **long-running soak stability (MTBF)**, and **architectural/TCO trade-offs** across mobile testing paradigms.

> **中文简介**：本目录提供 AeroTest 零依赖可复现基准评测套件（需 Node.js `>= 22`），用于量化对比 **`#E1` 紧凑控件树 vs 原始 XML vs 纯视觉截图** 的 Token 消耗、实测自有真机的控件树采集延迟（`p50/p95/p99`）与长稳可靠性（MTBF），并提供客观可核验的技术范式架构与 TCO 评测矩阵（[`compare-matrix.md`](./compare-matrix.md)）。**严禁伪造实验室跑分**：离线结构测算、CI 干跑验证与自有真机实测结果严格区分标注。

---

## Measurement Integrity Principle

Every output produced by this suite explicitly declares its `mode` and `measurementType` so results can never be confused:

| Mode | Script & Flag | What It Measures | Can It Be Cited as Physical Phone Latency? |
| :--- | :--- | :--- | :---: |
| **`fixture`** (`deterministic-structural`) | `run-token-benchmark.mjs` (default) | Exact UTF-8 bytes & published token formulas (`chars / 4`, OpenAI `85 + 170 * tiles`, Claude `(w * h) / 750`) across 3 realistic multi-screen mobile UI fixtures (`ecommerce_checkout`, `social_feed_scroll`, `settings_permission_flow`). | **No** (token & payload size math only) |
| **`live`** (`live-hardware`) | `run-token-benchmark.mjs --live ...` / `run-soak-benchmark.mjs --server ...` | Real HTTP latency (`p50/p95/p99/max`), real UI payload bytes, error rates, and empirical MTBF measured directly against your connected physical handset. | **Yes** (with hardware & OS metadata disclosed) |
| **`dry-run`** (`synthetic-ci-validation`) | `run-soak-benchmark.mjs --dry-run` | Deterministic synthetic samples used solely to verify CLI parsing, percentile math, and report schema in offline CI. | **Never** (explicitly tagged with synthetic warning) |

---

## Contents

- [`run-token-benchmark.mjs`](./run-token-benchmark.mjs) — Deterministic 3-scenario token efficiency benchmark (`#E1` Compact UI Tree vs Raw XML Dump vs Pure-Vision 720p/1080p + 10-step journey cost) plus `--live` real-handset measurement mode.
- [`run-soak-benchmark.mjs`](./run-soak-benchmark.mjs) — Live device health & UI hierarchy soak runner recording `p50`/`p95`/`p99`/`max` latency, success rate, categorized error breakdown (`timeout`, `stale_snapshot`, `http_5xx`, `http_4xx`, `network`), consecutive failure streaks, and empirical MTBF (with `--dry-run` for offline CI).
- [`compare-matrix.md`](./compare-matrix.md) — Transparent architectural, runtime-dependency, platform-coverage, grounding-strategy, and TCO evaluation matrix comparing AeroTest (`v1.5.14`) across mainstream mobile testing paradigms, plus a lab recording template.
- **Official Docs**: [Benchmarks & Architecture Evaluation (EN)](https://yingshuaichen.github.io/aerotest/guide/benchmarks) · [性能基准与架构评测 (ZH)](https://yingshuaichen.github.io/aerotest/zh/guide/benchmarks)

---

## Fairness Rules for Physical Device Lab Comparisons

When benchmarking AeroTest alongside your existing internal automation stack on physical phones, adhere to all 5 rules:

1. **Same Physical Handset & Cable**: Use the identical phone model, OS/ROM build, USB cable/hub port, unlocked screen brightness, battery level `>= 60%`, and thermal steady state.
2. **Same Binary & Clean Initial State**: Install the exact same `.apk` / `.ipa` / `.hap` build and reset app data before each trial so caches, onboarding dialogs, and cookies match.
3. **Separate Cold vs. Warm Runs**: Measure initial cold startup (daemon push, WDA launch, session bootstrap) separately from steady-state warm step latency (`iterations 2..N`).
4. **Identical 10-Step User Journey**: Execute the exact same 10-step business path under identical network conditions.
5. **Disclose Exact Formulas & Versions**: Report exact versions (`aerotest version`), LLM/VLM model & resolution settings, and save raw `--json` artifacts alongside your summary table.

> **公平评测五项原则（中文速览）**：① 同一台物理真机、同线材/供电与同等温控状态；② 同一份 `.apk`/`.ipa`/`.hap` 安装包与一致的初始清理状态；③ 严格拆分冷启动（首次拉起驱动/WDA）与热态稳态耗时；④ 相同网络条件下执行完全一致的 10 步业务路径；⑤ 完整披露版本、分辨率、Token 换算公式并保留原始 `--json` 证据文件。

---

## Exact Reproduction Commands

### 1. Deterministic Token Efficiency Benchmark (Offline Fixtures)

```bash
node benchmarks/run-token-benchmark.mjs
node benchmarks/run-token-benchmark.mjs --json
node benchmarks/run-token-benchmark.mjs --out ./token-fixture-report.md
```

Deterministic baseline computed by `run-token-benchmark.mjs` across the 3 built-in multi-screen fixtures (`ecommerce_checkout`, `social_feed_scroll`, `settings_permission_flow`):

- **AeroTest `#E1` Compact UI Tree**: **334 tokens/step avg** (`3,340 tokens` over a 10-step AI exploration)
- **OpenAI GPT-4o high-detail Vision**: `1,332 tokens/step avg` (`13,320 tokens` over 10 steps; `#E1` reduces perception tokens by **-74.92%**)
- **Raw Android XML Hierarchy Dump**: `4,527 tokens/step avg` (`45,270 tokens` over 10 steps; `#E1` reduces perception tokens by **-92.62%**)
- **AeroTest Crystallized YAML Replay (CI runs 2..N)**: **0 LLM tokens**

### 2. Live Hardware Token & Capture Measurement

```bash
node benchmarks/run-token-benchmark.mjs \
  --live http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL>

node benchmarks/run-token-benchmark.mjs \
  --live http://192.168.1.50:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --token <YOUR_JWT_TOKEN> \
  --json \
  --out ./token-live-report.json
```

### 3. Live Hardware Soak & Reliability Benchmark (Latency & MTBF)

```bash
node benchmarks/run-soak-benchmark.mjs \
  --server http://127.0.0.1:8080 \
  --serial <YOUR_DEVICE_SERIAL> \
  --iterations 200 \
  --interval-ms 500 \
  --out ./soak-live-report.md
```

### 4. Offline CI Validation (`--dry-run` & Automated Tests)

```bash
node benchmarks/run-soak-benchmark.mjs --dry-run --iterations 10 --json
node --test tests/benchmarks.test.mjs
```
