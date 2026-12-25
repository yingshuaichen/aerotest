/**
 * AeroTest Open Ecosystem — Zero-Dependency TypeScript Client for 3rd-Pane Plugins
 * License: MIT
 *
 * Implements the `AeroTestPluginSDK` protocol over `window.parent.postMessage`
 * using the `aerotest-plugin-v1` channel.
 */

import type {
  AeroTestBoundsRect,
  AeroTestDeviceActionRequest,
  AeroTestDeviceActionResult,
  AeroTestDeviceContext,
  AeroTestHostInitPayload,
  AeroTestHostToPluginMessage,
  AeroTestLocaleChangedPayload,
  AeroTestNetworkListParams,
  AeroTestNetworkRecordSummary,
  AeroTestPluginClientOptions,
  AeroTestPluginRPCMethod,
  AeroTestPluginRPCMethodMap,
  AeroTestPluginSDK,
  AeroTestPluginToHostMessage,
  AeroTestScreenshotParams,
  AeroTestScreenshotResult,
  AeroTestThemeMode,
  AeroTestUINode,
  AeroTestUISnapshot,
} from "./plugin-runtime";

export const AEROTEST_PLUGIN_CHANNEL = "aerotest-plugin-v1" as const;

export type { AeroTestPluginClientOptions };

/** Backward-compatible alias for `AeroTestPluginClientOptions`. */
export type CreatePluginClientOptions = AeroTestPluginClientOptions;

interface PendingRPC {
  readonly resolve: (value: unknown) => void;
  readonly reject: (reason: Error) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

function createSessionNonce(): string {
  const globalCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (globalCrypto && typeof globalCrypto.randomUUID === "function") {
    return globalCrypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function safeNotify<T>(listeners: ReadonlySet<(value: T) => void>, value: T): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(value);
    } catch {
      // Isolate throwing subscriber callbacks so remaining listeners still run
    }
  }
}

/**
 * Creates a type-safe AeroTest 3rd-pane plugin SDK client.
 */
