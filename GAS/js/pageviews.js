import { track, notifyNavigation } from "./tracker.js";

export function initPageViews() {
  let lastHref = location.href;
  const wrap = method => {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      queueMicrotask(() => {
        if (location.href !== lastHref) {
          lastHref = location.href;
          notifyNavigation();
        }
      });
      return result;
    };
  };
  wrap("pushState");
  wrap("replaceState");
  window.addEventListener("popstate", () => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      notifyNavigation();
    }
  });
}
