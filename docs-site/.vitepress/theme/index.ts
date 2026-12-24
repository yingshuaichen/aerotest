import DefaultTheme from "vitepress/theme";
import type { Router, Theme } from "vitepress";
import "./custom.css";

type DocsLocale = "en" | "zh";

const DOCS_LOCALE_KEY = "aerotest.docs.locale";
const DOCS_AUTO_REDIRECT_FLAG = "aerotest.docs.auto_redirected";

function normalizeBase(base: string | undefined): string {
  let normalized = base || "/";
  if (!normalized.startsWith("/")) normalized = `/${normalized}`;
  if (!normalized.endsWith("/")) normalized = `${normalized}/`;
  return normalized;
}

function stripBase(pathname: string, base: string): string {
  const normalizedBase = normalizeBase(base);
  const baseNoTrail = normalizedBase.slice(0, -1);
  if (normalizedBase !== "/" && pathname === baseNoTrail) {
    return "/";
  }
  if (pathname.startsWith(normalizedBase)) {
    return `/${pathname.slice(normalizedBase.length)}`;
  }
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}

function isZhRelPath(relPath: string): boolean {
  return relPath === "/zh" || relPath.startsWith("/zh/");
}

function isEnRootRelPath(relPath: string): boolean {
  return relPath === "/" || relPath === "/index.html";
}

function getLocaleFromPathname(pathname: string, base: string): DocsLocale {
  return isZhRelPath(stripBase(pathname, base)) ? "zh" : "en";
}

function safeGetStoredLocale(): DocsLocale | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(DOCS_LOCALE_KEY);
    return val === "en" || val === "zh" ? val : null;
  } catch {
    return null;
  }
}

function safeSetStoredLocale(locale: DocsLocale): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DOCS_LOCALE_KEY, locale);
  } catch {
    // Ignore SecurityError / QuotaExceededError in restricted storage environments
  }
}

function safeMarkAutoRedirectFlag(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DOCS_AUTO_REDIRECT_FLAG, "1");
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

function safeConsumeAutoRedirectFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const flagged = window.sessionStorage.getItem(DOCS_AUTO_REDIRECT_FLAG) === "1";
    if (flagged) {
      window.sessionStorage.removeItem(DOCS_AUTO_REDIRECT_FLAG);
    }
    return flagged;
  } catch {
    return false;
  }
}

function detectBrowserLocale(): DocsLocale {
  if (typeof navigator === "undefined") return "en";
  const primary =
    (Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages[0]
      : navigator.language) || "";
  return primary.toLowerCase().startsWith("zh") ? "zh" : "en";
}

function isReferrerFromSameSiteZh(base: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (!document.referrer) return false;
  try {
    const refUrl = new URL(document.referrer);
    if (refUrl.origin !== window.location.origin) return false;
    return isZhRelPath(stripBase(refUrl.pathname, base));
  } catch {
    return false;
  }
}

function resolveZhRootUrl(pathname: string, base: string): string {
  const normalizedBase = normalizeBase(base);
  const baseNoTrail = normalizedBase.slice(0, -1);
  const prefix =
    normalizedBase !== "/" &&
    (pathname === baseNoTrail || pathname.startsWith(normalizedBase))
      ? normalizedBase
      : "/";
  return `${prefix}zh/${window.location.search}${window.location.hash}`;
}

/**
 * Auto-detects browser language on first visit to the English root entry while
 * always respecting explicit user locale selection and preventing redirect loops.
 * Returns true if an immediate redirect to `/zh/` was triggered.
 */
function setupLocaleRouting(router: Router, siteBase: string): boolean {
  if (typeof window === "undefined") return false;

  const base = normalizeBase(siteBase);
  const pathname = window.location.pathname;
  const relPath = stripBase(pathname, base);
  const storedLocale = safeGetStoredLocale();

  if (isEnRootRelPath(relPath)) {
    if (isReferrerFromSameSiteZh(base)) {
      // User came from same-site `/zh/` back to English root (e.g. open in new tab or full reload).
      safeSetStoredLocale("en");
    } else if (!storedLocale && detectBrowserLocale() === "zh") {
      safeMarkAutoRedirectFlag();
      window.location.replace(resolveZhRootUrl(pathname, base));
      return true;
    }
  } else if (isZhRelPath(relPath)) {
    const wasAutoRedirected = safeConsumeAutoRedirectFlag();
    if (!wasAutoRedirected && !storedLocale) {
      safeSetStoredLocale("zh");
    }
  }

  let activeLocale: DocsLocale = getLocaleFromPathname(pathname, base);

  const win = window as Window & { __atLocaleSwitcherReady?: boolean };
  if (!win.__atLocaleSwitcherReady) {
    win.__atLocaleSwitcherReady = true;
    document.addEventListener(
      "click",
      (ev) => {
        const target = ev.target as HTMLElement | null;
        const anchor = target?.closest<HTMLAnchorElement>(
          ".VPNavBarTranslations a[href], .VPNavBarExtra .translations a[href], .VPNavScreenTranslations a[href]",
        );
        if (!anchor) return;
        try {
          const targetUrl = new URL(anchor.href, window.location.origin);
          if (targetUrl.origin !== window.location.origin) return;
          safeSetStoredLocale(getLocaleFromPathname(targetUrl.pathname, base));
        } catch {
          // Ignore malformed URLs
        }
      },
      true,
    );
  }

  const prevAfterRouteChange =
    router.onAfterRouteChange ?? router.onAfterRouteChanged;
  router.onAfterRouteChange = (to: string) => {
    prevAfterRouteChange?.(to);
    try {
      const targetUrl = new URL(to, window.location.origin);
      const nextLocale = getLocaleFromPathname(targetUrl.pathname, base);
      if (nextLocale !== activeLocale) {
        activeLocale = nextLocale;
        safeSetStoredLocale(nextLocale);
      }
    } catch {
      // Ignore malformed route strings
    }
  };

  return false;
}