export function createAeroTestPluginClient(
  pluginId: string,
  options: AeroTestPluginClientOptions = {}
): AeroTestPluginSDK & { dispose(): void } {
  const configuredTargetOrigin = options.targetOrigin ?? "*";
  const isWildcardOrigin = configuredTargetOrigin === "*";
  const rpcTimeoutMs = options.rpcTimeoutMs ?? 15_000;
  const readyTimeoutMs = options.readyTimeoutMs ?? 0;
  const win = options.windowRef ?? window;

  const sessionNonce = createSessionNonce();
  let seq = 0;
  let disposed = false;
  let lockedOrigin: string | null = isWildcardOrigin ? null : configuredTargetOrigin;
  let initPayload: AeroTestHostInitPayload | null = null;
  let initResolve: ((payload: AeroTestHostInitPayload) => void) | null = null;
  let initReject: ((reason: Error) => void) | null = null;
  let initTimer: ReturnType<typeof setTimeout> | null = null;
  let initPromise: Promise<AeroTestHostInitPayload> | null = null;

  const pending = new Map<string, PendingRPC>();
  const themeListeners = new Set<(theme: AeroTestThemeMode) => void>();
  const localeListeners = new Set<(payload: AeroTestLocaleChangedPayload) => void>();
  const deviceListeners = new Set<(device: AeroTestDeviceContext | null) => void>();
  const nodeListeners = new Set<
    (payload: { snapshotId: string; node: AeroTestUINode | null }) => void
  >();

  function postToHost(message: AeroTestPluginToHostMessage): void {
    if (disposed) {
      return;
    }
    if (!win.parent || win.parent === win) {
      return;
    }
    const postOrigin =
      lockedOrigin && lockedOrigin !== "null" ? lockedOrigin : configuredTargetOrigin;
    win.parent.postMessage(message, postOrigin);
  }

  function handleMessage(event: MessageEvent<unknown>): void {
    if (disposed) {
      return;
    }
    if (!win.parent || win.parent === win || event.source !== win.parent) {
      return;
    }

    if (!isWildcardOrigin) {
      if (event.origin !== configuredTargetOrigin) {
        return;
      }
    } else if (lockedOrigin !== null) {
      if (event.origin !== lockedOrigin) {
        return;
      }
    }

    const rawData = event.data;
    if (!isPlainRecord(rawData)) {
      return;
    }
    const data = rawData as Partial<AeroTestHostToPluginMessage>;
    if (data.channel !== AEROTEST_PLUGIN_CHANNEL || typeof data.type !== "string") {
      return;
    }

    if (data.type !== "aerotest:plugin:init" && !initPayload && lockedOrigin === null) {
      return;
    }

    switch (data.type) {
      case "aerotest:plugin:init": {
        if (!isPlainRecord(data.payload)) {
          return;
        }
        if (isWildcardOrigin && lockedOrigin === null) {
          if (typeof event.origin !== "string" || event.origin.length === 0) {
            return;
          }
          lockedOrigin = event.origin;
        }
        const payload = data.payload as AeroTestHostInitPayload;
        initPayload = payload;
        if (initTimer !== null) {
          clearTimeout(initTimer);
          initTimer = null;
        }
        if (initResolve) {
          const resolve = initResolve;
          initResolve = null;
          initReject = null;
          resolve(payload);
        }
        break;
      }
      case "aerotest:plugin:theme-changed": {
        if (
          isPlainRecord(data.payload) &&
          (data.payload.theme === "light" || data.payload.theme === "dark")
        ) {
          safeNotify(themeListeners, data.payload.theme);
        }
        break;
      }
      case "aerotest:plugin:locale-changed": {
        if (
          isPlainRecord(data.payload) &&
          (data.payload.locale === "zh-CN" || data.payload.locale === "en-US")
        ) {
          safeNotify(localeListeners, data.payload as AeroTestLocaleChangedPayload);
        }
        break;
      }
      case "aerotest:plugin:device-changed": {
        if (isPlainRecord(data.payload) && "device" in data.payload) {
          safeNotify(
            deviceListeners,
            (data.payload.device ?? null) as AeroTestDeviceContext | null
          );
        }
        break;
      }
      case "aerotest:plugin:ui-node-selected": {
        if (
          isPlainRecord(data.payload) &&
          typeof data.payload.snapshotId === "string"
        ) {
          safeNotify(nodeListeners, {
            snapshotId: data.payload.snapshotId,
            node: (data.payload.node ?? null) as AeroTestUINode | null,
          });
        }
        break;
      }
      case "aerotest:plugin:rpc-response": {
        const requestId = data.requestId;
        if (typeof requestId !== "string" || !requestId) {
          return;
        }
        const entry = pending.get(requestId);
        if (!entry) {
          return;
        }
        pending.delete(requestId);
        clearTimeout(entry.timer);
        if (data.ok) {
          entry.resolve(data.result);
        } else {
          const code =
            isPlainRecord(data.error) && typeof data.error.code === "string"
              ? data.error.code
              : "RPC_ERROR";
          const msg =
            isPlainRecord(data.error) && typeof data.error.message === "string"
              ? data.error.message
              : "AeroTest host rejected RPC call";
          entry.reject(new Error(`[${code}] ${msg}`));
        }
        break;
      }
    }
  }

  win.addEventListener("message", handleMessage);

  function ready(): Promise<AeroTestHostInitPayload> {
    if (disposed) {
      return Promise.reject(new Error("AeroTest plugin client has been disposed"));
    }
    if (initPayload) {
      return Promise.resolve(initPayload);
    }
    if (!initPromise) {
      initPromise = new Promise<AeroTestHostInitPayload>((resolve, reject) => {
        initResolve = resolve;
        initReject = reject;
        if (readyTimeoutMs > 0) {
          initTimer = setTimeout(() => {
            initTimer = null;
            const rejectPending = initReject;
            initResolve = null;
            initReject = null;
            initPromise = null;
            rejectPending?.(
              new Error(`AeroTest plugin ready handshake timed out after ${readyTimeoutMs}ms`)
            );
          }, readyTimeoutMs);
        }
      });
      postToHost({
        channel: AEROTEST_PLUGIN_CHANNEL,
        type: "aerotest:plugin:ready",
        payload: { pluginId, sdkVersion: "1.0" },
      });
    }
    return initPromise;
  }

  function call<M extends AeroTestPluginRPCMethod>(
    method: M,
    params: AeroTestPluginRPCMethodMap[M]["params"]
  ): Promise<AeroTestPluginRPCMethodMap[M]["result"]> {
    if (disposed) {
      return Promise.reject(new Error("AeroTest plugin client has been disposed"));
    }
    const requestId = `${pluginId}:${sessionNonce}:${++seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`RPC timeout after ${rpcTimeoutMs}ms for method "${method}"`));
      }, rpcTimeoutMs);

      pending.set(requestId, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timer,
      });

      postToHost({
        channel: AEROTEST_PLUGIN_CHANNEL,
        type: "aerotest:plugin:rpc-request",
        requestId,
        method,
        params,
      });
    });
  }

  function getActiveDevice(): Promise<AeroTestDeviceContext | null> {
    return call("device.getActive", {});
  }

  function captureUITree(optionsArg?: {
    includeInvisible?: boolean;
  }): Promise<AeroTestUISnapshot> {
    return call("uiTree.capture", optionsArg ?? {});
  }

  function captureScreenshot(
    deviceSerial?: string | AeroTestScreenshotParams
  ): Promise<AeroTestScreenshotResult> {
    const params: AeroTestScreenshotParams =
      typeof deviceSerial === "string"
        ? { deviceSerial }
        : (deviceSerial ?? {});
    return call("screenshot.capture", params);
  }

  function performAction(
    action: AeroTestDeviceActionRequest
  ): Promise<AeroTestDeviceActionResult> {
    return call("device.act", action);
  }

  function listRecentNetwork(
    params?: AeroTestNetworkListParams
  ): Promise<readonly AeroTestNetworkRecordSummary[]> {
    return call("network.listRecent", params ?? {});
  }

  function highlightBounds(bounds: AeroTestBoundsRect | null): void {
    postToHost({
      channel: AEROTEST_PLUGIN_CHANNEL,
      type: "aerotest:plugin:highlight-bounds",
      payload: { bounds },
    });
  }

  async function copyText(text: string): Promise<boolean> {
    const res = await call("clipboard.writeText", { text });
    return Boolean(res?.copied);
  }

  async function getStorage<T = unknown>(key: string): Promise<T | null> {
    const value = await call("storage.get", { key });
    return (value === undefined ? null : value) as T | null;
  }

  async function setStorage(key: string, value: unknown): Promise<void> {
    await call("storage.set", { key, value });
  }

  function onThemeChanged(handler: (theme: AeroTestThemeMode) => void): () => void {
    themeListeners.add(handler);
    return () => {
      themeListeners.delete(handler);
    };
  }

  function onLocaleChanged(
    listener: (payload: AeroTestLocaleChangedPayload) => void
  ): () => void {
    localeListeners.add(listener);
    return () => {
      localeListeners.delete(listener);
    };
  }

  function onDeviceChanged(
    handler: (device: AeroTestDeviceContext | null) => void
  ): () => void {
    deviceListeners.add(handler);
    return () => {
      deviceListeners.delete(handler);
    };
  }

  function onNodeSelected(
    handler: (payload: { snapshotId: string; node: AeroTestUINode | null }) => void
  ): () => void {
    nodeListeners.add(handler);
    return () => {
      nodeListeners.delete(handler);
    };
  }

  function dispose(): void {
    if (disposed) {
      return;
    }
    disposed = true;
    win.removeEventListener("message", handleMessage);
    if (initTimer !== null) {
      clearTimeout(initTimer);
      initTimer = null;
    }
    if (initReject) {
      const rejectPendingInit = initReject;
      initResolve = null;
      initReject = null;
      initPromise = null;
      rejectPendingInit(new Error("AeroTest plugin client disposed"));
    }
    for (const [, entry] of pending) {
      clearTimeout(entry.timer);
      entry.reject(new Error("AeroTest plugin client disposed"));
    }
    pending.clear();
    themeListeners.clear();
    localeListeners.clear();
    deviceListeners.clear();
    nodeListeners.clear();
  }

  return {
    ready,
    call,
    getActiveDevice,
    captureUITree,
    captureScreenshot,
    performAction,
    listRecentNetwork,
    highlightBounds,
    copyText,
    getStorage,
    setStorage,
    onThemeChanged,
    onLocaleChanged,
    onDeviceChanged,
    onNodeSelected,
    dispose,
  };
}
