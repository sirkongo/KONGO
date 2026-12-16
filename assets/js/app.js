
/* =========================================================
   SIR KONG RIDES
   File: assets/js/app.js
   Purpose: Single frontend application entry point
   ========================================================= */

import config, {
  isProtectedPage,
  isAuthPage,
  getAppUrl,
  getSafeAppReturnUrl
} from "./config.js";

import api from "./api.js";
import auth from "./auth.js";
import { initializeComponents } from "./components.js";
import { initializeNavigation } from "./navigation.js";
import notifications from "./notifications.js";
import analytics from "./analytics.js";

const pageRegistry = {
  home: () => import("./pages/home.js"),
  fleet: () => import("./pages/fleet.js"),
  vehicle: () => import("./pages/vehicle.js"),
  about: () => import("./pages/about.js"),
  services: () => import("./pages/services.js"),
  destinations: () => import("./pages/destinations.js"),
  contact: () => import("./pages/contact.js"),
  faq: () => import("./pages/faq.js"),
  terms: () => import("./pages/terms.js"),
  privacy: () => import("./pages/privacy.js"),

  login: () => import("./pages/login.js"),
  register: () => import("./pages/register.js"),
  "forgot-password": () => import("./pages/forgot-password.js"),
  "reset-password": () => import("./pages/reset-password.js"),

  dashboard: () => import("./pages/dashboard.js"),
  bookings: () => import("./pages/bookings.js"),
  "booking-details": () => import("./pages/booking-details.js"),
  rentals: () => import("./pages/rentals.js"),
  booking: () => import("./pages/booking.js"),
  checkout: () => import("./pages/checkout.js"),
  "booking-success": () => import("./pages/booking-success.js"),
  profile: () => import("./pages/profile.js"),
  verification: () => import("./pages/verification.js"),
  wishlist: () => import("./pages/wishlist.js"),
  notifications: () => import("./pages/notifications.js"),
  messages: () => import("./pages/messages.js"),
  support: () => import("./pages/support.js"),
  settings: () => import("./pages/settings.js")
};

function getCurrentPage() {
  return document.body?.dataset.page || "home";
}

function showApplicationError(message) {
  let container = document.querySelector("[data-app-error]");

  if (!container) {
    container = document.createElement("div");
    container.dataset.appError = "true";
    container.className = "app-error";
    container.setAttribute("role", "alert");

    const main = document.querySelector("main") || document.body;
    main.prepend(container);
  }

  container.textContent = message;
  container.hidden = false;
}

function redirectToLogin() {
  const currentUrl = new URL(window.location.href);
  const returnTo =
    currentUrl.pathname + currentUrl.search + currentUrl.hash;

  const loginUrl = new URL(
    config.ROUTES.LOGIN,
    window.location.origin
  );

  loginUrl.searchParams.set("returnTo", returnTo);

  window.location.replace(loginUrl.toString());
}

function getSafeReturnUrl() {
  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get("returnTo");

  return getSafeAppReturnUrl(
    returnTo,
    "dashboard.html"
  );
}

async function enforceAuthentication(page) {
  // Public pages also need the current authentication state so their shared
  // header can show the correct actions. Do not attempt a cookie refresh when
  // there is no stored access token; this avoids invalid-refresh requests for
  // visitors who are simply browsing while logged out.
  if (!isProtectedPage(page)) {
    await auth.initialize({ refreshIfMissing: false });
    return true;
  }

  const user = await auth.initialize();

  if (!user || !auth.isAuthenticated) {
    redirectToLogin();
    return false;
  }

  return true;
}

async function redirectAuthenticatedAuthPage(page) {
  if (!isAuthPage(page)) {
    return false;
  }

  // Authentication was already initialized during bootstrap. Reuse that
  // result instead of sending a second /auth/me request on auth pages.
  const user = auth.user;

  if (user && auth.isAuthenticated && (page === "login" || page === "register")) {
    window.location.replace(getSafeReturnUrl());
    return true;
  }

  return false;
}

async function initializeNotificationBadges(page) {
  // Do not call the notification endpoint on every public page.
  if (!isProtectedPage(page)) return;

  try {
    const response = await notifications.list({ limit: 1 });

    const count =
      Number(response?.unreadCount) ||
      Number(response?.meta?.unreadCount) ||
      0;

    document.querySelectorAll(
      "[data-notification-count], [data-unread-count]"
    ).forEach(element => {
      element.textContent = String(count);
      element.hidden = count === 0;
    });
  } catch (error) {
    if (config.DEBUG) {
      console.warn("Notification badge unavailable:", error);
    }
  }
}

async function initializePage(page) {
  const loader = pageRegistry[page];

  if (!loader) {
    if (config.DEBUG) {
      console.warn(`No page controller registered for "${page}".`);
    }
    return;
  }

  const module = await loader();

  const initialize =
    module.init ||
    module.initialize ||
    module.default;

  if (typeof initialize === "function") {
    await initialize({
      api,
      auth,
      config,
      page,
      user: auth.user
    });
  }
}

async function bootstrap() {
  const page = getCurrentPage();

  try {
    // Authentication is initialized before customer-only UI.
    const allowed = await enforceAuthentication(page);
    if (!allowed) return;

    const redirected = await redirectAuthenticatedAuthPage(page);
    if (redirected) return;

    initializeComponents(auth.user);
    initializeNavigation();

    analytics.initialize();

    await initializeNotificationBadges(page);
    await initializePage(page);

    document.documentElement.classList.add("app-ready");
    document.dispatchEvent(
      new CustomEvent("sirkong:app-ready", {
        detail: {
          page,
          user: auth.user
        }
      })
    );
  } catch (error) {
    console.error("SIR KONG RIDES application initialization failed:", error);

    showApplicationError(
      "We couldn't load this page right now. Please refresh and try again."
    );
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  void bootstrap();
}
