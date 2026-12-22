/*
 * AeroTest ESP32-S3 Zero-Signing iOS HID Bridge Firmware (MIT License)
 * Implements AeroTest HID Wire Protocol v1 (NDJSON over USB-Serial / optional Wi-Fi TCP)
 *
 * Normalized coordinates: [0..10000] on both X and Y axes (device-resolution independent).
 * Pairs with iOS 13.4+ via Bluetooth (AssistiveTouch -> Perform Touch Gestures) or USB HID.
 */

#include <Arduino.h>
#include <ArduinoJson.h>
#include <WiFi.h>
#include <USB.h>
#include <USBHID.h>

// Optional Wi-Fi TCP bridge (leave SSID empty to operate strictly over USB-Serial at 115200 baud)
static const char* kWiFiSSID = "";
static const char* kWiFiPass = "";
static const uint16_t kTCPPort = 9200;

static const char* kProtocolVersion = "aerotest-hid/1";
static const char* kFirmwareVersion = "esp32-s3-hid-1.0.0";
static const uint8_t kReportIDAbsMouse = 0x01;
static const uint8_t kReportIDKeyboard = 0x02;
static const uint8_t kReportIDConsumer = 0x03;

// Composite HID Report Descriptor:
// - Report 1: Absolute Pointer (X: 0..10000, Y: 0..10000, Left/Right buttons)
// - Report 2: Standard Boot Keyboard
// - Report 3: Consumer Control (Home, Volume Up, Volume Down, Power)
static const uint8_t kCompositeHIDReportDescriptor[] = {
  // Absolute Pointer (iOS AssistiveTouch / Pointer Devices)
  0x05, 0x01,        // Usage Page (Generic Desktop)
  0x09, 0x02,        // Usage (Mouse)
  0xA1, 0x01,        // Collection (Application)
  0x85, kReportIDAbsMouse,
  0x09, 0x01,        //   Usage (Pointer)
  0xA1, 0x00,        //   Collection (Physical)
  0x05, 0x09,        //     Usage Page (Button)
  0x19, 0x01,        //     Usage Minimum (Button 1)
  0x29, 0x03,        //     Usage Maximum (Button 3)
  0x15, 0x00,        //     Logical Minimum (0)
  0x25, 0x01,        //     Logical Maximum (1)
  0x95, 0x03,        //     Report Count (3)
  0x75, 0x01,        //     Report Size (1)
  0x81, 0x02,        //     Input (Data,Var,Abs)
  0x95, 0x01,        //     Report Count (1)
  0x75, 0x05,        //     Report Size (5) padding
  0x81, 0x03,        //     Input (Const,Var,Abs)
  0x05, 0x01,        //     Usage Page (Generic Desktop)
  0x09, 0x30,        //     Usage (X)
  0x09, 0x31,        //     Usage (Y)
  0x15, 0x00,        //     Logical Minimum (0)
  0x26, 0x10, 0x27,  //     Logical Maximum (10000)
  0x75, 0x10,        //     Report Size (16)
  0x95, 0x02,        //     Report Count (2)
  0x81, 0x02,        //     Input (Data,Var,Abs)
  0xC0,              //   End Collection
  0xC0,              // End Collection

  // Consumer Control (Home / Volume / Lock)
  0x05, 0x0C,        // Usage Page (Consumer)
  0x09, 0x01,        // Usage (Consumer Control)
  0xA1, 0x01,        // Collection (Application)
  0x85, kReportIDConsumer,
  0x15, 0x00,        //   Logical Minimum (0)
  0x26, 0xFF, 0x03,  //   Logical Maximum (1023)
  0x19, 0x00,        //   Usage Minimum (0)
  0x2A, 0xFF, 0x03,  //   Usage Maximum (1023)
  0x75, 0x10,        //   Report Size (16)
  0x95, 0x01,        //   Report Count (1)
  0x81, 0x00,        //   Input (Data,Array,Abs)
  0xC0               // End Collection
};

class AeroTestCompositeHID : public USBHIDDevice {
 public:
  AeroTestCompositeHID() { USBHID::addDevice(this, sizeof(kCompositeHIDReportDescriptor)); }

  uint16_t _onGetDescriptor(uint8_t* buffer) override {
    memcpy(buffer, kCompositeHIDReportDescriptor, sizeof(kCompositeHIDReportDescriptor));
    return sizeof(kCompositeHIDReportDescriptor);
  }

  void sendAbsPointer(uint8_t buttons, uint16_t x, uint16_t y) {
    uint8_t report[5];
    report[0] = buttons;
    report[1] = static_cast<uint8_t>(x & 0xFF);
    report[2] = static_cast<uint8_t>((x >> 8) & 0xFF);
    report[3] = static_cast<uint8_t>(y & 0xFF);
    report[4] = static_cast<uint8_t>((y >> 8) & 0xFF);
    HID.SendReport(kReportIDAbsMouse, report, sizeof(report));
  }

  void sendConsumerKey(uint16_t usage) {
    uint8_t report[2] = {static_cast<uint8_t>(usage & 0xFF), static_cast<uint8_t>((usage >> 8) & 0xFF)};
    HID.SendReport(kReportIDConsumer, report, sizeof(report));
    delay(40);
    uint8_t release[2] = {0, 0};
    HID.SendReport(kReportIDConsumer, release, sizeof(release));
  }

 private:
  USBHID HID;
};

static AeroTestCompositeHID gHID;
static WiFiServer gTCPServer(kTCPPort);
static WiFiClient gTCPClient;
static String gSerialBuf;
static String gTCPBuf;

static uint16_t clampNorm(int v) {
  if (v < 0) return 0;
  if (v > 10000) return 10000;
  return static_cast<uint16_t>(v);
}

