
/* =========================================================
   SIR KONG RIDES
   File: assets/js/validation.js
   Purpose: Shared frontend form validation
   ========================================================= */

export const validationRules = {
  required(value) {
    return String(value ?? "").trim().length > 0;
  },

  email(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
  },

  phone(value) {
    return /^[+()\d\s.-]{7,20}$/.test(String(value).trim());
  },

  password(value) {
    return String(value ?? "").length >= 8;
  },

  match(value, otherValue) {
    return String(value ?? "") === String(otherValue ?? "");
  },

  minLength(value, length) {
    return String(value ?? "").trim().length >= length;
  },

  maxLength(value, length) {
    return String(value ?? "").length <= length;
  },

  accepted(value) {
    return value === true || value === "true" || value === "on";
  }
};

export function validateField(value, rules = {}) {
  const errors = [];

  if (rules.required && !validationRules.required(value)) {
    errors.push(rules.requiredMessage || "This field is required.");
  }

  if (
    value &&
    rules.email &&
    !validationRules.email(value)
  ) {
    errors.push(rules.emailMessage || "Enter a valid email address.");
  }

  if (
    value &&
    rules.phone &&
    !validationRules.phone(value)
  ) {
    errors.push(rules.phoneMessage || "Enter a valid phone number.");
  }

  if (
    value &&
    rules.minLength &&
    !validationRules.minLength(value, rules.minLength)
  ) {
    errors.push(
      rules.minLengthMessage ||
      `Enter at least ${rules.minLength} characters.`
    );
  }

  if (
    value &&
    rules.maxLength &&
    !validationRules.maxLength(value, rules.maxLength)
  ) {
    errors.push(
      rules.maxLengthMessage ||
      `Use no more than ${rules.maxLength} characters.`
    );
  }

  if (
    rules.matches !== undefined &&
    !validationRules.match(value, rules.matches)
  ) {
    errors.push(rules.matchMessage || "The values do not match.");
  }

  if (rules.accepted && !validationRules.accepted(value)) {
    errors.push(rules.acceptedMessage || "You must accept this requirement.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function showFieldError(field, message) {
  if (!field) return;

  field.classList.add("is-invalid");
  field.setAttribute("aria-invalid", "true");

  const container =
    field.closest(".form-group, .form-field, .input-group") ||
    field.parentElement;

  if (!container) return;

  let errorElement = container.querySelector("[data-field-error]");

  if (!errorElement) {
    errorElement = document.createElement("small");
    errorElement.dataset.fieldError = "true";
    errorElement.className = "field-error";
    errorElement.setAttribute("role", "alert");
    container.appendChild(errorElement);
  }

  errorElement.textContent = message;
}

export function clearFieldError(field) {
  if (!field) return;

  field.classList.remove("is-invalid");
  field.removeAttribute("aria-invalid");

  const container =
    field.closest(".form-group, .form-field, .input-group") ||
    field.parentElement;

  container?.querySelector("[data-field-error]")?.remove();
}

export function validateForm(form) {
  if (!form) return { valid: false, errors: [] };

  const errors = [];

  form.querySelectorAll("[required]").forEach(field => {
    clearFieldError(field);

    const isCheckbox = field.type === "checkbox";
    const value = isCheckbox ? field.checked : field.value;

    const result = validateField(value, {
      required: true,
      requiredMessage: field.dataset.requiredMessage
    });

    if (!result.valid) {
      errors.push({ field, message: result.errors[0] });
      showFieldError(field, result.errors[0]);
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}

export function initializeLiveValidation(form) {
  if (!form || form.dataset.validationInitialized === "true") return;

  form.dataset.validationInitialized = "true";

  form.querySelectorAll("input, select, textarea").forEach(field => {
    const eventName = field.type === "checkbox" ? "change" : "input";

    field.addEventListener(eventName, () => {
      clearFieldError(field);
    });
  });
}

export default {
  validationRules,
  validateField,
  validateForm,
  showFieldError,
  clearFieldError,
  initializeLiveValidation
};
