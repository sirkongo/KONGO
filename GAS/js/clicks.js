import { GAS_CONFIG } from "./config.js";
import { track } from "./tracker.js";
import { safeText, isIgnoredElement } from "./utils.js";

function describeTarget(element) {
  const tag = element.tagName.toLowerCase();
  const anchor = element.closest("a");
  const button = element.closest("button");
  const target = anchor || button || element;
  let destination = "";
  if (anchor?.href) {
    try {
      const url = new URL(anchor.href);
      destination = `${url.origin}${url.pathname}`.slice(0, 500);
    } catch {}
  }
  return {
    tag,
    targetTag: target.tagName.toLowerCase(),
    id: safeText(target.id, 100),
    classes: safeText(typeof target.className === "string" ? target.className : "", 160),
    label: safeText(target.getAttribute("aria-label") || target.innerText || target.textContent || "", 120),
    destination,
    outbound: Boolean(anchor && anchor.hostname && anchor.hostname !== location.hostname)
  };
}

export function initClicks() {
  if (!GAS_CONFIG.trackClicks) return;
  document.addEventListener("click", event => {
    const element = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!element || isIgnoredElement(element, GAS_CONFIG.ignoredSelectors)) return;
    const target = element.closest("a,button,[role='button']") || element;
    const details = describeTarget(target);
    if (details.outbound && !GAS_CONFIG.trackOutboundLinks) return;
    track(details.outbound ? "outbound_click" : "click", details);
  }, { capture: true, passive: true });
}
