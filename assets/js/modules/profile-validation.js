
/* =========================================================
   SIR KONG RIDES — JS
   profile-validation.js
   ========================================================= */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]{7,20}$/;

function isValidDate(value) {
    return (
        Boolean(value) &&
        Number.isFinite(new Date(value).getTime())
    );
}

function isFutureDate(value) {
    return new Date(value).getTime() > Date.now();
}

export function validatePersonalProfile(data = {}) {
    const errors = {};

    if (!data.firstName?.trim()) {
        errors.firstName = "Enter your first name.";
    }

    if (!data.lastName?.trim()) {
        errors.lastName = "Enter your last name.";
    }

    if (!data.email?.trim()) {
        errors.email = "Enter your email address.";
    } else if (!EMAIL_PATTERN.test(data.email.trim())) {
        errors.email = "Enter a valid email address.";
    }

    if (!data.phone?.trim()) {
        errors.phone = "Enter your phone number.";
    } else if (!PHONE_PATTERN.test(data.phone.trim())) {
        errors.phone = "Enter a valid phone number.";
    }

    if (
        data.dateOfBirth &&
        !isValidDate(data.dateOfBirth)
    ) {
        errors.dateOfBirth = "Enter a valid date of birth.";
    } else if (
        data.dateOfBirth &&
        isFutureDate(data.dateOfBirth)
    ) {
        errors.dateOfBirth = "Date of birth cannot be in the future.";
    }

    if (
        data.country !== undefined &&
        typeof data.country !== "string"
    ) {
        errors.country = "Select a valid country.";
    }

    if (
        data.address !== undefined &&
        typeof data.address !== "string"
    ) {
        errors.address = "Enter a valid address.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateContactDetails(data = {}) {
    const errors = {};

    if (!data.email?.trim() || !EMAIL_PATTERN.test(data.email.trim())) {
        errors.email = "Enter a valid email address.";
    }

    if (!data.phone?.trim() || !PHONE_PATTERN.test(data.phone.trim())) {
        errors.phone = "Enter a valid phone number.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateProfileUpdate(data = {}) {
    const personal = validatePersonalProfile(data);

    return {
        valid: personal.valid,
        errors: personal.errors
    };
}
