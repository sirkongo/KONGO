const PAYMENTS_ENDPOINT = "/payments";

function createIdempotencyKey() {
    return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function createPayment(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!payload?.checkoutId) throw new Error("A checkout reference is required for payment.");
    if (!payload?.paymentMethod) throw new Error("Select a supported payment method.");

    const idempotencyKey = options.idempotencyKey || createIdempotencyKey();
    const requestOptions = {
        ...options,
        headers: { ...(options.headers || {}), "Idempotency-Key": idempotencyKey }
    };
    delete requestOptions.idempotencyKey;

    return api.post(PAYMENTS_ENDPOINT, {
        checkoutId: payload.checkoutId,
        paymentMethod: payload.paymentMethod
    }, requestOptions);
}

export function getPaymentRedirectUrl(response) {
    const value = response?.handoffUrl || response?.redirectUrl || response?.data?.handoffUrl || response?.data?.redirectUrl;
    if (!value) return null;
    try {
        const url = new URL(value);
        return url.protocol === "https:" ? url.href : null;
    } catch { return null; }
}

export function redirectToPaymentProvider(response) {
    const url = getPaymentRedirectUrl(response);
    if (!url) throw new Error("The payment provider did not return a valid secure handoff URL.");
    location.assign(url);
}

export function preventDuplicatePaymentAttempt(state = {}) {
    if (state.processing === true) throw new Error("A payment request is already being processed.");
    return { ...state, processing: true };
}

export { PAYMENTS_ENDPOINT };
