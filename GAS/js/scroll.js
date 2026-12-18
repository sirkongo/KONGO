import { GAS_CONFIG } from "./config.js";
import { track } from "./tracker.js";

export function initScrollTracking() {
  if (!GAS_CONFIG.trackScroll) return;
  const sent = new Set();
  let scheduled = false;

  const check = () => {
    scheduled = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable <= 0 ? 100 : Math.min(100, Math.round((window.scrollY / scrollable) * 100));
    for (const milestone of GAS_CONFIG.scrollMilestones) {
      if (percent >= milestone && !sent.has(milestone)) {
        sent.add(milestone);
        track("scroll_depth", { milestone });
      }
    }
  };

  window.addEventListener("scroll", () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(check);
    }
  }, { passive: true });

  window.addEventListener("load", check, { once: true });
}
