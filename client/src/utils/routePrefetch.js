let homePagePromise = null;

/**
 * Warm the Home route chunk so leaving a dashboard shell renders without a
 * loading gap. A failed import is cleared so the next attempt can retry.
 */
export function prefetchHomePage() {
  if (!homePagePromise) {
    homePagePromise = import("../pages/HomePage").catch((error) => {
      homePagePromise = null;
      throw error;
    });
  }
  return homePagePromise;
}

function runPrefetch() {
  prefetchHomePage().catch(() => {
    // Navigation still loads the route on demand; prefetch is best-effort.
  });
}

/**
 * Schedule a Home prefetch after the browser becomes idle. Returns a cleanup
 * function that cancels the pending schedule.
 */
export function scheduleHomePrefetch() {
  if (typeof window === "undefined") return () => {};
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(runPrefetch, { timeout: 2000 });
    return () => window.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(runPrefetch, 300);
  return () => window.clearTimeout(id);
}