const COPY_ICON =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const CHECK_ICON =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

function enhanceCommandCards() {
  if (typeof window === "undefined") return;
  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
  const copyLabel = isZh ? "复制" : "Copy";
  const copiedLabel = isZh ? "已复制" : "Copied";

  document.querySelectorAll<HTMLElement>(".at-cmd-card").forEach((card) => {
    const label = card.querySelector<HTMLElement>(".at-cmd-label");
    const code = card.querySelector<HTMLElement>(".at-cmd-code code");
    if (!label || !code || label.querySelector(".at-copy-btn")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "at-copy-btn";
    btn.setAttribute("aria-label", copyLabel);
    btn.innerHTML = `${COPY_ICON}<span>${copyLabel}</span>`;

    let resetTimer: number | undefined;
    btn.addEventListener("click", async () => {
      const rawText = (code.textContent || "")
        .split("\n")
        .filter((line) => !line.trim().startsWith("#"))
        .join("\n")
        .trim();
      const textToCopy = rawText || (code.textContent || "").trim();
      if (!textToCopy) return;
      try {
        await navigator.clipboard.writeText(textToCopy);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = textToCopy;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      btn.classList.add("is-copied");
      btn.innerHTML = `${CHECK_ICON}<span>${copiedLabel}</span>`;
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.classList.remove("is-copied");
        btn.innerHTML = `${COPY_ICON}<span>${copyLabel}</span>`;
      }, 1800);
    });

    label.appendChild(btn);
  });
}

function initImageLightbox() {
  if (typeof window === "undefined") return;
  const win = window as Window & { __atLightboxReady?: boolean };
  if (win.__atLightboxReady) return;
  win.__atLightboxReady = true;

  let overlay: HTMLDivElement | null = null;
  let prevOverflow = "";

  const closeLightbox = () => {
    if (!overlay) return;
    const current = overlay;
    overlay = null;
    current.classList.remove("is-open");
    document.body.style.overflow = prevOverflow;
    window.setTimeout(() => {
      current.remove();
    }, 180);
  };

  const openLightbox = (img: HTMLImageElement) => {
    if (overlay) closeLightbox();

    const src = img.currentSrc || img.src;
    if (!src) return;

    const el = document.createElement("div");
    el.className = "at-lightbox";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", img.alt || "Image preview");

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "at-lightbox-close";
    closeBtn.setAttribute("aria-label", "Close preview");
    closeBtn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    const figure = document.createElement("figure");
    figure.className = "at-lightbox-figure";

    const fullImg = document.createElement("img");
    fullImg.src = src;
    fullImg.alt = img.alt || "";
    fullImg.className = "at-lightbox-img";

    figure.appendChild(fullImg);

    if (img.alt) {
      const caption = document.createElement("figcaption");
      caption.className = "at-lightbox-caption";
      caption.textContent = img.alt;
      figure.appendChild(caption);
    }

    el.appendChild(closeBtn);
    el.appendChild(figure);

    el.addEventListener("click", (ev) => {
      if (ev.target === el || ev.target === fullImg || closeBtn.contains(ev.target as Node)) {
        closeLightbox();
      }
    });

    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.appendChild(el);
    overlay = el;

    requestAnimationFrame(() => {
      el.classList.add("is-open");
    });
  };

  document.addEventListener("click", (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target || target.tagName !== "IMG") return;
    if (target.closest(".at-lightbox")) return;
    if (!target.matches(".at-home img, .vp-doc img")) return;
    const img = target as HTMLImageElement;
    if (img.naturalWidth > 0 && img.naturalWidth <= 160 && img.naturalHeight <= 48) return;
    ev.preventDefault();
    openLightbox(img);
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && overlay) {
      closeLightbox();
    }
  });
}

export default {
  extends: DefaultTheme,
  enhanceApp({ router, siteData }) {
    if (typeof window === "undefined") return;

    if (setupLocaleRouting(router, siteData.value.base)) {
      return;
    }

    initImageLightbox();

    const scheduleEnhance = () => {
      window.requestAnimationFrame(() => enhanceCommandCards());
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", scheduleEnhance);
    } else {
      scheduleEnhance();
    }

    const prevAfterRouteChange =
      router.onAfterRouteChange ?? router.onAfterRouteChanged;
    router.onAfterRouteChange = (to: string) => {
      prevAfterRouteChange?.(to);
      scheduleEnhance();
    };
  },
} satisfies Theme;
