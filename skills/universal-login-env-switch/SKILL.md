---
name: universal-login-env-switch
title: 通用测试环境切换与账号登录模板
description: 参数化封装测试环境切换（dev/sit/staging/uat）与测试账号密码登录前置流程，敏感密码参数默认启用 secret:true 全链路日志与审计自动脱敏，供研发测试团队一键 Fork 定制公司专属登录积木。
category: auth-env
habitat: dual
executionMode: steps_yaml
version: 1.0.0
tags:
  - login
  - env-switch
  - auth
  - secret-redaction
  - fork-template
guardrails:
  requireSnapshotIdGuard: true
  maxSteps: 16
  pauseOnHumanVerify:
    - captcha
    - sms_otp
    - biometric
parameters:
  - name: packageName
    label: 目标应用包名 / Bundle ID
    type: string
    description: 待启动并执行环境切换与登录的应用包名。
    required: true
    default: com.example.app
  - name: envName
    label: 目标测试环境名称
    type: select
    description: 在客户端开发者环境切换面板中选中的目标环境标签。
    required: true
    default: staging
    options:
      - dev
      - sit
      - staging
      - uat
      - pre-prod
  - name: username
    label: 测试登录账号
    type: string
    description: 测试手机号、邮箱或工号用户名。
    required: true
  - name: password
    label: 测试登录密码
    type: string
    description: '敏感登录口令（标记 secret: true，在 CLI/MCP 审计与运行摘要中自动掩码为 ***REDACTED***）。'
    required: true
    secret: true
---

# 通用测试环境切换与账号登录模板

参数化封装测试环境切换（dev/sit/staging/uat）与测试账号密码登录前置流程，敏感密码参数默认启用 secret:true 全链路日志与审计自动脱敏，供研发测试团队一键 Fork 定制公司专属登录积木。

- Slug: `universal-login-env-switch`
- Category: `auth-env`
- Habitat: `dual`
- Execution Mode: `steps_yaml`

## Parameters

| Name | Type | Required | Secret | Default | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `packageName` | `string` | yes | no | com.example.app | 待启动并执行环境切换与登录的应用包名。 |
| `envName` | `select` | yes | no | staging | 在客户端开发者环境切换面板中选中的目标环境标签。 |
| `username` | `string` | yes | no | - | 测试手机号、邮箱或工号用户名。 |
| `password` | `string` | yes | yes (redacted) | - | 敏感登录口令（标记 secret: true，在 CLI/MCP 审计与运行摘要中自动掩码为 ***REDACTED***）。 |

## Invocation (AeroTest CLI & MCP)

> **安全提示**：切勿在交互式终端命令行中直接明文传入 `--param password="<RAW_PASSWORD>"`，否则明文口令会落盘进入 `~/.zsh_history` / `~/.bash_history` 与进程列表。推荐通过环境变量、CI Secret 管理器或 AeroTest Studio 密钥参数库注入（如先在 CI/受控环境注入 `AEROTEST_TEST_PASSWORD` 后引用 `"$AEROTEST_TEST_PASSWORD"`）。

```bash
# 推荐：从环境变量 / Secret Store 读取密码，避免明文写入 shell history
aerotest skill run universal-login-env-switch --serial <DEVICE_SERIAL> \
  --param packageName="com.example.app" \
  --param envName="staging" \
  --param username="<USERNAME>" \
  --param password="$AEROTEST_TEST_PASSWORD" \
  --json
```

MCP `tools/call` (`run_skill`):

```json
{
  "id": "universal-login-env-switch",
  "serials": ["<DEVICE_SERIAL>"],
  "params": {
    "packageName": "com.example.app",
    "envName": "staging",
    "username": "<USERNAME>",
    "password": "<SECRET_PASSWORD_FROM_STORE>"
  }
}
```

## Deterministic Steps Template (`steps_yaml`)

> **登录按钮选择器提示**：许多登录页顶部导航栏标题同样包含文本 `"登录"`（但 `clickable=false`），若仅使用 `strategy: text` + `selector: 登录` 可能误点不可点击的标题栏。团队 Fork 本模板时，建议将 `tap_login_submit` 的选择器收紧为明确按钮文案（如 `立即登录`）、`resourceId`（如 `com.example.app:id/btn_login_submit`）或 `accessibilityId`。

```yaml aerotest-steps
steps:
  - id: launch_target_app
    order: 1
    name: 启动目标应用 {{packageName}}
    type: launchApp
    packageName: "{{packageName}}"
  - id: wait_app_ready
    order: 2
    name: 等待登录或首页加载
    type: waitMs
    durationMs: 1200
  - id: open_env_switcher
    order: 3
    name: 尝试打开测试环境切换入口
    type: ifExistsTap
    strategy: text
    selector: 切换环境
    timeoutMs: 1500
    onError: continue
  - id: select_target_env
    order: 4
    name: 选择目标环境 {{envName}}
    type: ifExistsTap
    strategy: text
    selector: "{{envName}}"
    timeoutMs: 1500
    onError: continue
  - id: focus_and_input_username
    order: 5
    name: 输入测试账号 {{username}}
    type: inputText
    strategy: text
    selector: 请输入账号
    clearFirst: true
    text: "{{username}}"
  - id: focus_and_input_password
    order: 6
    name: 输入脱敏登录口令
    type: inputText
    strategy: text
    selector: 请输入密码
    clearFirst: true
    text: "{{password}}"
  - id: agree_login_terms
    order: 7
    name: 勾选登录隐私协议（若存在）
    type: ifExistsTap
    strategy: text
    selector: 已阅读并同意
    timeoutMs: 1000
    onError: continue
  - id: tap_login_submit
    order: 8
    name: 点击登录提交按钮（团队 Fork 后建议替换为 resourceId / accessibilityId 或明确按钮文案如「立即登录」，避免命中顶部不可点击标题「登录」）
    type: tap
    strategy: text
    selector: 立即登录
  - id: wait_login_complete
    order: 9
    name: 等待登录态跳转完成
    type: waitMs
    durationMs: 1500
```

## AI Harness Exploratory Goal (`ai_goal`)

```prompt aerotest-goal
启动应用 {{packageName}}，若当前页面存在测试环境切换入口则先切换至 {{envName}} 环境；随后使用真实控件树（#E1 + expectedSnapshotId）清空并填入账号 {{username}}（clearFirst），在密码输入框调用 input_text（clearFirst）填入登录口令 {{password}}（该参数受 secret:true 全链路脱敏保护，严禁在步骤名称、思考过程或总结文本中复述明文口令），勾选必要的用户协议后，定位 `clickable=true` 且 `enabled=true` 的登录提交按钮（严禁误点顶部不可点击的导航栏标题「登录」）点击登录；若触发图形验证码、短信 OTP 或生物识别二次校验，立即调用 request_human_takeover 请求人工协助完成验证。
```
