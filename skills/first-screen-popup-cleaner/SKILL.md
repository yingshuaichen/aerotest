---
name: first-screen-popup-cleaner
title: 首屏开屏广告与系统权限弹窗清理
description: 基于真实控件树语义匹配，按序清理移动应用冷启动后的开屏倒计时跳过广告、隐私合规协议勾选同意框、青少年/版本升级提示以及 Android/iOS/HarmonyOS 系统权限授权弹窗。
category: popup-hygiene
habitat: dual
executionMode: steps_yaml
version: 1.0.0
tags:
  - popup-cleaner
  - cold-start
  - permissions
  - onboarding
  - deterministic
guardrails:
  requireSnapshotIdGuard: true
  maxSteps: 18
  pauseOnHumanVerify:
    - real_payment
    - account_delete
    - uninstall
parameters:
  - name: packageName
    label: 可选冷启动应用包名
    type: string
    description: 若填写则在清理前拉起目标应用；留空则直接清理当前屏幕顶层弹窗。
    required: false
  - name: settleWaitMs
    label: 首屏渲染等待毫秒数
    type: number
    description: 执行弹窗扫描前的等待时长（毫秒）。
    required: false
    default: 800
---

# 首屏开屏广告与系统权限弹窗清理

基于真实控件树语义匹配，按序清理移动应用冷启动后的开屏倒计时跳过广告、隐私合规协议勾选同意框、青少年/版本升级提示以及 Android/iOS/HarmonyOS 系统权限授权弹窗。

- Slug: `first-screen-popup-cleaner`
- Category: `popup-hygiene`
- Habitat: `dual`
- Execution Mode: `steps_yaml`

## Parameters

| Name | Type | Required | Secret | Default | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `packageName` | `string` | no | no | - | 若填写则在清理前拉起目标应用；留空则直接清理当前屏幕顶层弹窗。 |
| `settleWaitMs` | `number` | no | no | 800 | 执行弹窗扫描前的等待时长（毫秒）。 |

## Invocation (AeroTest CLI & MCP)

```bash
aerotest skill run first-screen-popup-cleaner --serial <DEVICE_SERIAL> \
  --param packageName="<PACKAGENAME>" \
  --param settleWaitMs="800" \
  --json
```

MCP `tools/call` (`run_skill`):

```json
{
  "id": "first-screen-popup-cleaner",
  "serials": ["<DEVICE_SERIAL>"],
  "params": {
    "packageName": "<PACKAGENAME>",
    "settleWaitMs": 800
  }
}
```

## Deterministic Steps Template (`steps_yaml`)

> **安全作用域说明**：本模板中的通用按钮步骤（如 `同意`、`允许`、`Allow`）**仅限冷启动首屏隐私引导弹窗与系统级权限控制器弹窗上下文**（Android `permissioncontroller` / OEM 权限中心、iOS `com.apple.springboard`、HarmonyOS `permissionmanager` / `sceneboard`）中使用。若当前页面已进入业务交易、真实资金支付、账号注销、应用卸载或高危删除确认弹窗，严禁执行本清理模板，应立即中止并交由人工处理（见 `guardrails.pauseOnHumanVerify` 与 `device-quirks/` 包名隔离规则）。

