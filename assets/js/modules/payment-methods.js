
export async function getPaymentMethods(loader) {
    if (typeof loader !== "function") {
        throw new Error(
            "A verified backend payment-method configuration loader is required."
        );
    }

    const response = await loader();
    return normalizePaymentMethods(response?.data ?? response);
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
            id: String(method.id || method.code || ""),
            name: String(method.name || method.label || "Payment method"),
            description: String(method.description || ""),
            provider: String(method.provider || ""),
            enabled: true,
            requiresRedirect: method.requiresRedirect === true,
            supportedCurrencies: Array.isArray(method.supportedCurrencies)
                ? method.supportedCurrencies
                : []
        }))
        .filter(method => method.id);
}

export function findPaymentMethod(methods = [], methodId) {
    return methods.find(method => method.id === methodId) || null;
}

export function isCurrencySupported(method, currency) {
    if (!method || !currency) return false;

    return method.supportedCurrencies.includes(currency);
}
