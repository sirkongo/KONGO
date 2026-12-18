// GAS configuration. Firebase values below are the values supplied for this project.
// The Realtime Database URL was not included in the supplied config; this is the
// conventional default URL. If Firebase Console shows a different URL, replace it.
export const firebaseConfig = {
  apiKey: "AIzaSyCCuZA40mXyb2eqKIxxnBhtZ_4HUFX2R-4",
  authDomain: "gasystem-b9339.firebaseapp.com",
  databaseURL: "https://gasystem-b9339-default-rtdb.firebaseio.com",
  projectId: "gasystem-b9339",
  storageBucket: "gasystem-b9339.firebasestorage.app",
  messagingSenderId: "1096427458147",
  appId: "1:1096427458147:web:f4ee381e6c2cda13eb3256",
  measurementId: "G-HYBQ6X58VR"
};

const hostname = typeof location !== "undefined" ? location.hostname : "unknown-site";
const normalizedHost = hostname.toLowerCase().replace(/[^a-z0-9.-]/g, "").replace(/\./g, "_");

export const GAS_CONFIG = Object.freeze({
  siteId: normalizedHost || "unknown_site",
  siteName: hostname,
  debug: false,
  schemaVersion: 1,
  heartbeatIntervalMs: 30000,
  sessionTimeoutMs: 30 * 60 * 1000,
  scrollMilestones: [25, 50, 75, 100],
  trackClicks: true,
  trackScroll: true,
  trackPerformance: true,
  trackErrors: true,
  trackOutboundLinks: true,
  // Query strings are intentionally omitted to reduce accidental capture of personal data.
  includeQueryString: false,
  geolocation: {
    enabled: true,
    endpoint: "https://ipapi.co/json/",
    timeoutMs: 4500
  },
  ignoredSelectors: [
    "[data-gas-ignore]",
    "input",
    "textarea",
    "select",
    "[contenteditable='true']",
    "[data-private]"
  ]
});
