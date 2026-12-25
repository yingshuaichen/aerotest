# Automation, UI Tree & AI Workbench Troubleshooting

Use this guide when UI hierarchy capture times out, unexpected popups interrupt runs, non-ASCII/Chinese text fails to type, a suite gate reports **Untested**, or LLM calls fail in the AI Workbench.

---

## 1. UI Hierarchy Timeouts or Empty Trees

### Common Causes & Fixes
1. **Continuous high-frequency animations on screen**:
   - Android accessibility services wait for the window to reach an idle state, which can stall on live video feeds, infinite carousels, or animated skeleton loaders.
   - **Resolution**: AeroTest applies a fast snapshot timeout fallback automatically. For unusually busy screens, increase the step wait timeout in YAML or wait for a stable anchor element first.
2. **Background helper frozen by OEM battery saver**:
   - Symptom: live video and clicks work, but UI hierarchy capture repeatedly times out. Follow [Preventing Background Freezing](/guide/troubleshooting-android#3-preventing-background-freezing-huawei-honor-transsion-oems) to exempt helper services from battery optimization.
3. **WebView / Game Canvas pages**:
   - **H5 / WebView**: Enable WebView debugging in your debug build and inspect/assert DOM nodes directly via **WebView CDP** in the Diagnostics Lab.
   - **Canvas / Unity / Game views**: When native accessibility dumps return only a single opaque `SurfaceView` (`EMPTY_UI_TREE` / `SURFACEVIEW_NO_NODES`), the 3-Tier Error Card automatically recommends installing and authorizing the official **`driver-unity-poco`** (`ATDP v1`) driver to take over the `ui-tree` slot over TCP port `5001` and emit standard `#E1..#En` hierarchies — or combine with **Pure-Go Element Snapshot Image Matching** (`locator_first` / `image_only`) and **Visual Regression (`assertVisual`)**.
4. **iOS shows WDA running but hierarchy fails**:
   - Confirm the iPhone is unlocked and WDA port forwarding is not blocked; see [iOS Devices & WDA Troubleshooting](/guide/troubleshooting-ios).

---

## 2. Splash Ads, Permission Dialogs & `device-quirks` Auto-Popup Retry

Mobile flows are frequently interrupted by countdown splash ads, OEM install confirmations, system permission dialogs, privacy consents, or version update prompts. AeroTest protects execution with three coordinated layers:

- **Pre-Failure `device-quirks` Popup Dismissal & Retry**: During automated playback, before failing a step or escalating to AI self-healing, the runner queries the loaded **`device-quirks`** rule packs (`<dataDir>/quirks/`, 5 built-in packs covering Xiaomi/Huawei/Honor/OPPO/vivo/HarmonyOS NEXT/iOS 17–26) for the current device, dismisses blocking OS/ROM dialogs automatically (up to 2 safe retries), and retries the step cleanly.
- **Install-Time Popup Guard**: During `.apk` / `.ipa` / `.hap` installation, AeroTest runs an install-time popup guard backed by `device-quirks` to clear OEM install confirmation dialogs without manual babysitting.
- **Pre-Click Screen Drift Guard**: In AI driving mode, every handle-based tap (e.g., `#E1`) validates its `snapshotId` against the live screen state immediately before dispatch. If a surprise popup appears mid-action, AeroTest blocks the stale click, refreshes the screen, and lets the AI dismiss the popup first.

::: tip Handling New OEM Dialogs or Custom In-App Marketing Modals
1. During live runs in **AI (`⌘2`)**, send a **Steer** message in the left panel to instruct the AI to close a custom dialog on the fly, or open **`popup-guard`** / **`rom-compat-doctor`** in the 3rd-pane plugin slot.
2. For recurring new OEM dialogs, capture a redacted rule draft with **`device-quirk-collector`**, save it under `<dataDir>/quirks/`, and hot-reload via `POST /api/v1/quirks/reload`.
3. In **Engineering (`⌘4`)** declarative YAML, add an optional pre-step or conditional branch rather than rigid sleep timers.
:::

---

## 3. Non-ASCII / Chinese Input & Automatic IME Activation

Standard Android `adb shell input text` only supports ASCII characters and drops or garbles Chinese, emoji, and other Unicode text.

- **Automatic IME Management**: When typing Chinese or Unicode strings, AeroTest automatically activates its lightweight helper IME to commit text accurately into the focused field, and restores the device's original system keyboard when the session ends.
- **If text does not appear in the input box**:
  1. Ensure the target field has focus first (tap the input box so the cursor appears).
  2. Verify OEM simulated input permissions are enabled on Xiaomi, vivo, and OPPO devices (see [OEM ROM Permissions](/guide/troubleshooting-android#2-oem-roms-smooth-video-stream-but-clicks-swipes-do-nothing)).
  3. If an OEM security manager disabled the helper IME from auto-starting, enable it once under **Settings → System → Languages & Input**.

---

## 4. Diagnosing "Untested" Status in 3-State Release Gates

AeroTest suite gates strictly distinguish **Pass / Fail / Untested** to prevent false-green CI builds where steps were skipped or zero network traffic occurred.

When a case or device is reported as **Untested**, check the following causes:

| Trigger | Root Cause | Resolution |
| :--- | :--- | :--- |
| **All assertions or core steps were disabled/skipped** | Steps were temporarily disabled during debugging, leaving no verified outcome | Re-enable the disabled steps/assertions in **Engineering (`⌘4`)** and re-run the suite. |
| **Target device went offline before execution** | A scheduled device disconnected before the run started | Verify USB stability and power in **Devices (`⌘1`)**, and enable ChatOps offline alerts under **Extensions (`⌘6`)**. |
| **Zero-traffic network assertion guard triggered** | The test declared network assertions, but zero matching requests were captured | Verify the Diagnostics Lab capture proxy and device trust certificate, and confirm the flow actually triggered network calls. |
| **Skipped due to upstream prerequisite failure** | An earlier login/setup case failed, cascading a skip to dependent cases | Inspect the prerequisite failure screenshot and 3-Tier Error Card first. |

---

## 5. AI Workbench LLM Keys & Free Fallback Model Switching

### Built-In Free Fallback Model & Joint AI Plugin Diagnosis
AeroTest v1.5.1 ships with a built-in free fallback model quota so you can experience natural-language device control and 1-click AI auto-diagnosis immediately after `aerotest up` with zero API key setup. Every `POST /api/v1/ai/diagnose-error` call also returns **`recommendedPlugins`** and a **`pluginCreationGuide`** (with 1-click AI plugin prompt copy and prefilled draft creation in **Extensions** when no existing plugin fits).

### Common Model Configuration Issues

| Symptom | How to Fix |
| :--- | :--- |
| **Free fallback quota reached or rate-limited** | Click **AI Config** in the top-right workbench bar to switch to your own OpenAI-compatible key (OpenAI, DeepSeek, Qwen, Gemini, etc.) or an on-prem **Ollama / vLLM** endpoint. |
| **`401 Unauthorized` / `403` with BYOK** | Check for trailing spaces in the API key, confirm account credit balance, and verify model access permissions. |
| **`404 Model Not Found` or connection timeout** | Verify the `Base URL` includes `/v1` as expected by your provider, double-check the exact model ID, and confirm network reachability (use on-prem `vLLM` / `Ollama` in air-gapped networks). |
| **AI pauses on a verification screen** | On SMS OTP, CAPTCHA sliders, or biometrics, the 4-state lock automatically enters `WAITING_HUMAN` and highlights the top-bar capsule. Click **Take Over**, complete the check at 60fps, and click **Hand Back to AI** to resume seamlessly. |

::: tip Prefer Driving Devices from Cursor or Claude Code?
Skip workbench API key setup altogether: run `aerotest skill install --target cursor` or `aerotest mcp install --client cursor` to drive physical devices directly from your existing AI IDE using its own model quota.
:::
