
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

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        "/service-worker.js",
        {
          scope: "/",
          updateViaCache: "none"
        }
      );

      if (config.DEBUG) {
        console.info("SIR KONG RIDES service worker registered:", registration.scope);
      }

      // Check for a new service-worker version when the app is opened.
      registration.update().catch(error => {
        if (config.DEBUG) {
          console.warn("Service worker update check failed:", error);
        }
      });
    } catch (error) {
      console.error("SIR KONG RIDES service worker registration failed:", error);
    }
  };

  if (document.readyState === "complete") {
    void register();
  } else {
    window.addEventListener("load", () => void register(), { once: true });
  }
}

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
  // header can show the correct actions. Restore the session from the refresh
  // cookie when the access token is not present, before rendering the header.
  if (!isProtectedPage(page)) {
    await auth.initialize();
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
  if (!isProtectedPage(page)) return;
  try {
    const response = await notifications.list({ limit: 100 });
    const items = Array.isArray(response?.notifications) ? response.notifications :
      Array.isArray(response?.items) ? response.items : [];
    const unreadFromItems = items.filter(item => !(
      item?.read === true || item?.isRead === true || item?.status === "read" ||
      item?.readAt != null || item?.read_at != null
    )).length;
    const rawCount = Number(response?.unreadCount ?? response?.unread_count);
    const count = Number.isFinite(rawCount) && rawCount >= 0 ? rawCount : unreadFromItems;
    document.querySelectorAll("[data-notification-count], [data-unread-count]")
      .forEach(element => {
        element.textContent = String(count);
        element.hidden = count === 0;
        element.setAttribute("aria-label", `${count} unread notifications`);
      });
    document.querySelectorAll("[data-notification-indicator]")
      .forEach(element => { element.hidden = count === 0; });
  } catch (error) {
    if (config.DEBUG) console.warn("Notification badge unavailable:", error);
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

    // Load the canonical customer profile once during app startup so the
    // saved profile photo and customer details are shared by every page.
    if (auth.user && auth.isAuthenticated) {
      try {
        const profileResponse = await api.get('/profile');
        const profile = profileResponse?.profile ||
          profileResponse?.user?.profile ||
          profileResponse?.user ||
          profileResponse?.data?.profile ||
          profileResponse?.data?.user?.profile ||
          profileResponse?.data ||
          profileResponse;

        if (profile && typeof profile === 'object') {
          auth.updateUser({
            ...auth.user,
            ...profile,
            profile,
            photoUrl: profile.photoUrl || profile.profilePhotoUrl || auth.user.photoUrl,
            profilePhotoUrl: profile.profilePhotoUrl || profile.photoUrl || auth.user.profilePhotoUrl
          });
        }
      } catch (profileError) {
        // A profile endpoint outage must not sign the customer out or block
        // navigation; /auth/me remains the authentication authority.
        if (config.DEBUG) console.warn('Shared customer profile unavailable:', profileError);
      }
    }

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

registerServiceWorker();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  void bootstrap();
}
