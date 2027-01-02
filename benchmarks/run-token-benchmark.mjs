#!/usr/bin/env node
/**
 * AeroTest Reproducible Token Efficiency Benchmark Runner
 * Zero external dependencies · Node.js >= 22
 *
 * Modes:
 *   1. Fixture mode (default): Deterministic structural measurements on 3 built-in
 *      multi-screen mobile UI scenarios comparing:
 *        - AeroTest #E1 Compact UI Tree (snapshotId + interactive refs)
 *        - Raw Android/iOS Full XML Hierarchy Dump
 *        - Pure-Vision Screenshot Approach (720p / 1080p OpenAI & Claude formulas
 *          + standard VLM 1,100-1,600 tokens/frame band & 10-step journey cost)
 *   2. Live mode (--live <serverUrl> --serial <serial> [--token <jwt>]):
 *      Queries a live AeroTest server to measure actual bytes & token estimates
 *      from the operator's physical device.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_JOURNEY_STEPS = 10;
const CHARS_PER_TOKEN = 4;
const STANDARD_VLM_BAND = Object.freeze({
  minTokensPerFrame: 1100,
  maxTokensPerFrame: 1600,
  midpointTokensPerFrame: 1350,
});

function round2(n) {
  return Math.round(n * 100) / 100;
}

export function estimateTextTokens(text) {
  return Math.ceil(String(text).length / CHARS_PER_TOKEN);
}

export function utf8Bytes(text) {
  return Buffer.byteLength(String(text), "utf8");
}

/**
 * OpenAI GPT-4o / GPT-4.1 high-detail vision token formula:
 * 1) Fit inside 2048x2048 maintaining aspect ratio.
 * 2) Scale so shortest side <= 768px maintaining aspect ratio.
 * 3) Count 512x512 tiles: 85 + 170 * (ceil(w/512) * ceil(h/512)).
 */
export function estimateOpenAiHighDetailTokens(width, height) {
  const w0 = Math.max(1, Number(width) || 1080);
  const h0 = Math.max(1, Number(height) || 2400);

  const scaleFit2048 = Math.min(1, 2048 / Math.max(w0, h0));
  const w1 = w0 * scaleFit2048;
  const h1 = h0 * scaleFit2048;

  const shortSide = Math.min(w1, h1);
  const scaleShort768 = shortSide > 768 ? 768 / shortSide : 1;
  const w2 = Math.round(w1 * scaleShort768);
  const h2 = Math.round(h1 * scaleShort768);

  const tilesX = Math.ceil(w2 / 512);
  const tilesY = Math.ceil(h2 / 512);
  const tiles = tilesX * tilesY;
  const tokens = 85 + 170 * tiles;

  return {
    sourceResolution: `${w0}x${h0}`,
    scaledResolution: `${w2}x${h2}`,
    tilesX,
    tilesY,
    tiles,
    tokens,
    formula: "85 + 170 * tiles",
  };
}

/**
 * Anthropic Claude Vision token estimate:
 * Resize so long edge <= 1568px, then ceil((w * h) / 750).
 */
export function estimateClaudeVisionTokens(width, height) {
  const w0 = Math.max(1, Number(width) || 1080);
  const h0 = Math.max(1, Number(height) || 2400);

  const scale = Math.min(1, 1568 / Math.max(w0, h0));
  const w1 = Math.round(w0 * scale);
  const h1 = Math.round(h0 * scale);
  const tokens = Math.ceil((w1 * h1) / 750);

  return {
    sourceResolution: `${w0}x${h0}`,
    scaledResolution: `${w1}x${h1}`,
    tokens,
    formula: "ceil((w * h) / 750)",
  };
}

function xmlEscape(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtBounds(b) {
  return `[${b[0]},${b[1]}][${b[2]},${b[3]}]`;
}

function makeNode(opts) {
  return {
    cls: opts.cls || "android.view.ViewGroup",
    pkg: opts.pkg || "com.example.app",
    id: opts.id || "",
    text: opts.text || "",
    desc: opts.desc || "",
    bounds: opts.bounds || [0, 0, 1080, 2400],
    clickable: Boolean(opts.clickable),
    editable: Boolean(opts.editable),
    scrollable: Boolean(opts.scrollable),
    checkable: Boolean(opts.checkable),
    checked: Boolean(opts.checked),
    enabled: opts.enabled !== false,
    focusable: Boolean(opts.focusable || opts.clickable || opts.editable),
    selected: Boolean(opts.selected),
    children: opts.children || [],
  };
}

function wrapContainer(pkg, cls, bounds, children, id = "") {
  return makeNode({ pkg, cls, id, bounds, children });
}

function decorativeSpacer(pkg, bounds, id = "") {
  return makeNode({ pkg, cls: "android.view.View", id, bounds });
}

function decorativeImage(pkg, bounds, id = "") {
  return makeNode({ pkg, cls: "android.widget.ImageView", id, bounds });
}

function staticLabel(pkg, text, bounds, id = "") {
  return makeNode({ pkg, cls: "android.widget.TextView", id, text, bounds });
}

function interactiveControl(pkg, opts) {
  return makeNode({
    pkg,
    cls: opts.cls || "android.widget.TextView",
    id: opts.id || "",
    text: opts.text || "",
    desc: opts.desc || "",
    bounds: opts.bounds,
    clickable: opts.clickable !== undefined ? opts.clickable : true,
    editable: Boolean(opts.editable),
    scrollable: Boolean(opts.scrollable),
    checkable: Boolean(opts.checkable),
    checked: Boolean(opts.checked),
    selected: Boolean(opts.selected),
    children: opts.children || [],
  });
}

function systemChromeNodes(width, height) {
  return [
    wrapContainer("com.android.systemui", "android.widget.FrameLayout", [0, 0, width, 96], [
      wrapContainer("com.android.systemui", "android.widget.LinearLayout", [0, 0, width, 96], [
        staticLabel("com.android.systemui", "10:24", [32, 24, 140, 72], "com.android.systemui:id/clock"),
        decorativeImage("com.android.systemui", [width - 180, 28, width - 140, 68], "com.android.systemui:id/wifi_signal"),
        decorativeImage("com.android.systemui", [width - 132, 28, width - 92, 68], "com.android.systemui:id/mobile_signal"),
        staticLabel("com.android.systemui", "84%", [width - 88, 24, width - 20, 72], "com.android.systemui:id/battery"),
      ], "com.android.systemui:id/status_bar_contents"),
    ], "com.android.systemui:id/status_bar_container"),
    wrapContainer("com.android.systemui", "android.widget.FrameLayout", [0, height - 48, width, height], [
      decorativeSpacer("com.android.systemui", [Math.round(width * 0.35), height - 24, Math.round(width * 0.65), height - 14], "com.android.systemui:id/home_handle"),
    ], "com.android.systemui:id/navigation_bar_frame"),
  ];
}

function renderXmlNode(node, index, depth) {
  const indent = "  ".repeat(depth);
  const attrs = [
    `index="${index}"`,
    `text="${xmlEscape(node.text)}"`,
    `resource-id="${xmlEscape(node.id)}"`,
    `class="${xmlEscape(node.cls)}"`,
    `package="${xmlEscape(node.pkg)}"`,
    `content-desc="${xmlEscape(node.desc)}"`,
    `checkable="${node.checkable}"`,
    `checked="${node.checked}"`,
    `clickable="${node.clickable}"`,
    `enabled="${node.enabled}"`,
    `focusable="${node.focusable}"`,
    `focused="false"`,
    `scrollable="${node.scrollable}"`,
    `long-clickable="false"`,
    `password="false"`,
    `selected="${node.selected}"`,
    `bounds="${fmtBounds(node.bounds)}"`,
  ].join(" ");

  if (!node.children || node.children.length === 0) {
    return `${indent}<node ${attrs} />`;
  }
  const childXml = node.children.map((c, idx) => renderXmlNode(c, idx, depth + 1)).join("\n");
  return `${indent}<node ${attrs}>\n${childXml}\n${indent}</node>`;
}

function buildRootXmlNodes(screen) {
  return [
    wrapContainer(screen.pkg, "android.widget.FrameLayout", [0, 0, screen.width, screen.height], [
      wrapContainer(screen.pkg, "android.widget.LinearLayout", [0, 0, screen.width, screen.height], [
        wrapContainer(screen.pkg, "android.widget.FrameLayout", [0, 96, screen.width, screen.height - 48], [
          wrapContainer(screen.pkg, "androidx.coordinatorlayout.widget.CoordinatorLayout", [0, 96, screen.width, screen.height - 48], screen.nodes, `${screen.pkg}:id/coordinator_root`),
        ], "android:id/content"),
      ], `${screen.pkg}:id/action_bar_root`),
    ]),
    ...systemChromeNodes(screen.width, screen.height),
  ];
}

function serializeRawXml(screen) {
  const rootChildren = buildRootXmlNodes(screen);
  const body = rootChildren.map((n, i) => renderXmlNode(n, i, 1)).join("\n");
  return {
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<hierarchy rotation="0">\n${body}\n</hierarchy>`,
    nodeCount: countXmlNodes(rootChildren),
  };
}

function countXmlNodes(nodes) {
  let count = 0;
  for (const n of nodes) {
    count += 1;
    if (n.children && n.children.length > 0) {
      count += countXmlNodes(n.children);
    }
  }
  return count;
}

function shortClassName(cls) {
  const parts = String(cls || "").split(".");
  return parts[parts.length - 1] || "View";
}

function shortResourceId(id) {
  if (!id) return "";
  const idx = id.indexOf(":id/");
  return idx >= 0 ? id.slice(idx + 4) : id;
}

/**
 * Extracts AeroTest's compact #E1..#En agent payload directly from the same screen tree.
 * Only visible interactive controls (clickable / editable / scrollable / checkable) are
 * indexed, paired with a deterministic snap_<16hex> snapshotId for stale-page protection.
 */
function buildCompactE1Payload(screen) {
  const elements = [];

  function walk(node) {
    const isInteractive = node.clickable || node.editable || node.scrollable || node.checkable;
    if (isInteractive && node.enabled) {
      const [l, t, r, b] = node.bounds;
      const cx = Math.round((l + r) / 2);
      const cy = Math.round((t + b) / 2);
      const actions = [];
      if (node.clickable) actions.push("tap");
      if (node.editable) actions.push("input");
      if (node.scrollable) actions.push("scroll");
      if (node.checkable) actions.push(node.checked ? "checked" : "unchecked");

      const item = {
        ref: `#E${elements.length + 1}`,
        cls: shortClassName(node.cls),
        act: actions,
        xy: [cx, cy],
      };
      if (node.text) item.text = node.text;
      if (node.desc) item.desc = node.desc;
      const sid = shortResourceId(node.id);
      if (sid) item.id = sid;
      elements.push(item);
    }
    if (node.children) {
      for (const child of node.children) walk(child);
    }
  }

  for (const node of screen.nodes) walk(node);

  const digest = crypto
    .createHash("sha256")
    .update(JSON.stringify({ pkg: screen.pkg, activity: screen.activity, elements }))
    .digest("hex")
    .slice(0, 16);

  return {
    snapshotId: `snap_${digest}`,
    screen: `${screen.width}x${screen.height}`,
    pkg: screen.pkg,
    activity: screen.activity,
    elements,
  };
}

