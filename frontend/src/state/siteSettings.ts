/**
 * The admin's site settings as this page uses them: the in-page logo and the browser-tab icon. Each is the admin's
 * choice (GET /api/settings), else the last choice seen on this device (so a returning visitor's page starts on it
 * instead of flashing the default first), else the default. Until the setting has been read, the defaults apply.
 */
import { useEffect } from "react";

import type { FaviconChoice, LogoChoice } from "../api/types";
import { useSiteSettings } from "../hooks/queries";

// index.html reads FAVICON_KEY before the first paint; keep the two in step.
export const LOGO_KEY = "ti.logo";
export const FAVICON_KEY = "ti.favicon";
const LOGOS: readonly LogoChoice[] = ["side", "front"];
const FAVICONS: readonly FaviconChoice[] = ["orange", "side", "front"];

function remembered<T extends string>(key: string, allowed: readonly T[]): T | undefined {
  try {
    const value = localStorage.getItem(key);
    return allowed.find((choice) => choice === value);
  } catch {
    return undefined;  // storage can be blocked; the default is fine
  }
}

function useRemember(key: string, value: string | undefined) {
  useEffect(() => {
    if (!value) return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // storage can be blocked; the next visit just starts on the default
    }
  }, [key, value]);
}

export function useLogoChoice(): LogoChoice {
  const fetched = useSiteSettings().data?.logo;
  useRemember(LOGO_KEY, fetched);
  return fetched ?? remembered(LOGO_KEY, LOGOS) ?? "side";
}

export function useFaviconChoice(): FaviconChoice {
  const fetched = useSiteSettings().data?.favicon;
  useRemember(FAVICON_KEY, fetched);
  return fetched ?? remembered(FAVICON_KEY, FAVICONS) ?? "orange";
}

/** The tab icon's file at a size (public/): the orange square, or a chrome car on a transparent square. */
export const faviconHref = (choice: FaviconChoice, size: 32 | 192) => `/favicon-${choice}-${size}.png`;

/** Points the page's tab-icon links (index.html, one per size) at the chosen icon. */
export function useTabIcon() {
  const choice = useFaviconChoice();
  useEffect(() => {
    for (const link of document.querySelectorAll<HTMLLinkElement>("link[rel='icon'][sizes]")) {
      const size = link.getAttribute("sizes") === "192x192" ? 192 : 32;
      const href = faviconHref(choice, size);
      if (link.getAttribute("href") !== href) link.setAttribute("href", href);
    }
  }, [choice]);
}