```yaml aerotest-steps
steps:
  - id: optional_launch_app
    order: 1
    name: 按需启动目标应用 {{packageName}}
    type: launchApp
    packageName: "{{packageName}}"
    onError: continue
  - id: wait_splash
    order: 2
    name: 等待首屏与开屏弹窗稳定 ({{settleWaitMs}}ms)
    type: waitMs
    durationMs: "{{settleWaitMs}}"
  - id: dismiss_privacy_agree_cn
    order: 3
    name: 清理隐私政策同意按钮
    type: ifExistsTap
    strategy: text
    selector: 同意并继续
    timeoutMs: 1200
    onError: continue
  - id: dismiss_agree_short_cn
    order: 4
    # 仅限冷启动首屏隐私协议弹窗场景，切勿在支付/账号注销/卸载确认页触发
    name: 清理首屏隐私协议通用同意按钮（仅限冷启引导层）
    type: ifExistsTap
    strategy: text
    selector: 同意
    timeoutMs: 1000
    onError: continue
  - id: dismiss_splash_skip_cn
    order: 5
    name: 跳过中文开屏广告
    type: ifExistsTap
    strategy: text
    selector: 跳过
    timeoutMs: 1200
    onError: continue
  - id: dismiss_splash_skip_en
    order: 6
    name: 跳过英文开屏广告
    type: ifExistsTap
    strategy: text
    selector: Skip
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_while_using_cn
    order: 7
    name: 授权仅在使用中允许权限（Android/MIUI/OriginOS）
    type: ifExistsTap
    strategy: text
    selector: 仅在使用中允许
    timeoutMs: 1200
    onError: continue
  - id: allow_perm_while_using_harmony_cn
    order: 8
    name: 授权仅使用期间允许权限（HarmonyOS NEXT / EMUI）
    type: ifExistsTap
    strategy: text
    selector: 仅使用期间允许
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_while_using_coloros_cn
    order: 9
    name: 授权使用应用时允许权限（OPPO ColorOS）
    type: ifExistsTap
    strategy: text
    selector: 使用应用时允许
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_while_using_ios_cn
    order: 10
    name: 授权使用 App 时允许权限（iOS）
    type: ifExistsTap
    strategy: text
    selector: 使用 App 时允许
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_while_using_en
    order: 11
    name: 授权英文仅在使用期间允许权限
    type: ifExistsTap
    strategy: text
    selector: While using the app
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_generic_cn
    order: 12
    # 仅限系统权限弹窗上下文（配合 device-quirks 系统包名隔离，避免误点业务确认弹窗）
    name: 授权系统权限允许按钮（仅限 OS 权限层）
    type: ifExistsTap
    strategy: text
    selector: 允许
    timeoutMs: 1000
    onError: continue
  - id: allow_perm_generic_en
    order: 13
    # 仅限系统权限弹窗上下文（配合 device-quirks 系统包名隔离，避免误点业务确认弹窗）
    name: 授权英文系统权限 Allow 按钮（仅限 OS 权限层）
    type: ifExistsTap
    strategy: text
    selector: Allow
    timeoutMs: 1000
    onError: continue
  - id: dismiss_guide_got_it
    order: 14
    name: 关闭新手引导我知道了弹窗
    type: ifExistsTap
    strategy: text
    selector: 我知道了
    timeoutMs: 1000
    onError: continue
  - id: dismiss_promo_close_desc
    order: 15
    name: 关闭营销活动弹窗关闭图标
    type: ifExistsTap
    strategy: accessibilityId
    selector: 关闭
    timeoutMs: 1000
    onError: continue
```

## AI Harness Exploratory Goal (`ai_goal`)

```prompt aerotest-goal
你正在执行【首屏开屏广告与系统权限弹窗清理】：
- 目标冷启动应用包名（若非空则先调用 launch_app 拉起）：{{packageName}}
- 首屏渲染稳定等待时长：{{settleWaitMs}}ms

若 packageName 非空则先拉起应用并等待 {{settleWaitMs}}ms；随后采集当前设备真实控件树（dump_ui_hierarchy），仅在确认顶层窗口属于冷启动开屏广告、首屏隐私协议引导、新手提示或 OS 系统权限弹窗（如 Android permissioncontroller、iOS com.apple.springboard、HarmonyOS permissionmanager / sceneboard）时，携带 expectedSnapshotId 逐一安全清理，直至主业务导航控件可见且无遮挡。
安全红线：在点击「同意 / 允许 / Allow」等通用按钮前必须核验弹窗标题与所属包名；一旦识别到真实资金支付、转账、账号注销、应用卸载或高危删除确认弹窗，严禁点击并立即调用 request_human_takeover。
```
