
/* =========================================================
   SIR KONG RIDES — JS
   session-manager.js
   ========================================================= */

let authAdapter = null;
let sessionCheckInProgress = null;

export function configureSessionManager(adapter) {
    if (!adapter || typeof adapter !== "object") {
        throw new TypeError("A valid authentication adapter is required.");
    }

    authAdapter = adapter;

    return true;
}

function requireAuthAdapter() {
    if (!authAdapter) {
        throw new Error(
            "Session management has not been connected to the authentication system."
        );
    }

    return authAdapter;
}

export async function getCurrentSession() {
    const adapter = requireAuthAdapter();

    if (typeof adapter.getSession !== "function") {
        throw new Error("The authentication adapter does not support session retrieval.");
    }

    return adapter.getSession();
}

export async function getCurrentCustomer() {
    const adapter = requireAuthAdapter();

    if (typeof adapter.getCurrentUser !== "function") {
        throw new Error("The authentication adapter does not support user retrieval.");
    }

    return adapter.getCurrentUser();
}

export async function isAuthenticated() {
    const adapter = requireAuthAdapter();

    if (typeof adapter.isAuthenticated === "function") {
        return Boolean(await adapter.isAuthenticated());
    }

    const session = await getCurrentSession();

    return Boolean(session?.authenticated === true);
}

export async function checkSession() {
    if (sessionCheckInProgress) {
        return sessionCheckInProgress;
    }

    sessionCheckInProgress = (async () => {
        const authenticated = await isAuthenticated();

        if (!authenticated) {
            return {
                authenticated: false,
                user: null
            };
        }

        const user = await getCurrentCustomer();

        return {
            authenticated: true,
            user
        };
    })();

    try {
        return await sessionCheckInProgress;
    } finally {
        sessionCheckInProgress = null;
    }
}

export async function requireCustomerSession(options = {}) {
    const result = await checkSession();

    if (!result.authenticated) {
        if (typeof options.onUnauthenticated === "function") {
            options.onUnauthenticated();
        }

        return false;
    }

    return result;
}

export async function logoutCustomer() {
    const adapter = requireAuthAdapter();

    if (typeof adapter.logout !== "function") {
        throw new Error("Logout is not configured in the authentication adapter.");
    }

    return adapter.logout();
}

export function clearSessionManager() {
    authAdapter = null;
    sessionCheckInProgress = null;
}
