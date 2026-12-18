const CONSENT_KEY = "gas_analytics_consent_v1";

export function hasAnalyticsConsent() {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    // Default is enabled. Set a stored value of "denied" from your consent manager to disable.
    return value !== "denied";
  } catch {
    return true;
  }
}

export function setAnalyticsConsent(granted) {
  try { localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied"); } catch {}
}

export function initPrivacy() {
  // Integrate this with your site's consent banner if consent is legally required.
}
