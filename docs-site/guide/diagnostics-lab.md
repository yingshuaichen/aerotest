# Diagnostics Lab (`Diagnostics · ⌘5`)

Diagnose crashes, slow APIs, janky animations, and overseas network failures right beside your live device screen — without switching to external proxies or rooting phones.

![Deep Diagnostics Lab](/screenshots/en/04-diagnostics-lab.png)

---

## 1. Zero-Root Live Performance Oscilloscope

Monitor real-time hardware and app metrics across Android, iOS, and HarmonyOS NEXT:

- **CPU Usage (%)**: Instant, average, and peak utilization.
- **Memory (PSS MB)**: Breakdown across Java, Native, and Graphics memory.
- **Render FPS & Jank**: Live frame rate plus Jank and BigJank counters.
- **Network & Battery Thermal**: Live Rx/Tx throughput and battery temperature (`°C`).
- **Export**: Download complete time-series data as **CSV** or **JSON**.

---

## 2. HTTP / HTTPS Capture & SSL-Pinning Passthrough

| Platform | Capture Mode | How It Works |
| :--- | :--- | :--- |
| **Android** | **USB Zero-Config** *(Recommended)* | Automatically sets up an ADB reverse proxy and resets the phone proxy to `:0` on stop or USB unplug — never leaves a phone offline. |
| **iOS / HarmonyOS** | **LAN Wi-Fi Proxy** | Guides you to set the host IP/port once and shows a verified indicator as soon as live device traffic flows through. |

- **HTTPS MITM & Auto-Passthrough**: Install AeroTest's Root CA (`.pem` / `.mobileconfig`) to inspect HTTPS bodies; hosts enforcing strict **SSL Pinning** automatically fall back to passthrough tunneling so apps keep working cleanly.
- **W3C HAR 1.2 Export**: Export captured sessions as `.har` files compatible with Chrome DevTools and standard HAR viewers.

::: warning HTTPS Decryption & Proxy Engineering Caveats (Non-Root)
- **Android 7+ (`targetSdkVersion >= 24`) Release APKs**: Non-rooted Android 7+ devices do not trust user-installed Root CAs by default on release builds. To decrypt HTTPS traffic without root, declare `<certificates src="user"/>` inside `res/xml/network_security_config.xml` (or under `<debug-overrides>` in test/staging APKs).
- **SSL Pinning Auto-Passthrough**: Hosts enforcing certificate pinning automatically fall back to raw TLS passthrough so the app stays functional, but encrypted payloads cannot be decrypted or intercepted by API Mock rules unless pinning is disabled in a test build.
- **Flutter, QUIC (HTTP/3) & gRPC Proxy Bypass**: Dart/Flutter's default `HttpClient` ignores OS system HTTP proxy settings unless configured explicitly (`findProxy`), and UDP-based QUIC/HTTP/3 or direct-socket gRPC traffic may bypass HTTP proxies; disable HTTP/3 or configure an explicit proxy in test builds when inspecting those flows.
:::

---

## 3. Natural-Language API Mock & Overseas Weak Networks

- **Describe a Mock in Plain Language**: Type *"Return HTTP 502 with 3s delay on `/api/checkout`"* right in the Diagnostics Lab — AeroTest creates an active Mock rule automatically.
- **6 Built-in Overseas Weak-Network Profiles**:
  - `direct` (No throttling)
  - `sea_4g_jitter` (Southeast Asia 4G high jitter)
  - `overseas_3g` (3G weak signal)
  - `emerging_2g` (Emerging-market 2G)
  - `lossy_wifi` (Packet-loss Wi-Fi)
  - `offline` (Complete disconnect)

---

## 4. 1-Click AI Bug Forensics Bundle

Click **AI Bug Forensics** in Remote Studio or Diagnostics Lab (or call `capture_bug_triage_pack` via MCP) to generate a **secret-redacted** package containing:

1. Current device screenshot
2. Recent failed (`4xx`/`5xx`) and slow (`>1s`) HTTP requests (tokens and secrets scrubbed)
3. Filtered crash / exception / ANR logs
4. Performance summary (FPS, Jank, PSS, CPU, temperature)
5. Root-cause classification (`client_crash` / `backend_error` / `network_slow` / `perf_jank`) + copy-ready Markdown report or **ZIP archive**

> **Proactive Plugin Lookup on Diagnostics Errors**: Any error card triggered during capture, performance profiling, or device checks automatically recommends matching official panels (such as **`api-error-radar`** or **`perf-thermal-guard`**) and returns `recommendedPlugins` + `pluginCreationGuide` on 1-click AI Auto-Diagnosis.