function buildBuiltinScenarios() {
  // 1. E-Commerce Checkout (3 screens, 1080x2400)
  const ecomPkg = "com.shopdemo.store";
  const ecommerceCheckout = {
    id: "ecommerce_checkout",
    name: "E-Commerce Product -> Cart -> Checkout",
    platform: "android",
    resolution: { width: 1080, height: 2400 },
    screens: [
      {
        name: "Product Detail",
        pkg: ecomPkg,
        activity: ".ui.ProductDetailActivity",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(ecomPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 1080, 224], [
            interactiveControl(ecomPkg, { cls: "android.widget.ImageButton", id: `${ecomPkg}:id/btn_back`, desc: "Navigate back", bounds: [16, 112, 128, 208] }),
            staticLabel(ecomPkg, "Product Details", [144, 132, 720, 192], `${ecomPkg}:id/toolbar_title`),
            interactiveControl(ecomPkg, { cls: "android.widget.ImageButton", id: `${ecomPkg}:id/btn_share`, desc: "Share item", bounds: [820, 112, 932, 208] }),
            interactiveControl(ecomPkg, { cls: "android.widget.ImageButton", id: `${ecomPkg}:id/btn_cart_top`, desc: "Cart (2)", bounds: [948, 112, 1060, 208] }),
          ], `${ecomPkg}:id/detail_toolbar`),
          wrapContainer(ecomPkg, "androidx.core.widget.NestedScrollView", [0, 224, 1080, 2180], [
            wrapContainer(ecomPkg, "android.widget.LinearLayout", [0, 224, 1080, 2180], [
              wrapContainer(ecomPkg, "androidx.viewpager2.widget.ViewPager2", [0, 224, 1080, 1060], [
                decorativeImage(ecomPkg, [0, 224, 1080, 1060], `${ecomPkg}:id/hero_image_0`),
                wrapContainer(ecomPkg, "android.widget.LinearLayout", [450, 1004, 630, 1036], [
                  decorativeSpacer(ecomPkg, [460, 1012, 484, 1028]),
                  decorativeSpacer(ecomPkg, [496, 1012, 512, 1028]),
                  decorativeSpacer(ecomPkg, [524, 1012, 540, 1028]),
                  decorativeSpacer(ecomPkg, [552, 1012, 568, 1028]),
                ], `${ecomPkg}:id/carousel_dots`),
              ], `${ecomPkg}:id/media_pager`),
              wrapContainer(ecomPkg, "androidx.constraintlayout.widget.ConstraintLayout", [24, 1080, 1056, 1380], [
                staticLabel(ecomPkg, "$129.00", [36, 1096, 320, 1164], `${ecomPkg}:id/price_current`),
                staticLabel(ecomPkg, "$169.00", [336, 1114, 490, 1158], `${ecomPkg}:id/price_original`),
                staticLabel(ecomPkg, "Save 24%", [510, 1112, 690, 1158], `${ecomPkg}:id/badge_discount`),
                staticLabel(ecomPkg, "AeroBuds Pro 3 Wireless ANC Earbuds - Spatial Audio & 42h Battery", [36, 1180, 1040, 1296], `${ecomPkg}:id/product_title`),
                staticLabel(ecomPkg, "4.9 (2,418 reviews) · 12K+ sold", [36, 1308, 720, 1356], `${ecomPkg}:id/product_rating`),
              ], `${ecomPkg}:id/price_card`),
              decorativeSpacer(ecomPkg, [0, 1392, 1080, 1412]),
              wrapContainer(ecomPkg, "android.widget.LinearLayout", [24, 1424, 1056, 1548], [
                decorativeImage(ecomPkg, [36, 1456, 92, 1512], `${ecomPkg}:id/ic_coupon`),
                staticLabel(ecomPkg, "$15 off orders over $99", [112, 1458, 760, 1512], `${ecomPkg}:id/coupon_label`),
                interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/btn_claim_coupon`, text: "Claim", bounds: [820, 1444, 1032, 1528] }),
              ], `${ecomPkg}:id/coupon_strip`),
              decorativeSpacer(ecomPkg, [0, 1560, 1080, 1580]),
              wrapContainer(ecomPkg, "android.widget.LinearLayout", [24, 1592, 1056, 1896], [
                staticLabel(ecomPkg, "Color", [36, 1608, 220, 1652], `${ecomPkg}:id/sku_color_label`),
                wrapContainer(ecomPkg, "android.widget.LinearLayout", [36, 1664, 1044, 1748], [
                  interactiveControl(ecomPkg, { cls: "com.google.android.material.chip.Chip", id: `${ecomPkg}:id/sku_obsidian`, text: "Obsidian Black", selected: true, bounds: [36, 1668, 356, 1744] }),
                  interactiveControl(ecomPkg, { cls: "com.google.android.material.chip.Chip", id: `${ecomPkg}:id/sku_silver`, text: "Frost Silver", bounds: [376, 1668, 672, 1744] }),
                  interactiveControl(ecomPkg, { cls: "com.google.android.material.chip.Chip", id: `${ecomPkg}:id/sku_cobalt`, text: "Cobalt Blue", bounds: [692, 1668, 996, 1744] }),
                ], `${ecomPkg}:id/sku_color_row`),
                staticLabel(ecomPkg, "Edition", [36, 1764, 220, 1808], `${ecomPkg}:id/sku_edition_label`),
                wrapContainer(ecomPkg, "android.widget.LinearLayout", [36, 1816, 1044, 1892], [
                  interactiveControl(ecomPkg, { cls: "com.google.android.material.chip.Chip", id: `${ecomPkg}:id/ed_standard`, text: "Standard", selected: true, bounds: [36, 1818, 300, 1890] }),
                  interactiveControl(ecomPkg, { cls: "com.google.android.material.chip.Chip", id: `${ecomPkg}:id/ed_care`, text: "+2Y Care ($19)", bounds: [320, 1818, 680, 1890] }),
                ], `${ecomPkg}:id/sku_edition_row`),
              ], `${ecomPkg}:id/sku_section`),
              wrapContainer(ecomPkg, "android.widget.LinearLayout", [24, 1912, 1056, 2152], [
                decorativeImage(ecomPkg, [36, 1940, 88, 1992], `${ecomPkg}:id/ic_shipping`),
                staticLabel(ecomPkg, "Free Express Delivery · Arrives Tomorrow", [108, 1942, 920, 1990], `${ecomPkg}:id/shipping_info`),
                decorativeSpacer(ecomPkg, [36, 2020, 1044, 2022]),
                interactiveControl(ecomPkg, { cls: "android.widget.LinearLayout", id: `${ecomPkg}:id/row_reviews`, text: "View All 2,418 Customer Reviews", bounds: [36, 2040, 1044, 2132] }),
              ], `${ecomPkg}:id/fulfillment_card`),
            ], `${ecomPkg}:id/detail_scroll_content`),
          ], `${ecomPkg}:id/detail_scroll`),
          wrapContainer(ecomPkg, "android.widget.LinearLayout", [0, 2180, 1080, 2352], [
            interactiveControl(ecomPkg, { cls: "android.widget.LinearLayout", id: `${ecomPkg}:id/btn_store`, text: "Store", bounds: [16, 2196, 156, 2336] }),
            interactiveControl(ecomPkg, { cls: "android.widget.LinearLayout", id: `${ecomPkg}:id/btn_support`, text: "Chat", bounds: [168, 2196, 308, 2336] }),
            interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/btn_add_cart`, text: "Add to Cart", bounds: [332, 2204, 688, 2328] }),
            interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/btn_buy_now`, text: "Buy Now", bounds: [708, 2204, 1056, 2328] }),
          ], `${ecomPkg}:id/detail_bottom_bar`),
        ],
      },
      {
        name: "Shopping Cart",
        pkg: ecomPkg,
        activity: ".ui.CartActivity",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(ecomPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 1080, 224], [
            interactiveControl(ecomPkg, { cls: "android.widget.ImageButton", id: `${ecomPkg}:id/btn_back`, desc: "Back", bounds: [16, 112, 128, 208] }),
            staticLabel(ecomPkg, "Shopping Cart (3)", [148, 132, 680, 192], `${ecomPkg}:id/cart_title`),
            interactiveControl(ecomPkg, { cls: "android.widget.TextView", id: `${ecomPkg}:id/btn_edit_cart`, text: "Edit", bounds: [924, 128, 1056, 196] }),
          ], `${ecomPkg}:id/cart_toolbar`),
          wrapContainer(ecomPkg, "androidx.recyclerview.widget.RecyclerView", [0, 224, 1080, 2120], [
            ...[
              { idx: 0, title: "AeroBuds Pro 3 Wireless ANC Earbuds", sku: "Obsidian Black · Standard", price: "$129.00", qty: "1", y: 248 },
              { idx: 1, title: "USB-C 100W Braided Fast Charge Cable (2m)", sku: "Space Gray", price: "$18.50", qty: "2", y: 620 },
              { idx: 2, title: "Magnetic Desktop Phone Stand Aluminum", sku: "Matte Silver", price: "$29.00", qty: "1", y: 992 },
            ].map((item) =>
              wrapContainer(ecomPkg, "androidx.cardview.widget.CardView", [24, item.y, 1056, item.y + 340], [
                wrapContainer(ecomPkg, "androidx.constraintlayout.widget.ConstraintLayout", [24, item.y, 1056, item.y + 340], [
                  interactiveControl(ecomPkg, { cls: "android.widget.CheckBox", id: `${ecomPkg}:id/cart_item_check_${item.idx}`, checkable: true, checked: true, desc: `Select ${item.title}`, bounds: [44, item.y + 120, 116, item.y + 192] }),
                  decorativeImage(ecomPkg, [132, item.y + 40, 356, item.y + 264], `${ecomPkg}:id/cart_item_img_${item.idx}`),
                  staticLabel(ecomPkg, item.title, [380, item.y + 44, 1028, item.y + 120], `${ecomPkg}:id/cart_item_title_${item.idx}`),
                  staticLabel(ecomPkg, item.sku, [380, item.y + 128, 920, item.y + 176], `${ecomPkg}:id/cart_item_sku_${item.idx}`),
                  staticLabel(ecomPkg, item.price, [380, item.y + 236, 620, 296], `${ecomPkg}:id/cart_item_price_${item.idx}`),
                  wrapContainer(ecomPkg, "android.widget.LinearLayout", [740, item.y + 228, 1028, item.y + 304], [
                    interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/qty_minus_${item.idx}`, text: "-", bounds: [740, item.y + 228, 824, item.y + 304] }),
                    staticLabel(ecomPkg, item.qty, [824, item.y + 240, 944, item.y + 292], `${ecomPkg}:id/qty_val_${item.idx}`),
                    interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/qty_plus_${item.idx}`, text: "+", bounds: [944, item.y + 228, 1028, item.y + 304] }),
                  ], `${ecomPkg}:id/qty_stepper_${item.idx}`),
                ]),
              ], `${ecomPkg}:id/cart_card_${item.idx}`)
            ),
          ], `${ecomPkg}:id/cart_recycler`),
          wrapContainer(ecomPkg, "android.widget.LinearLayout", [0, 2120, 1080, 2352], [
            interactiveControl(ecomPkg, { cls: "android.widget.CheckBox", id: `${ecomPkg}:id/cb_select_all`, text: "All", checkable: true, checked: true, bounds: [32, 2180, 200, 2272] }),
            wrapContainer(ecomPkg, "android.widget.LinearLayout", [220, 2168, 690, 2300], [
              staticLabel(ecomPkg, "Total: $195.00", [220, 2172, 680, 2236], `${ecomPkg}:id/cart_total_price`),
              staticLabel(ecomPkg, "Coupon -$15.00 applied", [220, 2244, 680, 2292], `${ecomPkg}:id/cart_discount_hint`),
            ]),
            interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/btn_checkout`, text: "Checkout (3)", bounds: [712, 2168, 1056, 2304] }),
          ], `${ecomPkg}:id/cart_footer`),
        ],
      },
      {
        name: "Checkout Confirmation",
        pkg: ecomPkg,
        activity: ".ui.CheckoutActivity",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(ecomPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 1080, 224], [
            interactiveControl(ecomPkg, { cls: "android.widget.ImageButton", id: `${ecomPkg}:id/btn_back`, desc: "Back", bounds: [16, 112, 128, 208] }),
            staticLabel(ecomPkg, "Confirm Order", [148, 132, 720, 192], `${ecomPkg}:id/checkout_title`),
          ], `${ecomPkg}:id/checkout_toolbar`),
          wrapContainer(ecomPkg, "androidx.core.widget.NestedScrollView", [0, 224, 1080, 2140], [
            wrapContainer(ecomPkg, "android.widget.LinearLayout", [0, 224, 1080, 2140], [
              interactiveControl(ecomPkg, { cls: "androidx.cardview.widget.CardView", id: `${ecomPkg}:id/card_address`, text: "Alex Chen · +1 (415) 555-0192 · 742 Market St, San Francisco", bounds: [24, 248, 1056, 468] }),
              wrapContainer(ecomPkg, "androidx.cardview.widget.CardView", [24, 492, 1056, 760], [
                staticLabel(ecomPkg, "Order Summary · 3 Items", [48, 520, 620, 572], `${ecomPkg}:id/summary_header`),
                staticLabel(ecomPkg, "Items Subtotal: $195.00", [48, 592, 620, 640], `${ecomPkg}:id/summary_subtotal`),
                staticLabel(ecomPkg, "Express Shipping: Free", [48, 652, 620, 700], `${ecomPkg}:id/summary_shipping`),
                interactiveControl(ecomPkg, { cls: "android.widget.LinearLayout", id: `${ecomPkg}:id/row_coupon_select`, text: "Promo Coupon (-$15.00)", bounds: [48, 708, 1032, 756] }),
              ], `${ecomPkg}:id/summary_card`),
              wrapContainer(ecomPkg, "androidx.cardview.widget.CardView", [24, 784, 1056, 1280], [
                staticLabel(ecomPkg, "Payment Method", [48, 808, 480, 860], `${ecomPkg}:id/payment_header`),
                interactiveControl(ecomPkg, { cls: "android.widget.RadioButton", id: `${ecomPkg}:id/pay_card`, text: "Visa •••• 4242", checkable: true, checked: true, bounds: [48, 880, 1032, 988] }),
                decorativeSpacer(ecomPkg, [48, 996, 1032, 998]),
                interactiveControl(ecomPkg, { cls: "android.widget.RadioButton", id: `${ecomPkg}:id/pay_wallet`, text: "Digital Wallet Pay", checkable: true, checked: false, bounds: [48, 1012, 1032, 1120] }),
                decorativeSpacer(ecomPkg, [48, 1128, 1032, 1130]),
                interactiveControl(ecomPkg, { cls: "android.widget.RadioButton", id: `${ecomPkg}:id/pay_cod`, text: "Corporate Invoice", checkable: true, checked: false, bounds: [48, 1144, 1032, 1252] }),
              ], `${ecomPkg}:id/payment_card`),
              wrapContainer(ecomPkg, "androidx.cardview.widget.CardView", [24, 1304, 1056, 1520], [
                staticLabel(ecomPkg, "Order Note", [48, 1328, 360, 1372], `${ecomPkg}:id/note_label`),
                interactiveControl(ecomPkg, { cls: "android.widget.EditText", id: `${ecomPkg}:id/input_order_note`, text: "", desc: "Add delivery instructions", editable: true, bounds: [48, 1384, 1032, 1492] }),
              ], `${ecomPkg}:id/note_card`),
            ]),
          ], `${ecomPkg}:id/checkout_scroll`),
          wrapContainer(ecomPkg, "android.widget.LinearLayout", [0, 2140, 1080, 2352], [
            staticLabel(ecomPkg, "Payable: $180.00", [40, 2208, 520, 2280], `${ecomPkg}:id/checkout_payable`),
            interactiveControl(ecomPkg, { cls: "android.widget.Button", id: `${ecomPkg}:id/btn_place_order`, text: "Place Order", bounds: [560, 2176, 1056, 2312] }),
          ], `${ecomPkg}:id/checkout_footer`),
        ],
      },
    ],
  };

  // 2. Social Feed Scroll (3 screens, 1080x2400)
  const socPkg = "com.socialdemo.feed";
  const socialFeedScroll = {
    id: "social_feed_scroll",
    name: "Social Feed Discovery -> Post -> Comments",
    platform: "android",
    resolution: { width: 1080, height: 2400 },
    screens: [
      {
        name: "Home Feed",
        pkg: socPkg,
        activity: ".ui.MainFeedActivity",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(socPkg, "android.widget.LinearLayout", [0, 96, 1080, 224], [
            interactiveControl(socPkg, { cls: "android.widget.TextView", id: `${socPkg}:id/tab_following`, text: "Following", bounds: [210, 120, 420, 200] }),
            interactiveControl(socPkg, { cls: "android.widget.TextView", id: `${socPkg}:id/tab_foryou`, text: "For You", selected: true, bounds: [440, 120, 640, 200] }),
            interactiveControl(socPkg, { cls: "android.widget.TextView", id: `${socPkg}:id/tab_nearby`, text: "Nearby", bounds: [660, 120, 860, 200] }),
            interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_search`, desc: "Search", bounds: [940, 112, 1052, 208] }),
          ], `${socPkg}:id/top_tab_bar`),
          wrapContainer(socPkg, "androidx.recyclerview.widget.RecyclerView", [0, 224, 1080, 444], [
            ...["Maya", "Liam", "Nora", "Kenji", "Sofia"].map((name, idx) =>
              wrapContainer(socPkg, "android.widget.LinearLayout", [24 + idx * 204, 236, 212 + idx * 204, 432], [
                decorativeImage(socPkg, [44 + idx * 204, 244, 192 + idx * 204, 384], `${socPkg}:id/story_ring_${idx}`),
                interactiveControl(socPkg, { cls: "android.widget.TextView", id: `${socPkg}:id/story_user_${idx}`, text: name, bounds: [44 + idx * 204, 388, 192 + idx * 204, 428] }),
              ])
            ),
          ], `${socPkg}:id/story_tray`),
          wrapContainer(socPkg, "androidx.recyclerview.widget.RecyclerView", [0, 444, 1080, 2176], [
            ...[
              { idx: 0, author: "@design_lin", caption: "Testing 60fps real-device frame pacing on OLED displays #mobiledev", likes: "1.4K", comments: "86", y: 456 },
              { idx: 1, author: "@qa_bench", caption: "Weekend hike above the cloud line — shot on Pocket Cam", likes: "892", comments: "41", y: 1320 },
            ].map((post) =>
              wrapContainer(socPkg, "androidx.cardview.widget.CardView", [0, post.y, 1080, post.y + 840], [
                wrapContainer(socPkg, "android.widget.LinearLayout", [0, post.y, 1080, post.y + 840], [
                  wrapContainer(socPkg, "android.widget.LinearLayout", [24, post.y + 16, 1056, post.y + 116], [
                    decorativeImage(socPkg, [24, post.y + 24, 108, post.y + 108], `${socPkg}:id/post_avatar_${post.idx}`),
                    staticLabel(socPkg, post.author, [128, post.y + 38, 640, post.y + 92], `${socPkg}:id/post_author_${post.idx}`),
                    interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_follow_${post.idx}`, text: "Follow", bounds: [824, post.y + 28, 1040, post.y + 104] }),
                  ]),
                  decorativeImage(socPkg, [0, post.y + 124, 1080, post.y + 624], `${socPkg}:id/post_media_${post.idx}`),
                  wrapContainer(socPkg, "android.widget.LinearLayout", [24, post.y + 636, 1056, post.y + 724], [
                    interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_like_${post.idx}`, text: post.likes, desc: "Like post", bounds: [24, post.y + 640, 220, post.y + 720] }),
                    interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_comment_${post.idx}`, text: post.comments, desc: "Open comments", bounds: [244, post.y + 640, 440, post.y + 720] }),
                    interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_share_${post.idx}`, desc: "Share post", bounds: [936, post.y + 640, 1044, post.y + 720] }),
                  ]),
                  staticLabel(socPkg, post.caption, [28, post.y + 732, 1052, post.y + 820], `${socPkg}:id/post_caption_${post.idx}`),
                ]),
              ], `${socPkg}:id/feed_card_${post.idx}`)
            ),
          ], `${socPkg}:id/feed_recycler`),
          wrapContainer(socPkg, "android.widget.LinearLayout", [0, 2176, 1080, 2352], [
            interactiveControl(socPkg, { cls: "android.widget.FrameLayout", id: `${socPkg}:id/nav_home`, text: "Home", selected: true, bounds: [0, 2180, 216, 2348] }),
            interactiveControl(socPkg, { cls: "android.widget.FrameLayout", id: `${socPkg}:id/nav_discover`, text: "Discover", bounds: [216, 2180, 432, 2348] }),
            interactiveControl(socPkg, { cls: "android.widget.FrameLayout", id: `${socPkg}:id/nav_create`, desc: "Create post", bounds: [432, 2180, 648, 2348] }),
            interactiveControl(socPkg, { cls: "android.widget.FrameLayout", id: `${socPkg}:id/nav_inbox`, text: "Inbox", bounds: [648, 2180, 864, 2348] }),
            interactiveControl(socPkg, { cls: "android.widget.FrameLayout", id: `${socPkg}:id/nav_profile`, text: "Profile", bounds: [864, 2180, 1080, 2348] }),
          ], `${socPkg}:id/bottom_nav`),
        ],
      },
      {
        name: "Post Detail",
        pkg: socPkg,
        activity: ".ui.PostDetailActivity",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(socPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 1080, 224], [
            interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_back`, desc: "Back", bounds: [16, 112, 128, 208] }),
            decorativeImage(socPkg, [144, 120, 224, 200], `${socPkg}:id/detail_avatar`),
            staticLabel(socPkg, "@design_lin", [244, 134, 680, 190], `${socPkg}:id/detail_author`),
            interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_follow_detail`, text: "Follow", bounds: [760, 120, 956, 200] }),
            interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_more`, desc: "More options", bounds: [968, 112, 1064, 208] }),
          ]),
          wrapContainer(socPkg, "androidx.core.widget.NestedScrollView", [0, 224, 1080, 2168], [
            wrapContainer(socPkg, "android.widget.LinearLayout", [0, 224, 1080, 2168], [
              decorativeImage(socPkg, [0, 224, 1080, 1280], `${socPkg}:id/post_hero_photo`),
              staticLabel(socPkg, "1 / 4", [940, 1210, 1052, 1260], `${socPkg}:id/media_counter`),
              staticLabel(socPkg, "Testing 60fps real-device frame pacing on OLED displays", [32, 1312, 1048, 1412], `${socPkg}:id/detail_headline`),
              staticLabel(socPkg, "Measured frame drops across 3 flagships while scrolling dense image feeds under weak 4G throttling. Full telemetry breakdown attached in thread.", [32, 1424, 1048, 1612], `${socPkg}:id/detail_body`),
              wrapContainer(socPkg, "android.widget.LinearLayout", [32, 1632, 1048, 1712], [
                interactiveControl(socPkg, { cls: "com.google.android.material.chip.Chip", id: `${socPkg}:id/tag_0`, text: "#mobiledev", bounds: [32, 1636, 290, 1708] }),
                interactiveControl(socPkg, { cls: "com.google.android.material.chip.Chip", id: `${socPkg}:id/tag_1`, text: "#performance", bounds: [310, 1636, 620, 1708] }),
                interactiveControl(socPkg, { cls: "com.google.android.material.chip.Chip", id: `${socPkg}:id/tag_2`, text: "#qa", bounds: [640, 1636, 780, 1708] }),
              ]),
              decorativeSpacer(socPkg, [32, 1740, 1048, 1742]),
              staticLabel(socPkg, "86 Comments", [32, 1768, 420, 1820], `${socPkg}:id/comment_count_label`),
            ]),
          ]),
          wrapContainer(socPkg, "android.widget.LinearLayout", [0, 2168, 1080, 2352], [
            interactiveControl(socPkg, { cls: "android.widget.EditText", id: `${socPkg}:id/input_quick_comment`, desc: "Add a comment...", editable: true, bounds: [24, 2196, 620, 2312] }),
            interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_detail_like`, text: "1.4K", desc: "Like", bounds: [640, 2196, 780, 2312] }),
            interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_detail_save`, text: "312", desc: "Bookmark", bounds: [792, 2196, 932, 2312] }),
            interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_detail_comments`, desc: "View comments", bounds: [948, 2196, 1056, 2312] }),
          ]),
        ],
      },
      {
        name: "Comments Sheet",
        pkg: socPkg,
        activity: ".ui.CommentSheetDialog",
        width: 1080,
        height: 2400,
        nodes: [
          wrapContainer(socPkg, "android.widget.LinearLayout", [0, 620, 1080, 2352], [
            wrapContainer(socPkg, "android.widget.LinearLayout", [0, 620, 1080, 744], [
              staticLabel(socPkg, "86 Comments", [40, 656, 460, 712], `${socPkg}:id/sheet_title`),
              interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_sort_comments`, text: "Top", bounds: [760, 644, 920, 720] }),
              interactiveControl(socPkg, { cls: "android.widget.ImageButton", id: `${socPkg}:id/btn_close_sheet`, desc: "Close comments", bounds: [956, 640, 1056, 728] }),
            ]),
            decorativeSpacer(socPkg, [0, 744, 1080, 746]),
            wrapContainer(socPkg, "androidx.recyclerview.widget.RecyclerView", [0, 748, 1080, 2168], [
              ...[
                { idx: 0, user: "alex_m", body: "Did you disable thermal throttling during the 30-min soak?", likes: "42", y: 764 },
                { idx: 1, user: "yuki_t", body: "Super clear breakdown! The 99th percentile spike matches what we saw on Android 15.", likes: "29", y: 1036 },
                { idx: 2, user: "dev_raj", body: "Would love to see the same run on HarmonyOS NEXT devices.", likes: "18", y: 1308 },
                { idx: 3, user: "claire_w", body: "Thanks for sharing the exact reproduction command.", likes: "9", y: 1580 },
              ].map((c) =>
                wrapContainer(socPkg, "androidx.constraintlayout.widget.ConstraintLayout", [24, c.y, 1056, c.y + 252], [
                  decorativeImage(socPkg, [24, c.y + 16, 104, c.y + 96], `${socPkg}:id/c_avatar_${c.idx}`),
                  staticLabel(socPkg, c.user, [128, c.y + 16, 520, c.y + 60], `${socPkg}:id/c_user_${c.idx}`),
                  staticLabel(socPkg, c.body, [128, c.y + 68, 920, c.y + 172], `${socPkg}:id/c_body_${c.idx}`),
                  interactiveControl(socPkg, { cls: "android.widget.TextView", id: `${socPkg}:id/c_reply_${c.idx}`, text: "Reply", bounds: [128, c.y + 180, 260, c.y + 232] }),
                  interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/c_like_${c.idx}`, text: c.likes, desc: `Like comment by ${c.user}`, bounds: [936, c.y + 44, 1044, c.y + 132] }),
                ])
              ),
            ], `${socPkg}:id/comments_recycler`),
            wrapContainer(socPkg, "android.widget.LinearLayout", [0, 2168, 1080, 2352], [
              interactiveControl(socPkg, { cls: "android.widget.EditText", id: `${socPkg}:id/input_comment_sheet`, desc: "Write a reply...", editable: true, bounds: [24, 2196, 860, 2316] }),
              interactiveControl(socPkg, { cls: "android.widget.Button", id: `${socPkg}:id/btn_send_comment`, text: "Send", bounds: [880, 2196, 1056, 2316] }),
            ]),
          ], `${socPkg}:id/comment_bottom_sheet`),
        ],
      },
    ],
  };

  // 3. Settings & Permission Flow (3 screens, 720x1280)
  const setPkg = "com.appdemo.settings";
  const permPkg = "com.android.permissioncontroller";
  const settingsPermissionFlow = {
    id: "settings_permission_flow",
    name: "App Settings -> Privacy -> OS Permission Dialog",
    platform: "android",
    resolution: { width: 720, height: 1280 },
    screens: [
      {
        name: "App Settings",
        pkg: setPkg,
        activity: ".SettingsActivity",
        width: 720,
        height: 1280,
        nodes: [
          wrapContainer(setPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 720, 184], [
            interactiveControl(setPkg, { cls: "android.widget.ImageButton", id: `${setPkg}:id/btn_back`, desc: "Back", bounds: [12, 104, 96, 176] }),
            staticLabel(setPkg, "Settings", [112, 116, 480, 164], `${setPkg}:id/settings_title`),
            interactiveControl(setPkg, { cls: "android.widget.ImageButton", id: `${setPkg}:id/btn_search_settings`, desc: "Search settings", bounds: [620, 104, 704, 176] }),
          ]),
          wrapContainer(setPkg, "androidx.recyclerview.widget.RecyclerView", [0, 184, 720, 1232], [
            ...[
              { id: "row_account", title: "Account & Security", sub: "Passkeys, 2FA, active sessions", toggle: false, y: 200 },
              { id: "row_notifications", title: "Push Notifications", sub: "Order alerts & mentions", toggle: true, checked: true, y: 312 },
              { id: "row_privacy", title: "Privacy & Permissions", sub: "Camera, location, mic access", toggle: false, y: 424 },
              { id: "row_appearance", title: "Dark Mode", sub: "Follow system theme", toggle: true, checked: false, y: 536 },
              { id: "row_language", title: "Language", sub: "English (US)", toggle: false, y: 648 },
              { id: "row_storage", title: "Storage & Cache", sub: "142 MB cached media", toggle: false, y: 760 },
              { id: "row_network", title: "Low-Data Mode", sub: "Compress previews on cellular", toggle: true, checked: false, y: 872 },
              { id: "row_about", title: "About App", sub: "Version 4.12.0 (Build 892)", toggle: false, y: 984 },
            ].map((row) =>
              wrapContainer(setPkg, "android.widget.LinearLayout", [0, row.y, 720, row.y + 104], [
                wrapContainer(setPkg, "android.widget.LinearLayout", [24, row.y + 12, 560, row.y + 92], [
                  staticLabel(setPkg, row.title, [24, row.y + 14, 540, row.y + 52], `${setPkg}:id/${row.id}_title`),
                  staticLabel(setPkg, row.sub, [24, row.y + 56, 540, row.y + 88], `${setPkg}:id/${row.id}_sub`),
                ]),
                row.toggle
                  ? interactiveControl(setPkg, { cls: "androidx.appcompat.widget.SwitchCompat", id: `${setPkg}:id/${row.id}_switch`, desc: row.title, checkable: true, checked: row.checked, bounds: [580, row.y + 24, 696, row.y + 80] })
                  : interactiveControl(setPkg, { cls: "android.widget.LinearLayout", id: `${setPkg}:id/${row.id}`, text: row.title, bounds: [0, row.y, 720, row.y + 104] }),
              ])
            ),
            interactiveControl(setPkg, { cls: "android.widget.Button", id: `${setPkg}:id/btn_sign_out`, text: "Sign Out", bounds: [32, 1112, 688, 1196] }),
          ], `${setPkg}:id/settings_list`),
        ],
      },
      {
        name: "Privacy & Permissions",
        pkg: setPkg,
        activity: ".PrivacyPermissionsActivity",
        width: 720,
        height: 1280,
        nodes: [
          wrapContainer(setPkg, "androidx.appcompat.widget.Toolbar", [0, 96, 720, 184], [
            interactiveControl(setPkg, { cls: "android.widget.ImageButton", id: `${setPkg}:id/btn_back`, desc: "Back", bounds: [12, 104, 96, 176] }),
            staticLabel(setPkg, "Privacy & Permissions", [112, 116, 620, 164], `${setPkg}:id/privacy_title`),
          ]),
          wrapContainer(setPkg, "androidx.recyclerview.widget.RecyclerView", [0, 184, 720, 1232], [
            ...[
              { id: "perm_camera", title: "Camera", state: "Not allowed", y: 204 },
              { id: "perm_mic", title: "Microphone", state: "While using", y: 332 },
              { id: "perm_location", title: "Location", state: "Not allowed", y: 460 },
              { id: "perm_photos", title: "Photos & Videos", state: "Selected photos", y: 588 },
              { id: "perm_contacts", title: "Contacts", state: "Not allowed", y: 716 },
              { id: "perm_bluetooth", title: "Nearby Devices", state: "Allowed", y: 844 },
            ].map((p) =>
              wrapContainer(setPkg, "android.widget.LinearLayout", [0, p.y, 720, p.y + 116], [
                decorativeImage(setPkg, [24, p.y + 32, 76, p.y + 84], `${setPkg}:id/ic_${p.id}`),
                staticLabel(setPkg, p.title, [96, p.y + 20, 480, p.y + 62], `${setPkg}:id/lbl_${p.id}`),
                staticLabel(setPkg, p.state, [96, p.y + 66, 480, p.y + 100], `${setPkg}:id/state_${p.id}`),
                interactiveControl(setPkg, { cls: "android.widget.Button", id: `${setPkg}:id/btn_manage_${p.id}`, text: "Manage", bounds: [548, p.y + 28, 696, p.y + 88] }),
              ])
            ),
            interactiveControl(setPkg, { cls: "android.widget.Button", id: `${setPkg}:id/btn_export_data`, text: "Download My Data", bounds: [32, 1004, 688, 1084] }),
            interactiveControl(setPkg, { cls: "android.widget.Button", id: `${setPkg}:id/btn_revoke_all`, text: "Revoke Optional Permissions", bounds: [32, 1104, 688, 1184] }),
          ], `${setPkg}:id/permissions_list`),
        ],
      },
      {
        name: "OS Permission Dialog",
        pkg: permPkg,
        activity: ".permission.ui.GrantPermissionsActivity",
        width: 720,
        height: 1280,
        nodes: [
          wrapContainer(permPkg, "android.widget.FrameLayout", [48, 360, 672, 960], [
            wrapContainer(permPkg, "android.widget.LinearLayout", [48, 360, 672, 960], [
              decorativeImage(permPkg, [324, 396, 396, 468], `${permPkg}:id/permission_icon`),
              staticLabel(permPkg, "Allow AppDemo to take pictures and record video?", [84, 488, 636, 584], `${permPkg}:id/permission_message`),
              decorativeSpacer(permPkg, [72, 600, 648, 602]),
              wrapContainer(permPkg, "android.widget.LinearLayout", [72, 616, 648, 932], [
                interactiveControl(permPkg, { cls: "android.widget.Button", id: `${permPkg}:id/permission_allow_foreground_only_button`, text: "While using the app", bounds: [72, 624, 648, 712] }),
                decorativeSpacer(permPkg, [72, 720, 648, 722]),
                interactiveControl(permPkg, { cls: "android.widget.Button", id: `${permPkg}:id/permission_allow_one_time_button`, text: "Only this time", bounds: [72, 732, 648, 820] }),
                decorativeSpacer(permPkg, [72, 828, 648, 830]),
                interactiveControl(permPkg, { cls: "android.widget.Button", id: `${permPkg}:id/permission_deny_button`, text: "Don't allow", bounds: [72, 840, 648, 928] }),
              ], `${permPkg}:id/grant_dialog_buttons`),
            ], `${permPkg}:id/grant_dialog`),
          ], `${permPkg}:id/grant_dialog_frame`),
        ],
      },
    ],
  };

  return [ecommerceCheckout, socialFeedScroll, settingsPermissionFlow];
}

function evaluateFixtureMode(journeySteps = DEFAULT_JOURNEY_STEPS) {
  const scenarios = buildBuiltinScenarios().map((scenario) => {
    const screenReports = scenario.screens.map((screen) => {
      const { xml, nodeCount } = serializeRawXml(screen);
      const compactObj = buildCompactE1Payload(screen);
      const compactJson = JSON.stringify(compactObj);

      const rawXmlBytes = utf8Bytes(xml);
      const rawXmlTokens = estimateTextTokens(xml);
      const compactE1Bytes = utf8Bytes(compactJson);
      const compactE1Tokens = estimateTextTokens(compactJson);

      const visionOpenAi = estimateOpenAiHighDetailTokens(screen.width, screen.height);
      const visionClaude = estimateClaudeVisionTokens(screen.width, screen.height);

      return {
        name: screen.name,
        activity: screen.activity,
        resolution: `${screen.width}x${screen.height}`,
        snapshotId: compactObj.snapshotId,
        xmlNodeCount: nodeCount,
        interactiveElementCount: compactObj.elements.length,
        compactE1: {
          bytes: compactE1Bytes,
          chars: compactJson.length,
          tokens: compactE1Tokens,
        },
        rawXml: {
          bytes: rawXmlBytes,
          chars: xml.length,
          tokens: rawXmlTokens,
        },
        vision: {
          openaiHighDetailTokens: visionOpenAi.tokens,
          openaiTiles: visionOpenAi.tiles,
          claudeVisionTokens: visionClaude.tokens,
          standardVlmMidpointTokens: STANDARD_VLM_BAND.midpointTokensPerFrame,
        },
        reductionVsRawXmlPct: round2((1 - compactE1Tokens / rawXmlTokens) * 100),
        reductionVsOpenAiVisionPct: round2((1 - compactE1Tokens / visionOpenAi.tokens) * 100),
      };
    });

    const n = screenReports.length;
    const avgCompactTokens = Math.round(screenReports.reduce((s, r) => s + r.compactE1.tokens, 0) / n);
    const avgCompactBytes = Math.round(screenReports.reduce((s, r) => s + r.compactE1.bytes, 0) / n);
    const avgRawXmlTokens = Math.round(screenReports.reduce((s, r) => s + r.rawXml.tokens, 0) / n);
    const avgRawXmlBytes = Math.round(screenReports.reduce((s, r) => s + r.rawXml.bytes, 0) / n);
    const avgOpenAiVisionTokens = Math.round(screenReports.reduce((s, r) => s + r.vision.openaiHighDetailTokens, 0) / n);
    const avgClaudeVisionTokens = Math.round(screenReports.reduce((s, r) => s + r.vision.claudeVisionTokens, 0) / n);

    const journeyCompactE1Tokens = avgCompactTokens * journeySteps;
    const journeyRawXmlTokens = avgRawXmlTokens * journeySteps;
    const journeyOpenAiVisionTokens = avgOpenAiVisionTokens * journeySteps;
    const journeyClaudeVisionTokens = avgClaudeVisionTokens * journeySteps;
    const journeyStandardVlmMinTokens = STANDARD_VLM_BAND.minTokensPerFrame * journeySteps;
    const journeyStandardVlmMaxTokens = STANDARD_VLM_BAND.maxTokensPerFrame * journeySteps;

    return {
      id: scenario.id,
      name: scenario.name,
      platform: scenario.platform,
      resolution: `${scenario.resolution.width}x${scenario.resolution.height}`,
      screenCount: n,
      screens: screenReports,
      averagesPerStep: {
        compactE1Bytes: avgCompactBytes,
        compactE1Tokens: avgCompactTokens,
        rawXmlBytes: avgRawXmlBytes,
        rawXmlTokens: avgRawXmlTokens,
        openaiVisionTokens: avgOpenAiVisionTokens,
        claudeVisionTokens: avgClaudeVisionTokens,
        standardVlmBandTokens: [STANDARD_VLM_BAND.minTokensPerFrame, STANDARD_VLM_BAND.maxTokensPerFrame],
        reductionVsRawXmlPct: round2((1 - avgCompactTokens / avgRawXmlTokens) * 100),
        reductionVsOpenAiVisionPct: round2((1 - avgCompactTokens / avgOpenAiVisionTokens) * 100),
      },
      journeyCost: {
        steps: journeySteps,
        compactE1Tokens: journeyCompactE1Tokens,
        rawXmlTokens: journeyRawXmlTokens,
        openaiVisionTokens: journeyOpenAiVisionTokens,
        claudeVisionTokens: journeyClaudeVisionTokens,
        standardVlmTokensRange: [journeyStandardVlmMinTokens, journeyStandardVlmMaxTokens],
        crystallizedYamlReplayTokens: 0,
      },
    };
  });

  const avgCompact = Math.round(scenarios.reduce((s, sc) => s + sc.averagesPerStep.compactE1Tokens, 0) / scenarios.length);
  const avgRawXml = Math.round(scenarios.reduce((s, sc) => s + sc.averagesPerStep.rawXmlTokens, 0) / scenarios.length);
  const avgOpenAi = Math.round(scenarios.reduce((s, sc) => s + sc.averagesPerStep.openaiVisionTokens, 0) / scenarios.length);
  const avgClaude = Math.round(scenarios.reduce((s, sc) => s + sc.averagesPerStep.claudeVisionTokens, 0) / scenarios.length);

  return {
    benchmark: "aerotest-token-efficiency",
    version: "1.5.14",
    mode: "fixture",
    measurementType: "deterministic-structural",
    disclaimer:
      "Deterministic UTF-8 byte & published formula calculations over open multi-screen mobile UI fixtures. Run with --live <serverUrl> --serial <SERIAL> to measure your own physical hardware.",
    generatedAt: new Date().toISOString(),
    methodology: {
      textTokenFormula: "ceil(chars / 4) for UTF-8 JSON & XML payloads",
      openaiVisionFormula: "GPT-4o / GPT-4.1 high-detail tiles: 85 + 170 * tiles (fit 2048x2048, short side <= 768, 512px tiles)",
      claudeVisionFormula: "Anthropic Vision: ceil((w * h) / 750) after scaling long edge <= 1568px",
      standardVlmBand: STANDARD_VLM_BAND,
      journeySteps,
      referenceResolutions: {
        "720p_16_9": {
          openaiHighDetail: estimateOpenAiHighDetailTokens(720, 1280),
          claudeVision: estimateClaudeVisionTokens(720, 1280),
        },
        "1080p_16_9": {
          openaiHighDetail: estimateOpenAiHighDetailTokens(1080, 1920),
          claudeVision: estimateClaudeVisionTokens(1080, 1920),
        },
        "1080p_20_9": {
          openaiHighDetail: estimateOpenAiHighDetailTokens(1080, 2400),
          claudeVision: estimateClaudeVisionTokens(1080, 2400),
        },
      },
    },
    scenarios,
    summary: {
      scenarioCount: scenarios.length,
      avgCompactE1TokensPerStep: avgCompact,
      avgRawXmlTokensPerStep: avgRawXml,
      avgOpenAiVisionTokensPerStep: avgOpenAi,
      avgClaudeVisionTokensPerStep: avgClaude,
      avgReductionVsRawXmlPct: round2((1 - avgCompact / avgRawXml) * 100),
      avgReductionVsOpenAiVisionPct: round2((1 - avgCompact / avgOpenAi) * 100),
      journeySteps,
      avgJourneyCompactE1Tokens: avgCompact * journeySteps,
      avgJourneyRawXmlTokens: avgRawXml * journeySteps,
      avgJourneyOpenAiVisionTokens: avgOpenAi * journeySteps,
      avgJourneyClaudeVisionTokens: avgClaude * journeySteps,
      avgJourneyStandardVlmRange: [
        STANDARD_VLM_BAND.minTokensPerFrame * journeySteps,
        STANDARD_VLM_BAND.maxTokensPerFrame * journeySteps,
      ],
      crystallizedYamlReplayTokens: 0,
    },
  };
}

function unwrapServerPayload(payload) {
  if (!payload || typeof payload !== "object") return {};
  if (payload.result?.structuredContent && typeof payload.result.structuredContent === "object") {
    return payload.result.structuredContent;
  }
  if (Array.isArray(payload.result?.content)) {
    const textPart = payload.result.content.find((c) => c?.type === "text" && typeof c.text === "string");
    if (textPart) {
      try {
        return JSON.parse(textPart.text);
      } catch {
        // fall through
      }
    }
  }
  return payload.data ?? payload;
}

function normalizeLiveCompactElements(payload) {
  const source = unwrapServerPayload(payload);
  const rawElements = Array.isArray(source.compactElements)
    ? source.compactElements
    : Array.isArray(source.elements)
      ? source.elements
      : [];

  const compactElements = rawElements.map((el, idx) => {
    const actions = [];
    if (el.clickable) actions.push("tap");
    if (el.editable) actions.push("input");
    if (el.scrollable) actions.push("scroll");
    const item = {
      ref: el.ref || el.refId || `#E${idx + 1}`,
      cls: shortClassName(el.className || el.cls || "View"),
      act: actions.length > 0 ? actions : ["tap"],
    };
    if (typeof el.centerX === "number" && typeof el.centerY === "number") {
      item.xy = [el.centerX, el.centerY];
    } else if (el.bounds && typeof el.bounds.left === "number") {
      item.xy = [
        Math.round((el.bounds.left + el.bounds.right) / 2),
        Math.round((el.bounds.top + el.bounds.bottom) / 2),
      ];
    }
    if (el.text) item.text = el.text;
    if (el.contentDesc) item.desc = el.contentDesc;
    const sid = shortResourceId(el.resourceId || el.id || "");
    if (sid) item.id = sid;
    return item;
  });

  return {
    snapshotId: source.snapshotId || null,
    width: Number(source.width || source.screenWidth || 1080),
    height: Number(source.height || source.screenHeight || 2400),
    pkg: source.activePackage || source.packageName || source.root?.packageName || "unknown",
    elements: compactElements,
  };
}

async function fetchLiveHierarchy(serverUrl, serial, token) {
  const base = serverUrl.replace(/\/+$/, "");
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const candidates = [
    `${base}/api/v1/devices/${encodeURIComponent(serial)}/ui-hierarchy`,
    `${base}/api/v1/devices/${encodeURIComponent(serial)}/ui-tree`,
  ];

  let lastError = null;
  for (const url of candidates) {
    const started = performance.now();
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
      const latencyMs = round2(performance.now() - started);
      if (res.status === 404) {
        lastError = new Error(`HTTP 404 from ${url}`);
        continue;
      }
      const rawText = await res.text();
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${url}: ${rawText.slice(0, 200)}`);
      }
      const parsed = JSON.parse(rawText);
      return { endpoint: url, latencyMs, rawText, parsed };
    } catch (err) {
      lastError = err;
    }
  }

  // Fallback to Streamable HTTP MCP dump_ui_hierarchy
  const mcpUrl = `${base}/api/v1/mcp`;
  const started = performance.now();
  const res = await fetch(mcpUrl, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "dump_ui_hierarchy", arguments: { serial } },
    }),
    signal: AbortSignal.timeout(10000),
  });
  const latencyMs = round2(performance.now() - started);
  const rawText = await res.text();
  if (!res.ok) {
    throw lastError || new Error(`HTTP ${res.status} from ${mcpUrl}: ${rawText.slice(0, 200)}`);
  }
  const parsed = JSON.parse(rawText);
  return { endpoint: mcpUrl, latencyMs, rawText, parsed };
}

async function evaluateLiveMode({ serverUrl, serial, token, journeySteps }) {
  const { endpoint, latencyMs, rawText, parsed } = await fetchLiveHierarchy(serverUrl, serial, token);
  const normalized = normalizeLiveCompactElements(parsed);
  const compactJson = JSON.stringify({
    snapshotId: normalized.snapshotId,
    screen: `${normalized.width}x${normalized.height}`,
    pkg: normalized.pkg,
    elements: normalized.elements,
  });

  const rawPayloadBytes = utf8Bytes(rawText);
  const rawPayloadTokens = estimateTextTokens(rawText);
  const compactE1Bytes = utf8Bytes(compactJson);
  const compactE1Tokens = estimateTextTokens(compactJson);

  const deviceOpenAiVision = estimateOpenAiHighDetailTokens(normalized.width, normalized.height);
  const deviceClaudeVision = estimateClaudeVisionTokens(normalized.width, normalized.height);

  return {
    benchmark: "aerotest-token-efficiency",
    version: "1.5.14",
    mode: "live",
    measurementType: "live-hardware",
    generatedAt: new Date().toISOString(),
    target: {
      serverUrl,
      serial,
      endpointUsed: endpoint,
      captureLatencyMs: latencyMs,
      snapshotId: normalized.snapshotId,
      screenResolution: `${normalized.width}x${normalized.height}`,
      activePackage: normalized.pkg,
      interactiveElementCount: normalized.elements.length,
    },
    measurements: {
      compactE1: {
        bytes: compactE1Bytes,
        chars: compactJson.length,
        tokens: compactE1Tokens,
      },
      fullServerPayload: {
        bytes: rawPayloadBytes,
        chars: rawText.length,
        tokens: rawPayloadTokens,
      },
      visionReference: {
        deviceOpenAiHighDetail: deviceOpenAiVision,
        deviceClaudeVision,
        standardVlmBand: STANDARD_VLM_BAND,
      },
      journeyProjection: {
        steps: journeySteps,
        compactE1Tokens: compactE1Tokens * journeySteps,
        fullServerPayloadTokens: rawPayloadTokens * journeySteps,
        deviceOpenAiVisionTokens: deviceOpenAiVision.tokens * journeySteps,
        deviceClaudeVisionTokens: deviceClaudeVision.tokens * journeySteps,
        crystallizedYamlReplayTokens: 0,
      },
    },
  };
}

function formatMarkdownReport(report) {
  const lines = [];
  if (report.mode === "fixture") {
    lines.push("# AeroTest Token Efficiency Benchmark (Deterministic Fixture Mode)");
    lines.push("");
    lines.push(`> **Measurement Mode**: \`${report.mode}\` (\`${report.measurementType}\`) — ${report.disclaimer}`);
    lines.push("");
    lines.push("## Per-Step Token Comparison Across 3 Multi-Screen Scenarios");
    lines.push("");
    lines.push("| Scenario | Resolution | Screens | AeroTest `#E1` (Bytes / Tokens) | Raw XML Dump (Bytes / Tokens) | OpenAI Vision High (Tokens) | Claude Vision (Tokens) | `#E1` vs Raw XML | `#E1` vs OpenAI Vision |");
    lines.push("| :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: |");
    for (const sc of report.scenarios) {
      const a = sc.averagesPerStep;
      lines.push(
        `| **${sc.name}** (\`${sc.id}\`) | \`${sc.resolution}\` | ${sc.screenCount} | ${a.compactE1Bytes.toLocaleString()} B / **${a.compactE1Tokens.toLocaleString()}** | ${a.rawXmlBytes.toLocaleString()} B / ${a.rawXmlTokens.toLocaleString()} | ${a.openaiVisionTokens.toLocaleString()} | ${a.claudeVisionTokens.toLocaleString()} | **-${a.reductionVsRawXmlPct.toFixed(2)}%** | **-${a.reductionVsOpenAiVisionPct.toFixed(2)}%** |`
      );
    }
    const s = report.summary;
    lines.push(
      `| **3-Scenario Average** | Mixed (720p & 1080p) | 9 total | **${s.avgCompactE1TokensPerStep.toLocaleString()} tok/step** | ${s.avgRawXmlTokensPerStep.toLocaleString()} tok/step | ${s.avgOpenAiVisionTokensPerStep.toLocaleString()} tok/step | ${s.avgClaudeVisionTokensPerStep.toLocaleString()} tok/step | **-${s.avgReductionVsRawXmlPct.toFixed(2)}%** | **-${s.avgReductionVsOpenAiVisionPct.toFixed(2)}%** |`
    );
    lines.push("");
    lines.push(`## ${s.journeySteps}-Step User Journey Cumulative Perception Cost`);
    lines.push("");
    lines.push(`| Approach | Cumulative Perception Tokens (${s.journeySteps} Steps) | Notes |`);
    lines.push("| :--- | ---: | :--- |");
    lines.push(`| **AeroTest Crystallized YAML Replay (CI runs 2..N)** | **0** | Deterministic replay via structured locators; zero LLM calls |`);
    lines.push(`| **AeroTest \`#E1\` Compact UI Tree (AI Exploration)** | **${s.avgJourneyCompactE1Tokens.toLocaleString()}** | \`snapshotId\` stale-page guard on every step; no repeated screenshots |`);
    lines.push(`| **Pure-Vision Screenshot (OpenAI GPT-4o high-detail)** | ${s.avgJourneyOpenAiVisionTokens.toLocaleString()} | Single-frame per step (${report.methodology.referenceResolutions["720p_16_9"].openaiHighDetail.tokens.toLocaleString()} tok @ 720p, ${report.methodology.referenceResolutions["1080p_20_9"].openaiHighDetail.tokens.toLocaleString()} tok @ 1080x2400) |`);
    lines.push(`| **Pure-Vision Screenshot (Standard VLM Band)** | ${s.avgJourneyStandardVlmRange[0].toLocaleString()}–${s.avgJourneyStandardVlmRange[1].toLocaleString()} | Typical 1,100–1,600 tokens/frame across major VLMs |`);
    lines.push(`| **Pure-Vision Screenshot (Claude Vision)** | ${s.avgJourneyClaudeVisionTokens.toLocaleString()} | \`ceil((w * h) / 750)\` after long-edge 1568px scaling |`);
    lines.push(`| **Raw Android XML Hierarchy Dump** | ${s.avgJourneyRawXmlTokens.toLocaleString()} | Full unpruned accessibility/layout tree per step |`);
    lines.push("");
    lines.push("## Methodology & Formulas");
    lines.push("");
    lines.push(`- **Text tokens (JSON / XML)**: \`${report.methodology.textTokenFormula}\``);
    lines.push(`- **OpenAI Vision**: \`${report.methodology.openaiVisionFormula}\``);
    lines.push(`- **Claude Vision**: \`${report.methodology.claudeVisionFormula}\``);
    lines.push("- **Live Device Verification**: Run `node benchmarks/run-token-benchmark.mjs --live http://127.0.0.1:8080 --serial <SERIAL>` against your own physical handset.");
  } else {
    const t = report.target;
    const m = report.measurements;
    lines.push("# AeroTest Token Efficiency Benchmark (Live Hardware Mode)");
    lines.push("");
    lines.push(`- **Server**: \`${t.serverUrl}\` (endpoint: \`${t.endpointUsed}\`)`);
    lines.push(`- **Device Serial**: \`${t.serial}\` · **Resolution**: \`${t.screenResolution}\` · **Package**: \`${t.activePackage}\``);
    lines.push(`- **Capture Latency**: **${t.captureLatencyMs} ms** · **Snapshot ID**: \`${t.snapshotId || "n/a"}\` · **Interactive Elements**: **${t.interactiveElementCount}**`);
    lines.push("");
    const steps = m.journeyProjection.steps;
    lines.push(`| Representation | UTF-8 Bytes | Est. Tokens (1 Step) | Est. Tokens (${steps} Steps) |`);
    lines.push("| :--- | ---: | ---: | ---: |");
    lines.push(`| **AeroTest \`#E1\` Compact UI Tree** | ${m.compactE1.bytes.toLocaleString()} | **${m.compactE1.tokens.toLocaleString()}** | **${m.journeyProjection.compactE1Tokens.toLocaleString()}** |`);
    lines.push(`| **Full Server UI Payload** | ${m.fullServerPayload.bytes.toLocaleString()} | ${m.fullServerPayload.tokens.toLocaleString()} | ${m.journeyProjection.fullServerPayloadTokens.toLocaleString()} |`);
    lines.push(`| **OpenAI Vision High-Detail (${t.screenResolution})** | — | ${m.visionReference.deviceOpenAiHighDetail.tokens.toLocaleString()} | ${m.journeyProjection.deviceOpenAiVisionTokens.toLocaleString()} |`);
    lines.push(`| **Claude Vision (${t.screenResolution})** | — | ${m.visionReference.deviceClaudeVision.tokens.toLocaleString()} | ${m.journeyProjection.deviceClaudeVisionTokens.toLocaleString()} |`);
    lines.push(`| **Crystallized YAML Replay (CI)** | — | **0** | **0** |`);
  }
  return `${lines.join("\n")}\n`;
}

