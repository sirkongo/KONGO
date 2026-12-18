import { GAS_CONFIG } from "./config.js";
import { writeEvent } from "./firebase.js";
import { getVisitor } from "./visitor.js";
import { getSession, touchSession } from "./session.js";
import { safePageUrl, safeText, getCampaignParams } from "./utils.js";

let geo = null;
let geoStarted = false;
let initialized = false;
let currentPage = safePageUrl(GAS_CONFIG.includeQueryString);
let heartbeatTimer = null;
let lastActivitySent = 0;

function logError(message, error) {
  if (GAS_CONFIG.debug) console.warn(`[GAS] ${message}`, error || "");
}

export function getTrackingContext() {
  const visitor = getVisitor();
  const session = getSession();
  return { visitorId: visitor.visitorId, sessionId: session.sessionId, device: visitor.context };
}

export async function track(type, data = {}) {
  const visitor = getVisitor();
  const session = getSession();
  touchSession();
  const event = {
    siteId: GAS_CONFIG.siteId,
    visitorId: visitor.visitorId,
    sessionId: session.sessionId,
    type: safeText(type, 64),
    timestamp: Date.now(),
    page: safePageUrl(GAS_CONFIG.includeQueryString),
    context: visitor.context,
    data: {
      ...data,
      referrerHost: safeText(document.referrer ? new URL(document.referrer).hostname : "", 180),
      campaign: getCampaignParams(),
      geography: geo
    },
    schemaVersion: GAS_CONFIG.schemaVersion
  };
  try {
    await writeEvent(event);
    return true;
  } catch (error) {
    logError(`Could not write event "${type}". Check Realtime Database URL, Anonymous Auth and rules.`, error);
    return false;
  }
}

async function loadGeography() {
  if (!GAS_CONFIG.geolocation.enabled || geoStarted) return;
  geoStarted = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GAS_CONFIG.geolocation.timeoutMs);
  try {
    const response = await fetch(GAS_CONFIG.geolocation.endpoint, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`Geolocation HTTP ${response.status}`);
    const result = await response.json();
    geo = {
      country: safeText(result.country_name || result.country || "", 80),
      countryCode: safeText(result.country_code || "", 4),
      region: safeText(result.region || "", 100),
      city: safeText(result.city || "", 100),
      source: "ipapi.co"
    };
  } catch (error) {
    logError("Geolocation unavailable", error);
  } finally {
    clearTimeout(timeout);
  }
}

function startHeartbeat() {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      const now = Date.now();
      if (now - lastActivitySent >= GAS_CONFIG.heartbeatIntervalMs - 1000) {
        lastActivitySent = now;
        track("heartbeat", { visibility: document.visibilityState });
      }
    }
  }, GAS_CONFIG.heartbeatIntervalMs);
}

function watchActivity() {
  const activity = () => touchSession();
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(name =>
    window.addEventListener(name, activity, { passive: true })
  );
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") track("tab_visible");
  });
  window.addEventListener("pagehide", () => {
    track("session_pagehide", { page: currentPage });
  });
}

export function trackPageView(reason = "initial") {
  const nextPage = safePageUrl(GAS_CONFIG.includeQueryString);
  currentPage = nextPage;
  return track("page_view", { navigation: reason, title: safeText(document.title, 200) });
}

export function initTracker() {
  if (initialized) return;
  initialized = true;
  loadGeography().then(() => track("geography_available", { geography: geo }));
  const session = getSession();
  track(session.isNew ? "session_start" : "session_resume", {
    title: safeText(document.title, 200),
    entryPage: currentPage
  });
  trackPageView("initial");
  startHeartbeat();
  watchActivity();
}

export function notifyNavigation() {
  const next = safePageUrl(GAS_CONFIG.includeQueryString);
  if (next !== currentPage) trackPageView("history");
}
