const PREFERENCES_ENDPOINT = "/settings";

export const DEFAULT_PREFERENCES = Object.freeze({
    language: "",
    currency: "",
    timezone: "",
    appearance: "system",
    notifications: Object.freeze({})
});

export function normalizePreferences(value = {}) {
    return {
        ...DEFAULT_PREFERENCES,
        ...value,
        notifications: {
            ...(DEFAULT_PREFERENCES.notifications || {}),
            ...(value.notifications || {})
        }
    };
}

export async function getAccountPreferences(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    return normalizePreferences(await api.get(PREFERENCES_ENDPOINT, options));
}

export async function updateAccountPreferences(api, changes, options = {}) {
    if (!api?.patch) throw new Error("API client does not support PATCH.");
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) throw new TypeError("Valid preference changes are required.");
    const allowed = ["language", "currency", "timezone", "appearance", "notifications"];
    const payload = {};
    for (const key of allowed) if (Object.hasOwn(changes, key)) payload[key] = changes[key];
    if (!Object.keys(payload).length) throw new Error("No supported preference changes were provided.");
    return normalizePreferences(await api.patch(PREFERENCES_ENDPOINT, payload, options));
}

export function validatePreferences(preferences = {}) {
    const errors = {};
    for (const key of ["language", "currency", "timezone", "appearance"]) {
        if (preferences[key] !== undefined && typeof preferences[key] !== "string") errors[key] = `Invalid ${key} preference.`;
    }
    if (preferences.currency && !/^[A-Za-z]{3}$/.test(preferences.currency)) errors.currency = "Currency must be a three-letter code.";
    if (preferences.notifications !== undefined && (!preferences.notifications || typeof preferences.notifications !== "object" || Array.isArray(preferences.notifications) || Object.values(preferences.notifications).some(value => typeof value !== "boolean"))) {
        errors.notifications = "Notification preferences must contain boolean values.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export { PREFERENCES_ENDPOINT };
