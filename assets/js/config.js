
/* =========================================================
   SIR KONG RIDES
   File: assets/js/config.js
   Purpose: Public frontend configuration
   ========================================================= */

const APP_BASE_URL = new URL("../../", import.meta.url);
const APP_BASE_PATH = APP_BASE_URL.pathname.endsWith("/")
  ? APP_BASE_URL.pathname
  : `${APP_BASE_URL.pathname}/`;

export function getAppUrl(path = "") {
  const cleanPath = String(path).replace(/^\/+/, "");

  return `${APP_BASE_PATH}${cleanPath}`;
}

export function getSafeAppReturnUrl(returnTo, fallback = "dashboard.html") {
  if (!returnTo || typeof returnTo !== "string") {
    return getAppUrl(fallback);
  }

  try {
    const target = new URL(returnTo, window.location.origin);

    if (target.origin !== window.location.origin) {
      return getAppUrl(fallback);
    }

    const basePath = APP_BASE_PATH.endsWith("/")
      ? APP_BASE_PATH
      : `${APP_BASE_PATH}/`;

    if (!target.pathname.startsWith(basePath)) {
      return getAppUrl(fallback);
    }

    if (
      target.pathname === getAppUrl("login.html") ||
      target.pathname === getAppUrl("register.html")
    ) {
      return getAppUrl(fallback);
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return getAppUrl(fallback);
  }
}

const config = {
  APP_NAME: "SIR KONG RIDES",
  APP_URL: "https://sirkongrides.com",
  APP_BASE_PATH,

  // Set this to the deployed backend origin.
  // Example: https://your-backend.up.railway.app
  API_BASE_URL: "https://sir-kongo-backend-production.up.railway.app ",

  API_PREFIX: "/api/v1",
  API_TIMEOUT: 20000,

  // JWT access token stays in JavaScript memory.
  // Refresh token is expected in a Secure, HttpOnly cookie.
  AUTH: {
    LOGIN_PATH: "/auth/login",
    REGISTER_PATH: "/auth/register",
    REFRESH_PATH: "/auth/refresh",
    LOGOUT_PATH: "/auth/logout",
    LOGOUT_ALL_PATH: "/auth/logout-all",
    ME_PATH: "/auth/me",
    FORGOT_PASSWORD_PATH: "/auth/forgot-password",
    RESET_PASSWORD_PATH: "/auth/reset-password",
    VERIFY_EMAIL_PATH: "/auth/verify-email",
    RESEND_VERIFICATION_PATH: "/auth/resend-verification",
    SESSIONS_PATH: "/auth/sessions",

    // Configure these only if the backend implements
    // a double-submit CSRF cookie/header contract.
    CSRF_COOKIE_NAME: "",
    CSRF_HEADER_NAME: "X-CSRF-Token"
  },

  ROUTES: {
    HOME: getAppUrl("index.html"),
    LOGIN: getAppUrl("login.html"),
    DASHBOARD: getAppUrl("dashboard.html")
  },

  PROTECTED_PAGES: [
    "dashboard",
    "bookings",
    "booking-details",
    "rentals",
    "booking",
    "checkout",
    "booking-success",
    "profile",
    "verification",
    "wishlist",
    "notifications",
    "messages",
    "support",
    "settings"
  ],

  AUTH_PAGES: [
    "login",
    "register",
    "forgot-password",
    "reset-password",
    "verify-email"
  ],

  ANALYTICS: {
    ENABLED: true,
    ENDPOINT: "/analytics/events"
  },

  NOTIFICATIONS: {
    POLL_INTERVAL: 60000
  },

  DEBUG: false
};

export const API_BASE_URL = `${config.API_BASE_URL.replace(/\/+$/, "")}${config.API_PREFIX}`;

export function getApiUrl(path = "") {
  const cleanPath = String(path).replace(/^\/+/, "");
  return `${API_BASE_URL}/${cleanPath}`;
}

export function isProtectedPage(page) {
  return config.PROTECTED_PAGES.includes(page);
}

export function isAuthPage(page) {
  return config.AUTH_PAGES.includes(page);
}

export default Object.freeze(config);
