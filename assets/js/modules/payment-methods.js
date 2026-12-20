/**
 * SIR KONG RIDES — supported checkout payment methods.
 * The two currently selected Uganda Mobile Money methods are exposed here
 * until the backend provides a merchant-specific methods catalogue.
 */
export const PAYMENT_METHODS = Object.freeze([
    Object.freeze({
        id: "mtn",
        name: "MTN Mobile Money",
        description: "Pay using your MTN Mobile Money number.",
        provider: "mtn",
        enabled: true,
        requiresPhoneNumber: true,
        supportedCurrencies: ["UGX"]
    }),
    Object.freeze({
        id: "airtel",
        name: "Airtel Money",
        description: "Pay using your Airtel Money number.",
        provider: "airtel",
        enabled: true,
        requiresPhoneNumber: true,
        supportedCurrencies: ["UGX"]
    })
]);

export async function getPaymentMethods(loader) {
    // Use a configured backend catalogue when a loader is supplied.
    // Otherwise return the two methods explicitly selected for this rollout.
    if (typeof loader !== "function") return [...PAYMENT_METHODS];

    const response = await loader();
    const normalized = normalizePaymentMethods(response?.data ?? response);
    return normalized.filter(method =>
        PAYMENT_METHODS.some(configured => configured.id === method.id)
    );
}

export function normalizePaymentMethods(response) {
    const methods = Array.isArray(response)
        ? response
        : Array.isArray(response?.methods)
            ? response.methods
            : null;

    if (!methods) {
        throw new Error("The backend did not return a valid payment-method list.");
    }

    return methods
        .filter(method => method && method.enabled === true)
        .map(method => ({
            id: String(method.id || method.code || "").toLowerCase(),
            name: String(method.name || method.label || "Payment method"),
            description: String(method.description || ""),
            provider: String(method.provider || method.id || method.code || "").toLowerCase(),
            enabled: true,
            requiresPhoneNumber: method.requiresPhoneNumber !== false,
            requiresRedirect: method.requiresRedirect === true,
            supportedCurrencies: Array.isArray(method.supportedCurrencies)
                ? method.supportedCurrencies
                : []
        }))
        .filter(method => PAYMENT_METHODS.some(configured => configured.id === method.id));
}

export function findPaymentMethod(methods = PAYMENT_METHODS, methodId) {
    return methods.find(method => method.id === String(methodId || "").toLowerCase()) || null;
}

export function isCurrencySupported(method, currency) {
    if (!method || !currency) return false;
    return method.supportedCurrencies.includes(String(currency).toUpperCase());
}