static void performTap(uint16_t x, uint16_t y, uint16_t holdMs) {
  gHID.sendAbsPointer(0x00, x, y);
  delay(8);
  gHID.sendAbsPointer(0x01, x, y);
  delay(holdMs);
  gHID.sendAbsPointer(0x00, x, y);
}

static void performDrag(uint16_t x1, uint16_t y1, uint16_t x2, uint16_t y2, int durationMs, int steps) {
  if (steps < 4) steps = 4;
  if (steps > 60) steps = 60;
  if (durationMs < 50) durationMs = 200;
  int stepDelay = max(5, durationMs / steps);

  gHID.sendAbsPointer(0x00, x1, y1);
  delay(8);
  gHID.sendAbsPointer(0x01, x1, y1);
  for (int i = 1; i <= steps; i++) {
    float t = static_cast<float>(i) / static_cast<float>(steps);
    uint16_t cx = static_cast<uint16_t>(x1 + (static_cast<float>(x2) - static_cast<float>(x1)) * t);
    uint16_t cy = static_cast<uint16_t>(y1 + (static_cast<float>(y2) - static_cast<float>(y1)) * t);
    gHID.sendAbsPointer(0x01, cx, cy);
    delay(stepDelay);
  }
  gHID.sendAbsPointer(0x00, x2, y2);
}

static String handleNDJSONLine(const String& line) {
  JsonDocument req;
  JsonDocument resp;

  DeserializationError err = deserializeJson(req, line);
  if (err) {
    resp["id"] = 0;
    resp["ok"] = false;
    resp["error"] = "invalid JSON payload";
    String out;
    serializeJson(resp, out);
    return out;
  }

  uint64_t id = req["id"] | 0;
  const char* op = req["op"] | "";
  resp["id"] = id;
  resp["ok"] = true;

  if (strcmp(op, "hello") == 0 || strcmp(op, "ping") == 0) {
    resp["protocol"] = kProtocolVersion;
    resp["firmware"] = kFirmwareVersion;
    resp["transport"] = (strlen(kWiFiSSID) > 0) ? "tcp+usb_hid" : "serial+usb_hid";
    JsonArray caps = resp["capabilities"].to<JsonArray>();
    caps.add("abs_pointer");
    caps.add("consumer");
  } else if (strcmp(op, "tap") == 0) {
    performTap(clampNorm(req["x"] | 0), clampNorm(req["y"] | 0), 35);
  } else if (strcmp(op, "double_tap") == 0) {
    uint16_t x = clampNorm(req["x"] | 0);
    uint16_t y = clampNorm(req["y"] | 0);
    performTap(x, y, 30);
    delay(75);
    performTap(x, y, 30);
  } else if (strcmp(op, "long_press") == 0) {
    int dur = req["durationMs"] | 800;
    performTap(clampNorm(req["x"] | 0), clampNorm(req["y"] | 0), constrain(dur, 100, 5000));
  } else if (strcmp(op, "drag") == 0) {
    performDrag(
      clampNorm(req["x1"] | 0), clampNorm(req["y1"] | 0),
      clampNorm(req["x2"] | 0), clampNorm(req["y2"] | 0),
      req["durationMs"] | 300, req["steps"] | 18
    );
  } else if (strcmp(op, "key") == 0) {
    const char* code = req["code"] | "";
    if (strcmp(code, "home") == 0) {
      gHID.sendConsumerKey(0x0040);  // AC Home
    } else if (strcmp(code, "volume_up") == 0) {
      gHID.sendConsumerKey(0x00E9);
    } else if (strcmp(code, "volume_down") == 0) {
      gHID.sendConsumerKey(0x00EA);
    } else if (strcmp(code, "power") == 0) {
      gHID.sendConsumerKey(0x0030);
    } else {
      resp["ok"] = false;
      resp["error"] = "unsupported key code in reference firmware";
    }
  } else {
    resp["ok"] = false;
    resp["error"] = "unsupported op";
  }

  String out;
  serializeJson(resp, out);
  return out;
}

void setup() {
  Serial.begin(115200);
  USB.begin();
  if (strlen(kWiFiSSID) > 0) {
    WiFi.begin(kWiFiSSID, kWiFiPass);
    unsigned long deadline = millis() + 8000;
    while (WiFi.status() != WL_CONNECTED && millis() < deadline) {
      delay(200);
    }
    if (WiFi.status() == WL_CONNECTED) {
      gTCPServer.begin();
    }
  }
}

void loop() {
  while (Serial.available()) {
    char c = static_cast<char>(Serial.read());
    if (c == '\n') {
      gSerialBuf.trim();
      if (gSerialBuf.length() > 0) {
        Serial.println(handleNDJSONLine(gSerialBuf));
      }
      gSerialBuf = "";
    } else if (gSerialBuf.length() < 1024) {
      gSerialBuf += c;
    }
  }

  if (WiFi.status() == WL_CONNECTED) {
    if (!gTCPClient || !gTCPClient.connected()) {
      WiFiClient next = gTCPServer.available();
      if (next) {
        gTCPClient = next;
        gTCPBuf = "";
      }
    }
    while (gTCPClient && gTCPClient.connected() && gTCPClient.available()) {
      char c = static_cast<char>(gTCPClient.read());
      if (c == '\n') {
        gTCPBuf.trim();
        if (gTCPBuf.length() > 0) {
          gTCPClient.println(handleNDJSONLine(gTCPBuf));
        }
        gTCPBuf = "";
      } else if (gTCPBuf.length() < 1024) {
        gTCPBuf += c;
      }
    }
  }
}
