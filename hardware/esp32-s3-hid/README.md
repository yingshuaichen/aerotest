# AeroTest ESP32-S3 零签名 iOS 硬件 HID 桥接固件（MIT）

本目录提供开源的 **ESP32-S3 复合 HID 桥接参考固件**，实现开放的 **AeroTest HID Wire Protocol v1（`aerotest-hid/1`）**。搭配 AeroTest 的 `hid-hybrid` 引擎，可在 **iOS 13.4 – iOS 26** 真机上实现 **100% 零苹果开发者签名、零 7 天重签过期、免安装测试 App** 的触控与按键自动化。

## 硬件准备

- 任意 ESP32-S3 开发板（推荐 ESP32-S3-DevKitC-1，带双 USB-C 接口，约 ¥20–30）
- 一根连接电脑的 USB-C 数据线（供串口指令通道或供电）
- 一根连接 iPhone/iPad 的 USB-C / Lightning OTG 转接线（或改用 BLE 配对模式）

## 1. 刷写固件

安装 [PlatformIO CLI](https://platformio.org/) 后执行：

```bash
cd hardware/esp32-s3-hid
pio run -t upload
```

如需启用局域网 Wi-Fi TCP 桥接（端口 `9200`），在 `src/main.cpp` 顶部填写 `kWiFiSSID` 与 `kWiFiPass` 后重新刷写；若留空，则默认使用免配置的 USB 串口（`115200` 波特率）。

## 2. iOS 真机一次性设置（无需 Apple ID 签名）

1. 打开 iPhone **设置 → 辅助功能 → 触控 → 辅助触控（AssistiveTouch）**，开启「辅助触控」；
2. 向下滚动，开启 **「执行触控手势（Perform Touch Gestures）」**，并按需将「跟踪灵敏度」调至默认中位；
3. 将 ESP32-S3 的 USB-HID 口接入 iPhone，屏幕出现指针圆点即表示系统级 HID 就绪。

## 3. 接入 AeroTest

### 方式 A：通过 Web Studio 界面配置（推荐）

在 AeroTest Web Studio 的设备列表中打开目标 iPhone 的 **iOS 引擎与连接配置** 弹窗：
- 将「控制模式」切换为 **自动自适应（auto）** 或 **硬件 HID 零签名（hid-hybrid）**；
- 在「HID 硬件桥接地址」填写：
  - 局域网 TCP：`tcp://192.168.1.50:9200`
  - WebSocket 桥接：`ws://127.0.0.1:9200/hid`
  - 本机 USB 串口：`serial:///dev/cu.usbmodem14101`（Windows 为 `serial://COM4`）

### 方式 B：通过环境变量启动

```bash
# 单台设备默认 HID 桥接
AEROTEST_IOS_HID_ENDPOINT="tcp://192.168.1.50:9200" aerotest up

# 多台机房设备按 UDID 绑定
AEROTEST_IOS_HID_MAP="00008130-0011223344556677=tcp://192.168.1.50:9200,00008130-9988776655443322=serial:///dev/cu.usbmodem14101" aerotest up
```

## 开放协议规范：`aerotest-hid/1`（NDJSON）

每条命令为单行 JSON（`\n` 结尾），坐标统一归一化到 `[0, 10000]` 整数空间（与真机分辨率/缩放倍数解耦）：

```json
{"id":1,"op":"hello"}
{"id":2,"op":"tap","x":5000,"y":8000}
{"id":3,"op":"double_tap","x":5000,"y":8000}
{"id":4,"op":"long_press","x":5000,"y":8000,"durationMs":800}
{"id":5,"op":"drag","x1":5000,"y1":8000,"x2":5000,"y2":2000,"durationMs":300,"steps":18}
{"id":6,"op":"key","code":"home"}
```

响应格式：

```json
{"id":1,"ok":true,"protocol":"aerotest-hid/1","firmware":"esp32-s3-hid-1.0.0","transport":"serial+usb_hid","capabilities":["abs_pointer","consumer"]}
```

## 开源许可

本固件与协议文档采用 **MIT License** 开源，可自由移植至任意支持 USB/BLE HID 的微控制器（ESP32-S3 / RP2040 / nRF52840 / CH9329）。
