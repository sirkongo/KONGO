export function safePageUrl(includeQuery = false) {
  try {
    const url = new URL(location.href);
    url.hash = "";
    if (!includeQuery) url.search = "";
    return url.href.slice(0, 1500);
  } catch {
    return "/";
  }
}

export function safeText(value, max = 160) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

export function randomId(prefix = "") {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return prefix + Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

export function getStoredId(key, prefix) {
  try {
    let value = localStorage.getItem(key);
    if (!value) {
      value = randomId(prefix);
      localStorage.setItem(key, value);
    }
    return value;
  } catch {
    return randomId(prefix);
  }
}

export function getDeviceContext() {
  const ua = navigator.userAgent || "";
  const mobile = /Android|iPhone|iPod|Mobile/i.test(ua);
  const tablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  let browser = "Other";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\//i.test(ua)) browser = "Opera";
  else if (/CriOS|Chrome\//i.test(ua)) browser = "Chrome";
  else if (/FxiOS|Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome|CriOS/i.test(ua)) browser = "Safari";

  let os = "Other";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return {
    deviceType: tablet ? "tablet" : mobile ? "mobile" : "desktop",
    browser,
    operatingSystem: os,
    language: safeText(navigator.language || "unknown", 24),
    screen: `${screen.width || 0}x${screen.height || 0}`,
    viewport: `${innerWidth || 0}x${innerHeight || 0}`,
    timezone: safeText(Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown", 80)
  };
}

export function getCampaignParams() {
  const p = new URLSearchParams(location.search);
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  return Object.fromEntries(keys.filter(k => p.has(k)).map(k => [k, safeText(p.get(k), 120)]));
}

export function isIgnoredElement(element, selectors = []) {
  if (!(element instanceof Element)) return true;
  return selectors.some(selector => {
    try { return element.closest(selector) !== null; } catch { return false; }
  });
}
