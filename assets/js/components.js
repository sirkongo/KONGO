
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

function initializePublicAuthActions(user) {
  const authenticated = Boolean(user);
  document.querySelectorAll('a[href], button[data-auth-action]').forEach(control => {
      const href = control.getAttribute('href') || '';
      const explicitAction = (control.dataset.authAction || '').toLowerCase();
      let page = '';

      if (href) {
        try {
          page = new URL(href, document.baseURI).pathname
            .split('/').pop().replace(/\.html?$/i, '').toLowerCase();
        } catch {
          page = '';
        }
      }

      const action = explicitAction || page;
      const isLoginOrRegister = action === 'login' || action === 'register';
      if (!isLoginOrRegister) return;

      control.hidden = authenticated;
      if (authenticated) {
        control.style.setProperty('display', 'none', 'important');
        control.setAttribute('aria-hidden', 'true');
        control.setAttribute('tabindex', '-1');
      } else {
        control.style.removeProperty('display');
        control.removeAttribute('aria-hidden');
        control.removeAttribute('tabindex');
      }
    });
}

function initializeUserLabels(user) {
  if (!user) return;

  const profile = user.profile || user.customerProfile || user;
  const fullName = [
    profile.firstName || profile.first_name || user.firstName || user.first_name,
    profile.lastName || profile.last_name || user.lastName || user.last_name
  ].filter(Boolean).join(' ');

  document.querySelectorAll('[data-user-name]').forEach(element => {
    setText(element, fullName || profile.fullName || user.name || user.email || 'Customer');
  });

  document.querySelectorAll('[data-user-email]').forEach(element => {
    setText(element, profile.email || user.email || '');
  });

  const photo = profile.photoUrl || profile.profilePhotoUrl || profile.avatarUrl ||
    user.photoUrl || user.profilePhotoUrl || user.profilePhoto || user.avatarUrl || user.avatar;

  if (photo) {
    document.querySelectorAll('[data-user-avatar]').forEach(element => {
      if (element.tagName === 'IMG') {
        element.src = photo;
        element.alt = fullName || 'Customer profile';
        element.dataset.profilePhotoLoaded = 'true';
      } else {
        element.style.backgroundImage = `url("${String(photo).replace(/["\\]/g, '')}")`;
      }
    });
  }
}

export function initializeComponents(user = null) {
  initializePasswordToggles();
  initializeDismissibleAlerts();
  initializeModals();
  initializeCurrentYear();
  initializeUserLabels(user);
  initializePublicAuthActions(user);
}

export function updateUserComponents(user) {
  initializeUserLabels(user);
  initializePublicAuthActions(user);
}

export default initializeComponents;
