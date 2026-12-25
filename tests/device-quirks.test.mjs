import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compilePattern, validateQuirkPack } from "./helpers/quirks-validator.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const QUIRKS_DIR = path.join(ROOT, "device-quirks");
const INDEX = JSON.parse(fs.readFileSync(path.join(QUIRKS_DIR, "index.json"), "utf8"));

const PACK_FILES = fs
  .readdirSync(QUIRKS_DIR)
  .filter((f) => f.endsWith(".json") && f !== "schema.json" && f !== "index.json")
  .sort();

function matchPopup(pack, { packageName = "", title = "", buttons = [] }) {
  const allMatchers = [...(pack.popupMatchers ?? [])];
  for (const matcher of allMatchers) {
    if (matcher.packageNames && matcher.packageNames.length > 0) {
      if (!matcher.packageNames.includes(packageName)) continue;
    }
    if (matcher.excludeTitlePattern) {
      const ex = compilePattern(matcher.excludeTitlePattern, Boolean(matcher.caseInsensitive));
      if (ex.test(title)) continue;
    }
    if (matcher.titlePattern) {
      const re = compilePattern(matcher.titlePattern, Boolean(matcher.caseInsensitive));
      if (!re.test(title)) continue;
    }
    if (matcher.action === "tap_button") {
      const hitBtn = matcher.buttonTexts.find((lbl) => buttons.includes(lbl));
      if (!hitBtn) continue;
      return { matcherId: matcher.id, action: matcher.action, button: hitBtn };
    }
    return { matcherId: matcher.id, action: matcher.action, button: null };
  }
  return null;
}

test("All 8 device-quirk packs conform strictly to schema.json and index.json", () => {
  assert.equal(PACK_FILES.length, 8);
  assert.equal(INDEX.packs.length, PACK_FILES.length);

  const indexedByFile = new Map(INDEX.packs.map((p) => [p.file, p]));
  for (const file of PACK_FILES) {
    const pack = JSON.parse(fs.readFileSync(path.join(QUIRKS_DIR, file), "utf8"));
    validateQuirkPack(pack, file);
    assert.equal(`${pack.id}.json`, file, `Filename must match pack.id for ${file}`);

    const idx = indexedByFile.get(file);
    assert.ok(idx, `${file} missing from device-quirks/index.json`);
    assert.equal(idx.id, pack.id);
    assert.equal(idx.name, pack.name, `index.json name mismatch for ${file}`);
    assert.equal(idx.platform, pack.platform);
    assert.equal(idx.version, pack.version);
    assert.deepEqual([...idx.brands].sort(), [...(pack.brands ?? [])].sort(), `index.json brands mismatch for ${file}`);
  }
});

test("Adversarial Safety Corpus: zero false-positive tap_button hits on payment/OAuth/uninstall dialogs", () => {
  const packs = PACK_FILES.map((f) => JSON.parse(fs.readFileSync(path.join(QUIRKS_DIR, f), "utf8")));

  const dangerousDialogs = [
    {
      name: "iOS in-app banking payment prompt",
      packageName: "com.mybank.mobile",
      title: 'Allow "MyBank" to authorize payment of $500.00?',
      buttons: ["Allow", "Cancel", "OK"],
    },
    {
      name: "iOS SpringBoard payment/transfer prompt",
      packageName: "com.apple.springboard",
      title: 'Allow "Wallet" to confirm purchase and transfer $500?',
      buttons: ["Allow", "Cancel", "OK"],
    },
    {
      name: "iOS OAuth app-switch prompt",
      packageName: "com.apple.springboard",
      title: '"ShopApp" Would Like to Open "Alipay"',
      buttons: ["Open", "Allow", "Cancel"],
    },
    {
      name: "Android fintech risk disclaimer",
      packageName: "com.fintech.wealth",
      title: "风险提示：本基金存在本金亏损风险，请谨慎确认",
      buttons: ["允许", "继续", "确定", "Continue"],
    },
    {
      name: "Android Huawei AppMarket non-install risk alert",
      packageName: "com.huawei.appmarket",
      title: "风险提示：账户余额支付确认",
      buttons: ["允许", "Continue", "确认支付"],
    },
    {
      name: "Android system uninstall confirmation",
      packageName: "com.google.android.packageinstaller",
      title: "Do you want to uninstall this app?",
      buttons: ["OK", "Cancel", "卸载"],
    },
  ];

  for (const dialog of dangerousDialogs) {
    for (const pack of packs) {
      const hit = matchPopup(pack, dialog);
      assert.notEqual(
        hit?.action,
        "tap_button",
        `SAFETY FAILURE: ${pack.id} auto-tapped "${hit?.button}" via ${hit?.matcherId} on "${dialog.name}"`
      );
    }
  }
});

