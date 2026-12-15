
/* =========================================================
   SIR KONG RIDES
   File: assets/js/navigation.js
   Purpose: Global navigation behavior
   ========================================================= */

import auth from "./auth.js";
import config from "./config.js";

function closeNavigation() {
  document.body.classList.remove(
    "navigation-open",
    "menu-open",
    "sidebar-open"
  );

  document.querySelectorAll(
    ".mobile-menu-toggle, [data-action='toggle-navigation']"
  ).forEach(button => {
    button.setAttribute("aria-expanded", "false");
  });

  const navigation = document.querySelector(
    "#primary-navigation, [data-primary-navigation]"
  );

  navigation?.setAttribute("aria-hidden", "true");
}

function toggleNavigation(button) {
  const isOpen = document.body.classList.contains("navigation-open");

  document.body.classList.toggle("navigation-open", !isOpen);
  document.body.classList.toggle("menu-open", !isOpen);

  button.setAttribute("aria-expanded", String(!isOpen));

  const navigation = document.querySelector(
    "#primary-navigation, [data-primary-navigation]"
  );

  navigation?.setAttribute("aria-hidden", String(isOpen));
}

function initializeMenuToggles() {
  document.querySelectorAll(
    ".mobile-menu-toggle, [data-action='toggle-navigation']"
  ).forEach(button => {
    if (button.dataset.navigationInitialized === "true") return;
    button.dataset.navigationInitialized = "true";

    button.addEventListener("click", () => toggleNavigation(button));
  });

  document.querySelectorAll(
    "[data-navigation-close], .navigation-overlay"
  ).forEach(element => {
    if (element.dataset.navigationInitialized === "true") return;
    element.dataset.navigationInitialized = "true";

    element.addEventListener("click", closeNavigation);
  });
}

function initializeActiveLinks() {
  const currentPage = document.body.dataset.page;

  if (!currentPage) return;

  document.querySelectorAll(
    "a[data-page-link], nav a[href], .sidebar a[href]"
  ).forEach(link => {
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("http")) return;

    const filename = href.split("?")[0].split("/").pop();
    const page = filename.replace(/\.html?$/i, "");

    const isActive =
      page === currentPage ||
      (currentPage === "home" && page === "index");

    if (isActive) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });
}

function initializeLogoutButtons() {
  document.querySelectorAll(
    '[data-action="logout"], [data-logout]'
  ).forEach(button => {
    if (button.dataset.logoutInitialized === "true") return;
    button.dataset.logoutInitialized = "true";

    button.addEventListener("click", async event => {
      event.preventDefault();

      if (button.dataset.loading === "true") return;

      button.dataset.loading = "true";
      button.setAttribute("aria-busy", "true");

      try {
        await auth.logout();
      } catch (error) {
        console.error("Logout failed:", error);
        auth.clear();
        window.location.assign(config.ROUTES.LOGIN);
      } finally {
        button.dataset.loading = "false";
        button.removeAttribute("aria-busy");
      }
    });
  });
}

function initializeNavigationLinks() {
  document.querySelectorAll("nav a, .sidebar a").forEach(link => {
    if (link.dataset.navigationLinkInitialized === "true") return;
    link.dataset.navigationLinkInitialized = "true";

    link.addEventListener("click", () => {
      if (window.matchMedia("(max-width: 900px)").matches) {
        closeNavigation();
      }
    });
  });
}

export function initializeNavigation() {
  initializeMenuToggles();
  initializeActiveLinks();
  initializeLogoutButtons();
  initializeNavigationLinks();
}

export function refreshNavigation() {
  initializeActiveLinks();
}

export default initializeNavigation;
