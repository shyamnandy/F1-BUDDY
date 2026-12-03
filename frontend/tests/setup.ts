import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// The whole app (sidebar, stream strip, race strip, cards) renders in one go; on a loaded machine the first findBy
// of a file can take longer than the 1 s default while every test file runs at once.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no layout engine: give Recharts' ResponsiveContainer something to observe.
// (Plain assignment, so vi.unstubAllGlobals() never removes it.)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// jsdom has no matchMedia: a light device that never changes. stubDevice() in helpers.tsx swaps in a
// controllable one, and vi.unstubAllGlobals() brings this default back.
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();  // e.g. a Storage.prototype spy that throws
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset.theme;
});
