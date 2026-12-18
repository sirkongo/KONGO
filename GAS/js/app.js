import { GAS_CONFIG } from "./config.js";
import { initTracker, track } from "./tracker.js";
import { initPageViews } from "./pageviews.js";
import { initClicks } from "./clicks.js";
import { initReferrals } from "./referrals.js";
import { initPerformance } from "./performance.js";
import { initErrors } from "./errors.js";
import { initGeography } from "./geography.js";
import { initHeartbeat } from "./heartbeat.js";
import { initScrollTracking } from "./scroll.js";
import { initPrivacy } from "./privacy.js";
import { trackCustomEvent } from "./events.js";
import { hasAnalyticsConsent } from "./privacy.js";

function start() {
  if (!hasAnalyticsConsent()) {
    if (GAS_CONFIG.debug) console.info("[GAS] Analytics consent denied; tracking disabled.");
    return;
  }

  initPrivacy();
  initTracker();
  initPageViews();
  initClicks();
  initReferrals();
  initPerformance();
  initErrors();
  initGeography();
  initHeartbeat();
  initScrollTracking();

  // Small public API for optional custom events.
  window.GAS = Object.freeze({
    track: trackCustomEvent,
    pageView: () => track("page_view", { navigation: "manual" }),
    version: "1.0.0",
    siteId: GAS_CONFIG.siteId
  });

  if (GAS_CONFIG.debug) console.info("[GAS] Tracking engine initialized for", GAS_CONFIG.siteId);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start, { once: true });
} else {
  start();
}
