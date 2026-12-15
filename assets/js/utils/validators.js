/* =========================================================
   SIR KONG RIDES
   File: assets/js/utils/validators.js
   Purpose: Reusable frontend validation functions.
   ========================================================= */

import {
    LIMITS,
    SUPPORTED_IMAGE_TYPES,
    SUPPORTED_DOCUMENT_TYPES
} from "./constants.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

const PHONE_PATTERN = /^\+?[0-9\s().-]{7,20}$/;

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u;

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:"]);

function normalizeString(value) {
    return String(value ?? "").trim();
}

export function isRequired(value) {
    if (value === null || value === undefined) {
        return false;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    return true;
}

export function isValidEmail(value) {
    const email = normalizeString(value);

    return (
        email.length <= LIMITS.MAX_EMAIL_LENGTH &&
        EMAIL_PATTERN.test(email)
    );
}

export function isValidPhone(value) {
    const phone = normalizeString(value);

    if (!phone || phone.length > LIMITS.MAX_PHONE_LENGTH) {
        return false;
    }

    const digits = phone.replace(/\D/g, "");

    return (
        PHONE_PATTERN.test(phone) &&
        digits.length >= 7 &&
        digits.length <= 15
    );
}

export function isValidName(value, options = {}) {
    const {
        minLength = LIMITS.MIN_NAME_LENGTH,
        maxLength = LIMITS.MAX_NAME_LENGTH
    } = options;

    const name = normalizeString(value);

    return (
        name.length >= minLength &&
        name.length <= maxLength &&
        NAME_PATTERN.test(name)
    );
}

export function isValidPassword(value) {
    const password = String(value ?? "");

    return (
        password.length >= LIMITS.MIN_PASSWORD_LENGTH &&
        password.length <= LIMITS.MAX_PASSWORD_LENGTH
    );
}

export function isStrongPassword(value) {
    const password = String(value ?? "");

    if (!isValidPassword(password)) {
        return false;
    }

    return (
        /[a-z]/.test(password) &&
        /[A-Z]/.test(password) &&
        /\d/.test(password)
    );
}

export function passwordsMatch(password, confirmation) {
    return (
        typeof password === "string" &&
        typeof confirmation === "string" &&
        password.length > 0 &&
        password === confirmation
    );
}

export function isValidUrl(value, options = {}) {
    const {
        allowHttp = true,
        allowHttps = true
    } = options;

    try {
        const url = new URL(normalizeString(value));

        if (!SAFE_URL_PROTOCOLS.has(url.protocol)) {
            return false;
        }

        if (!allowHttp && url.protocol === "http:") {
            return false;
        }

        if (!allowHttps && url.protocol === "https:") {
            return false;
        }

        return Boolean(url.hostname);
    } catch {
        return false;
    }
}

export function isValidDate(value) {
    if (!value) {
        return false;
    }

    const date = value instanceof Date ? value : new Date(value);

    return !Number.isNaN(date.getTime());
}

export function isFutureDate(value, options = {}) {
    const {
        allowToday = false
    } = options;

    if (!isValidDate(value)) {
        return false;
    }

    const date = new Date(value);
    const now = new Date();

    if (allowToday) {
        date.setHours(23, 59, 59, 999);
        now.setHours(0, 0, 0, 0);

        return date >= now;
    }

    return date.getTime() > Date.now();
}

export function isPastDate(value) {
    if (!isValidDate(value)) {
        return false;
    }

    return new Date(value).getTime() < Date.now();
}

export function isValidDateRange(startDate, endDate, options = {}) {
    const {
        requireFutureStart = false,
        allowSameDay = false
    } = options;

    if (!isValidDate(startDate) || !isValidDate(endDate)) {
        return false;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (requireFutureStart && !isFutureDate(start, { allowToday: true })) {
        return false;
    }

    if (allowSameDay) {
        return end >= start;
    }

    return end > start;
}

export function isValidRentalType(value) {
    return ["self-drive", "chauffeur"].includes(
        normalizeString(value).toLowerCase()
    );
}

export function isValidFile(file, options = {}) {
    if (!file || typeof file !== "object") {
        return {
            valid: false,
            reason: "No file was selected."
        };
    }

    const {
        allowedTypes = SUPPORTED_DOCUMENT_TYPES,
        maxSize = LIMITS.MAX_IDENTITY_DOCUMENT_SIZE
    } = options;

    if (!allowedTypes.includes(file.type)) {
        return {
            valid: false,
            reason: "This file type is not supported."
        };
    }

    if (!Number.isFinite(file.size) || file.size <= 0) {
        return {
            valid: false,
            reason: "The selected file is empty or invalid."
        };
    }

    if (file.size > maxSize) {
        return {
            valid: false,
            reason: `The file must not exceed ${Math.round(maxSize / 1024 / 1024)} MB.`
        };
    }

    return {
        valid: true,
        reason: ""
    };
}

export function isValidImage(file, options = {}) {
    return isValidFile(file, {
        allowedTypes: SUPPORTED_IMAGE_TYPES,
        maxSize: LIMITS.MAX_IMAGE_SIZE,
        ...options
    });
}

export function isValidIdentityDocument(file, options = {}) {
    return isValidFile(file, {
        allowedTypes: SUPPORTED_DOCUMENT_TYPES,
        maxSize: LIMITS.MAX_IDENTITY_DOCUMENT_SIZE,
        ...options
    });
}

export function isValidMessage(value, options = {}) {
    const {
        maxLength = LIMITS.MAX_MESSAGE_LENGTH
    } = options;

    const message = normalizeString(value);

    return message.length > 0 && message.length <= maxLength;
}

export function isValidSearchQuery(value, options = {}) {
    const {
        maxLength = LIMITS.MAX_SEARCH_LENGTH
    } = options;

    const query = normalizeString(value);

    return query.length <= maxLength;
}

export function isValidPositiveNumber(value) {
    if (value === "" || value === null || value === undefined) {
        return false;
    }

    const number = Number(value);

    return Number.isFinite(number) && number > 0;
}

export function isValidNonNegativeNumber(value) {
    if (value === "" || value === null || value === undefined) {
        return false;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0;
}

export function isValidInteger(value, options = {}) {
    const {
        min = Number.MIN_SAFE_INTEGER,
        max = Number.MAX_SAFE_INTEGER
    } = options;

    const number = Number(value);

    return (
        Number.isSafeInteger(number) &&
        number >= min &&
        number <= max
    );
}

export function isChecked(value) {
    return value === true || value === "true" || value === 1;
}

export function validateRequiredFields(data, fields = []) {
    const errors = {};

    for (const field of fields) {
        if (!isRequired(data?.[field])) {
            errors[field] = "This field is required.";
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateRegistration(data = {}) {
    const errors = {};

    if (!isValidName(data.firstName)) {
        errors.firstName = "Enter a valid first name.";
    }

    if (!isValidName(data.lastName)) {
        errors.lastName = "Enter a valid last name.";
    }

    if (!isValidEmail(data.email)) {
        errors.email = "Enter a valid email address.";
    }

    if (data.phone && !isValidPhone(data.phone)) {
        errors.phone = "Enter a valid phone number.";
    }

    if (!isStrongPassword(data.password)) {
        errors.password =
            "Use at least 8 characters, including uppercase, lowercase and a number.";
    }

    if (!passwordsMatch(data.password, data.confirmPassword)) {
        errors.confirmPassword = "Your passwords do not match.";
    }

    if (!isChecked(data.termsAccepted)) {
        errors.termsAccepted = "You must accept the terms and conditions.";
    }

    if (!isChecked(data.privacyAccepted)) {
        errors.privacyAccepted = "You must accept the privacy policy.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateBookingDates(pickupDate, returnDate) {
    const errors = {};

    if (!isValidDate(pickupDate)) {
        errors.pickupDate = "Select a valid pickup date.";
    } else if (!isFutureDate(pickupDate, { allowToday: true })) {
        errors.pickupDate = "The pickup date cannot be in the past.";
    }

    if (!isValidDate(returnDate)) {
        errors.returnDate = "Select a valid return date.";
    } else if (
        isValidDate(pickupDate) &&
        !isValidDateRange(pickupDate, returnDate)
    ) {
        errors.returnDate = "The return date must be after the pickup date.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export default {
    isRequired,
    isValidEmail,
    isValidPhone,
    isValidName,
    isValidPassword,
    isStrongPassword,
    passwordsMatch,
    isValidUrl,
    isValidDate,
    isFutureDate,
    isPastDate,
    isValidDateRange,
    isValidRentalType,
    isValidFile,
    isValidImage,
    isValidIdentityDocument,
    isValidMessage,
    isValidSearchQuery,
    isValidPositiveNumber,
    isValidNonNegativeNumber,
    isValidInteger,
    isChecked,
    validateRequiredFields,
    validateRegistration,
    validateBookingDates
};