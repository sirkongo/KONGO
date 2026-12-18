import { track } from "./tracker.js";
import { safeText } from "./utils.js";

export function trackCustomEvent(name, properties = {}) {
  const safeProperties = {};
  if (properties && typeof properties === "object" && !Array.isArray(properties)) {
    for (const [key, value] of Object.entries(properties).slice(0, 30)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        safeProperties[safeText(key, 60)] = typeof value === "string" ? safeText(value, 200) : value;
      }
    }
  }
  return track("custom_event", { name: safeText(name, 100), properties: safeProperties });
}

// Optional public API: window.GAS.track("event_name", { category: "example" })
