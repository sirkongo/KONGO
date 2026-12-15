
const PREFERENCES_ENDPOINT = "/customer/preferences";

const DEFAULT_PREFERENCES = Object.freeze({
    language: "",
    currency: "",
    timezone: "",
    dateFormat: "",
    emailNotifications: true,
    smsNotifications: false,
    bookingReminders: true,
    promotionalMessages: false
});

function normalizePreferences(value = {}) {
    return {
        ...DEFAULT_PREFERENCES,
        ...value
    };
}

export async function getAccountPreferences(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(PREFERENCES_ENDPOINT, options);
    return normalizePreferences(response?.data ?? response);
}

export async function updateAccountPreferences(api, changes, options = {}) {
    if (!api?.put) throw new Error("API client is unavailable.");
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
        throw new TypeError("Valid preference changes are required.");
    }

    const allowed = Object.keys(DEFAULT_PREFERENCES);
    const payload = {};

    for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
            payload[key] = changes[key];
        }
    }

    if (!Object.keys(payload).length) {
        throw new Error("No supported preference changes were provided.");
    }

    const response = await api.put(PREFERENCES_ENDPOINT, payload, options);
    return normalizePreferences(response?.data ?? response);
}

export function validatePreferences(preferences = {}) {
    const errors = {};

    if (
        preferences.language !== undefined &&
        typeof preferences.language !== "string"
    ) errors.language = "Invalid language preference.";

    if (
        preferences.currency !== undefined &&
        typeof preferences.currency !== "string"
    ) errors.currency = "Invalid currency preference.";

    for (const key of [
        "emailNotifications",
        "smsNotifications",
        "bookingReminders",
        "promotionalMessages"
    ]) {
        if (
            preferences[key] !== undefined &&
            typeof preferences[key] !== "boolean"
        ) errors[key] = "This preference must be enabled or disabled.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export { DEFAULT_PREFERENCES, normalizePreferences };
