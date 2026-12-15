/* =========================================================
   SIR KONG RIDES — Profile validation
   Matches src/validators/profile.validator.js.
   ========================================================= */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[1-9]\d{7,14}$/;

function normalizePhone(value) {
    return String(value || "").replace(/[\s().-]/g, "");
}

function validCalendarDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validatePersonalProfile(data = {}) {
    const errors = {};

    if (data.firstName !== undefined && !String(data.firstName).trim()) {
        errors.firstName = "Enter your first name.";
    }
    if (data.lastName !== undefined && !String(data.lastName).trim()) {
        errors.lastName = "Enter your last name.";
    }
    if (data.phone && !PHONE_PATTERN.test(normalizePhone(data.phone))) {
        errors.phone = "Enter a valid international phone number.";
    }
    if (data.dateOfBirth && !validCalendarDate(data.dateOfBirth)) {
        errors.dateOfBirth = "Enter a valid date of birth.";
    } else if (data.dateOfBirth && new Date(`${data.dateOfBirth}T00:00:00.000Z`).getTime() > Date.now()) {
        errors.dateOfBirth = "Date of birth cannot be in the future.";
    }

    for (const field of ["country", "city", "address", "postalCode", "nationality"]) {
        if (data[field] !== undefined && typeof data[field] !== "string") {
            errors[field] = `Enter a valid ${field === "postalCode" ? "postal code" : field}.`;
        }
    }

    if (data.gender && !["male", "female", "other", "prefer_not_to_say"].includes(String(data.gender).toLowerCase())) {
        errors.gender = "Select a valid gender option.";
    }

    return { valid: Object.keys(errors).length === 0, errors };
}

export function validateContactDetails(data = {}) {
    const errors = {};
    if (!String(data.email || "").trim() || !EMAIL_PATTERN.test(String(data.email).trim())) {
        errors.email = "Enter a valid email address.";
    }
    if (!String(data.phone || "").trim() || !PHONE_PATTERN.test(normalizePhone(data.phone))) {
        errors.phone = "Enter a valid international phone number.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProfileUpdate(data = {}) {
    const result = validatePersonalProfile(data);
    return { valid: result.valid, errors: result.errors };
}
