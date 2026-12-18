import { GAS_CONFIG } from "./config.js";
import { track } from "./tracker.js";

export function initPerformance() {
  if (!GAS_CONFIG.trackPerformance || !("PerformanceObserver" in window)) return;

  window.addEventListener("load", () => {
    setTimeout(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      if (nav) {
        track("page_performance", {
          domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
          loadMs: Math.round(nav.loadEventEnd),
          responseMs: Math.round(nav.responseStart),
          transferBytes: nav.transferSize || 0
        });
      }
    }, 0);
  }, { once: true });

  const observe = (type, callback) => {
    try {
      const observer = new PerformanceObserver(list => list.getEntries().forEach(callback));
      observer.observe({ type, buffered: true });
    } catch {}
  };

  observe("largest-contentful-paint", entry =>
    track("web_vital_lcp", { value: Math.round(entry.startTime) })
  );
  observe("layout-shift", entry => {
    if (!entry.hadRecentInput) track("web_vital_cls", { value: Number(entry.value.toFixed(5)) });
  });
  observe("event", entry => {
    if (entry.duration > 80) track("web_vital_interaction", {
      duration: Math.round(entry.duration),
      interactionId: entry.interactionId || 0
    });
  });
}