function parseArgs(argv) {
  const opts = {
    liveUrl: null,
    serial: null,
    token: null,
    journeySteps: DEFAULT_JOURNEY_STEPS,
    json: false,
    out: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--live") {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        opts.liveUrl = next;
        i += 1;
      } else {
        opts.liveUrl = "http://127.0.0.1:8080";
      }
    } else if (arg === "--server") {
      opts.liveUrl = argv[++i];
    } else if (arg === "--serial") {
      opts.serial = argv[++i];
    } else if (arg === "--token") {
      opts.token = argv[++i];
    } else if (arg === "--steps") {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val <= 0) {
        throw new Error("--steps must be a positive integer");
      }
      opts.journeySteps = val;
    } else if (arg === "--out") {
      opts.out = argv[++i];
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return opts;
}

function printHelp() {
  console.log(`AeroTest Reproducible Token Efficiency Benchmark

Usage:
  node benchmarks/run-token-benchmark.mjs [options]

Options:
  --live <serverUrl>   Query a live AeroTest server (e.g. http://127.0.0.1:8080)
  --serial <serial>    Target device serial (required with --live)
  --token <jwt>        Optional Bearer token for authenticated LAN/Enterprise servers
  --steps <N>          Journey step count for cumulative projection (default: 10)
  --json               Print structured JSON report instead of Markdown
  --out <path>         Write report output to a file
  -h, --help           Show this help message
`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  let report;
  if (opts.liveUrl) {
    if (!opts.serial) {
      throw new Error("--serial <SERIAL> is required when using --live <serverUrl>");
    }
    report = await evaluateLiveMode({
      serverUrl: opts.liveUrl,
      serial: opts.serial,
      token: opts.token,
      journeySteps: opts.journeySteps,
    });
  } else {
    report = evaluateFixtureMode(opts.journeySteps);
  }

  const output = opts.json ? `${JSON.stringify(report, null, 2)}\n` : formatMarkdownReport(report);

  if (opts.out) {
    const outPath = path.resolve(opts.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, output, "utf8");
  }

  process.stdout.write(output);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`[aerotest-token-benchmark] Error: ${err.message}`);
    process.exitCode = 1;
  });
}
