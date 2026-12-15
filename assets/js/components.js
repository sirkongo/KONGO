
/* =========================================================
   SIR KONG RIDES
   File: assets/js/components.js
   Purpose: Shared UI component initialization
   ========================================================= */

function setText(element, value) {
  if (element && value !== undefined && value !== null) {
    element.textContent = String(value);
  }
}

function initializePasswordToggles() {
  document.querySelectorAll(
    '[data-action="toggle-password"], .password-toggle'
  ).forEach(button => {
    if (button.dataset.initialized === "true") return;
    button.dataset.initialized = "true";

    button.addEventListener("click", () => {
      const targetId = button.dataset.target;
      const input = targetId
        ? document.getElementById(targetId)
        : button.parentElement?.querySelector("input");

      if (!input) return;

      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      button.setAttribute("aria-pressed", String(!showing));
      button.setAttribute(
        "aria-label",
        showing ? "Show password" : "Hide password"
      );
    });
  });
}

function initializeDismissibleAlerts() {
  document.querySelectorAll("[data-dismiss-alert]").forEach(button => {
    if (button.dataset.initialized === "true") return;
    button.dataset.initialized = "true";

    button.addEventListener("click", () => {
      const alert = button.closest(
        ".alert, [role='alert'], [data-alert]"
      );

      if (alert) alert.remove();
    });
  });
}

function initializeModals() {
  document.querySelectorAll("[data-modal-open]").forEach(button => {
    if (button.dataset.initialized === "true") return;
    button.dataset.initialized = "true";

    button.addEventListener("click", () => {
      const modal = document.getElementById(button.dataset.modalOpen);
      if (!modal) return;

      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
    });
  });

  document.querySelectorAll("[data-modal-close]").forEach(button => {
    if (button.dataset.initialized === "true") return;
    button.dataset.initialized = "true";

    button.addEventListener("click", () => {
      const modal = button.closest("[data-modal]");
      if (!modal) return;

      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
    });
  });
}

function initializeCurrentYear() {
  document.querySelectorAll("[data-current-year]").forEach(element => {
    element.textContent = String(new Date().getFullYear());
  });
}

function initializeUserLabels(user) {
  if (!user) return;

  const fullName = [
    user.firstName || user.first_name,
    user.lastName || user.last_name
  ].filter(Boolean).join(" ");

  document.querySelectorAll("[data-user-name]").forEach(element => {
    setText(element, fullName || user.name || user.email || "Customer");
  });

  document.querySelectorAll("[data-user-email]").forEach(element => {
    setText(element, user.email);
  });

  document.querySelectorAll("[data-user-avatar]").forEach(element => {
    const image = user.profilePhoto || user.profilePhotoUrl || user.avatar;

    if (image && element.tagName === "IMG") {
      element.src = image;
      element.alt = fullName || "Customer profile";
    }
  });
}

export function initializeComponents(user = null) {
  initializePasswordToggles();
  initializeDismissibleAlerts();
  initializeModals();
  initializeCurrentYear();
  initializeUserLabels(user);
}

export function updateUserComponents(user) {
  initializeUserLabels(user);
}

export default initializeComponents;
