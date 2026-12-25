import { lazy, type ComponentType } from "react";

const RELOADED_AT_KEY = "lazyPageReloadedAt";
const RELOAD_COOLDOWN_MS = 10_000;

// Leaving the page cuts off the downloads it started; those failures are not errors.
let leavingPage = false;
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    leavingPage = true;
  });
  window.addEventListener("pagehide", () => {
    leavingPage = true;
  });
  // A page restored from the back/forward cache is in use again.
  window.addEventListener("pageshow", () => {
    leavingPage = false;
  });
}

function reloadedRecently(): boolean {
  const reloadedAt = Number(sessionStorage.getItem(RELOADED_AT_KEY));
  return Date.now() - reloadedAt < RELOAD_COOLDOWN_MS;
}

/**
 * A page that is downloaded the first time it is opened. Its files are replaced
 * by every release, so a tab opened before a release can ask for a file that no
 * longer exists: reload once to pick up the new release instead of crashing.
 */
export function lazyPage<Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
) {
  return lazy(() =>
    load().catch((error: unknown) => {
      if (!leavingPage) {
        if (reloadedRecently()) throw error;
        sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
        window.location.reload();
      }
      // Keep showing the loading state until the page is replaced.
      return new Promise<{ default: ComponentType<Props> }>(() => {});
    }),
  );
}