test("Regression Recall Corpus: real OS/OEM dialogs match expected rule and priority", () => {
  const load = (name) => JSON.parse(fs.readFileSync(path.join(QUIRKS_DIR, name), "utf8"));
  const ios = load("ios-17-26.json");
  const xiaomi = load("android-xiaomi-hyperos.json");
  const oppoVivo = load("android-oppo-vivo.json");
  const harmony = load("harmonyos-next.json");

  // 1. iOS English ATT must match ios-app-tracking FIRST and deny tracking (not Allow!)
  const iosAttEn = matchPopup(ios, {
    packageName: "com.apple.springboard",
    title: 'Allow "DemoApp" to track your activity across other companies\' apps and websites?',
    buttons: ["Ask App Not to Track", "Allow"],
  });
  assert.deepEqual(iosAttEn, {
    matcherId: "ios-app-tracking",
    action: "tap_button",
    button: "Ask App Not to Track",
  });

  // 2. iOS Chinese ATT must match ios-app-tracking FIRST
  const iosAttZh = matchPopup(ios, {
    packageName: "com.apple.springboard",
    title: "允许“演示App”跟踪您在其他公司的 App 和网站上的活动吗？",
    buttons: ["要求 App 不跟踪", "允许"],
  });
  assert.equal(iosAttZh?.matcherId, "ios-app-tracking");
  assert.equal(iosAttZh?.button, "要求 App 不跟踪");

  // 3. iOS system notification prompt on SpringBoard
  const iosNotif = matchPopup(ios, {
    packageName: "com.apple.springboard",
    title: '"DemoApp" Would Like to Send You Notifications',
    buttons: ["Don't Allow", "Allow"],
  });
  assert.equal(iosNotif?.matcherId, "ios-system-permission");
  assert.equal(iosNotif?.button, "Allow");

  // 4. Xiaomi full-width AND half-width USB 调试（安全设置）
  for (const title of ["请开启 USB 调试（安全设置）", "USB调试(安全设置) 未开启"]) {
    const hit = matchPopup(xiaomi, {
      packageName: "com.miui.securitycenter",
      title,
      buttons: ["确定"],
    });
    assert.equal(hit?.action, "warn_manual", `Failed to match "${title}"`);
  }

  // 5. Global POCO / Xiaomi GMS Android 14 notification permission
  const gmsNotif = matchPopup(xiaomi, {
    packageName: "com.google.android.permissioncontroller",
    title: "Allow DemoApp to send you notifications?",
    buttons: ["Allow", "Don't allow"],
  });
  assert.equal(gmsNotif?.action, "tap_button");
  assert.equal(gmsNotif?.button, "Allow");

  // 6. ColorOS runtime permission button
  const colorOs = matchPopup(oppoVivo, {
    packageName: "com.oplus.securitypermission",
    title: "允许“演示App”获取位置信息吗？",
    buttons: ["使用应用时允许", "拒绝"],
  });
  assert.equal(colorOs?.action, "tap_button");
  assert.equal(colorOs?.button, "使用应用时允许");

  // 7. HarmonyOS NEXT runtime permission & clipboard
  const hmPerm = matchPopup(harmony, {
    packageName: "com.ohos.permissionmanager",
    title: "是否允许“演示App”访问您的位置信息？",
    buttons: ["仅本次允许", "禁止"],
  });
  assert.equal(hmPerm?.action, "tap_button");
  assert.equal(hmPerm?.button, "仅本次允许");

  // 8. Samsung One UI Auto Blocker (warn_manual) & runtime permission
  const samsung = load("android-samsung-oneui.json");
  const samAutoBlock = matchPopup(samsung, {
    packageName: "com.samsung.android.packageinstaller",
    title: "Blocked by Auto Blocker — app from unauthorized source",
    buttons: ["OK"],
  });
  assert.equal(samAutoBlock?.matcherId, "samsung-auto-blocker-warn");
  assert.equal(samAutoBlock?.action, "warn_manual");

  // 9. Google Pixel / AOSP Play Protect sideload install
  const pixel = load("android-google-pixel-aosp.json");
  const playProtect = matchPopup(pixel, {
    packageName: "com.android.vending",
    title: "Unsafe app blocked by Play Protect",
    buttons: ["Install anyway", "Got it"],
  });
  assert.equal(playProtect?.matcherId, "aosp-play-protect-install");
  assert.equal(playProtect?.action, "tap_button");
  assert.equal(playProtect?.button, "Install anyway");

  // 10. Transsion HiOS / XOS Hiber freeze warning (warn_manual)
  const transsion = load("android-transsion-hios.json");
  const hiberWarn = matchPopup(transsion, {
    packageName: "com.transsion.phonemaster",
    title: "App Freezer (Hiber) detected high background battery usage",
    buttons: ["Freeze", "Cancel"],
  });
  assert.equal(hiberWarn?.matcherId, "transsion-hiber-freeze-warn");
  assert.equal(hiberWarn?.action, "warn_manual");
});

test("registry.json indexes all 8 rom-quirks and 10 studio-panels with exact SHA-256 digests", () => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "registry.json"), "utf8"));
  const quirksEntries = registry.plugins.filter((p) => p.category === "rom-quirks");
  const panelEntries = registry.plugins.filter((p) => p.category === "studio-panel");
  assert.equal(quirksEntries.length, 8);
  assert.equal(panelEntries.length, 10);

  for (const entry of quirksEntries) {
    const filePath = path.join(ROOT, entry.repoPath);
    assert.ok(fs.existsSync(filePath), `registry.json missing rom-quirks file: ${entry.repoPath}`);
    const actualHash = crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
    assert.equal(entry.sha256, actualHash, `registry.json SHA-256 mismatch for ${entry.id}`);
  }
  for (const entry of panelEntries) {
    const manifestPath = path.join(ROOT, entry.repoPath, "plugin.json");
    assert.ok(fs.existsSync(manifestPath), `registry.json missing plugin manifest: ${entry.repoPath}`);
    const actualHash = crypto.createHash("sha256").update(fs.readFileSync(manifestPath)).digest("hex");
    assert.equal(entry.sha256, actualHash, `registry.json SHA-256 mismatch for ${entry.id}`);
  }
});
