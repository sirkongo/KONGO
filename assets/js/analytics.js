
/* =========================================================
   SIR KONG RIDES
   File: assets/js/analytics.js
   Purpose: Privacy-conscious frontend analytics
   ========================================================= */

import config from "./config.js";
import api from "./api.js";

const eventQueue = [];
let sending = false;
let initialized = false;

const SENSITIVE_KEYS = [
  "password",
  "token",
  "authorization",
  "email",
  "phone",
  "identity",
  "passport",
  "license",
  "card",
  "payment"
];

function sanitizeProperties(properties = {}) {
  const safe = {};

  Object.entries(properties).forEach(([key, value]) => {
    const normalizedKey = key.toLowerCase();

    if (SENSITIVE_KEYS.some(item => normalizedKey.includes(item))) {
      return;
    }

    if (
      value === null ||
      ["string", "number", "boolean"].includes(typeof value)
    ) {
      safe[key] = value;
    }
  });

  return safe;
}

function createEvent(name, properties = {}) {
  return {
    event: name,
    properties: sanitizeProperties(properties),
    page: document.body?.dataset.page || "unknown",
    path: window.location.pathname,
    timestamp: new Date().toISOString()
  };
}

async function flush() {
  if (sending || !eventQueue.length || !config.ANALYTICS.ENABLED) {
    return;
  }

  sending = true;

  const batch = eventQueue.splice(0, 10);

  try {
    await api.post(
      config.ANALYTICS.ENDPOINT,
      { events: batch },
      { timeout: 10000 }
    );
  } catch (error) {
    // Keep the queue bounded. Analytics failure must not break the app.
    if (config.DEBUG) {
      console.warn("Analytics delivery failed:", error);
    }
  } finally {
    sending = false;
  }
}

export const analytics = {
  track(name, properties = {}) {
    if (!config.ANALYTICS.ENABLED || !name) return;

    eventQueue.push(createEvent(name, properties));

    if (eventQueue.length > 50) {
      eventQueue.splice(0, eventQueue.length - 50);
    }

    if (eventQueue.length >= 5) {
      void flush();
    }
  },

  pageView() {
    this.track("page_view");
  },

  initialize() {
    if (initialized || !config.ANALYTICS.ENABLED) return;
    initialized = true;

    this.pageView();

    document.addEventListener("click", event => {
      const target = event.target.closest(
        "[data-analytics-event]"
      );

      if (!target) return;

      this.track(target.dataset.analyticsEvent, {
        element: target.dataset.analyticsLabel || target.tagName.toLowerCase()
      });
    });

    window.addEventListener("online", () => {
      void flush();
    });

    window.addEventListener("pagehide", () => {
      void flush();
    });
  },

  flush
};

export default analytics;
