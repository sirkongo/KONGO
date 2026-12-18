import { GAS_CONFIG } from "./config.js";
import { track } from "./tracker.js";
import { safeText } from "./utils.js";

export function initErrors() {
  if (!GAS_CONFIG.trackErrors) return;
  window.addEventListener("error", event => {
    track("javascript_error", {
      message: safeText(event.message || "Resource or script error", 240),
      source: safeText(event.filename || "", 200),
      line: Number(event.lineno || 0),
      column: Number(event.colno || 0)
    });
  });
  window.addEventListener("unhandledrejection", event => {
    const reason = event.reason;
    const message = reason instanceof Error ? reason.message : String(reason ?? "Unhandled rejection");
    track("unhandled_rejection", { message: safeText(message, 240) });
  });
}
