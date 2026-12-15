
export function validatePasswordChange({
    currentPassword,
    newPassword,
    confirmPassword
} = {}) {
    const errors = {};

    if (!currentPassword) {
        errors.currentPassword = "Enter your current password.";
    }

    if (!newPassword) {
        errors.newPassword = "Enter a new password.";
    } else if (String(newPassword).length < 8) {
        errors.newPassword = "Use at least 8 characters.";
    }

    if (newPassword !== confirmPassword) {
        errors.confirmPassword = "The passwords do not match.";
    }

    if (
        currentPassword &&
        newPassword &&
        currentPassword === newPassword
    ) {
        errors.newPassword = "Choose a password different from the current one.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function getSecurityCapabilities(configuration = {}) {
    return {
        changePassword: configuration.changePassword === true,
        activeSessions: configuration.activeSessions === true,
        revokeSessions: configuration.revokeSessions === true,
        twoFactorAuthentication:
            configuration.twoFactorAuthentication === true,
        accountDeletion: configuration.accountDeletion === true
    };
}

export async function runSecurityAction(action, payload, handlers = {}) {
    const handler = handlers[action];

    if (typeof handler !== "function") {
        throw new Error(
            `The security action "${action}" is not configured by the backend.`
        );
    }

    return handler(payload);
}

export function clearSensitiveFields(form) {
    if (!(form instanceof HTMLFormElement)) return;

    form.querySelectorAll(
        'input[type="password"], input[autocomplete="current-password"], input[autocomplete="new-password"]'
    ).forEach(input => {
        input.value = "";
    });
}
