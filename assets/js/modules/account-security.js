const AUTH_ENDPOINT = "/auth";

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword } = {}) {
    const errors = {};
    if (!currentPassword) errors.currentPassword = "Enter your current password.";
    if (!newPassword) errors.newPassword = "Enter a new password.";
    else if (String(newPassword).length < 12) errors.newPassword = "Use at least 12 characters.";
    if (newPassword !== confirmPassword) errors.confirmPassword = "The passwords do not match.";
    if (currentPassword && newPassword && currentPassword === newPassword) errors.newPassword = "Choose a password different from the current one.";
    return { valid: Object.keys(errors).length === 0, errors };
}

export function getSecurityCapabilities(configuration = {}) {
    return {
        changePassword: configuration.changePassword === true,
        activeSessions: configuration.activeSessions === true,
        revokeSessions: configuration.revokeSessions === true,
        twoFactorAuthentication: configuration.twoFactorAuthentication === true,
        accountDeletion: configuration.accountDeletion === true
    };
}

export async function getActiveSessions(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    const response = await api.get(`${AUTH_ENDPOINT}/sessions`, options);
    return response?.sessions || [];
}

export async function revokeSession(api, sessionId, options = {}) {
    if (!api?.delete) throw new Error("API client is unavailable.");
    if (!sessionId) throw new Error("A session ID is required.");
    return api.delete(`${AUTH_ENDPOINT}/sessions/${encodeURIComponent(sessionId)}`, options);
}

export async function revokeAllSessions(api, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    return api.post(`${AUTH_ENDPOINT}/logout-all`, {}, options);
}

export async function runSecurityAction(action, payload, handlers = {}) {
    const handler = handlers[action];
    if (typeof handler !== "function") throw new Error(`The security action "${action}" is not configured by the backend.`);
    return handler(payload);
}

export function clearSensitiveFields(form) {
    if (!(form instanceof HTMLFormElement)) return;
    form.querySelectorAll('input[type="password"], input[autocomplete="current-password"], input[autocomplete="new-password"]').forEach(input => { input.value = ""; });
}

export { AUTH_ENDPOINT };
