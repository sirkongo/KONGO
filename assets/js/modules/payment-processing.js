/**
 * SIR KONG RIDES — payment initiation helpers.
 * Payment requests stay on the existing checkout payment route.
 */
const createIdempotencyKey = () =>
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export async function createPayment(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!payload?.checkoutId) throw new Error("A checkout reference is required for payment.");
    if (!payload?.paymentMethod) throw new Error("Select a supported payment method.");

    const phoneNumber = String(payload.phoneNumber || "").trim();
    if (!phoneNumber) throw new Error("A Mobile Money phone number is required.");

    const idempotencyKey = options.idempotencyKey || createIdempotencyKey();
    const requestOptions = {
        ...options,
        headers: {
            ...(options.headers || {}),
            "Idempotency-Key": idempotencyKey
        }
    };
    delete requestOptions.idempotencyKey;

    return api.post(
        `/checkouts/${encodeURIComponent(payload.checkoutId)}/payment`,
        {
            paymentMethod: String(payload.paymentMethod).toLowerCase(),
            phoneNumber,
            returnUrl: payload.returnUrl
        },
        requestOptions
    );
}

export function getPaymentRedirectUrl(response) {
    const value = response?.handoffUrl ||
        response?.redirectUrl ||
        response?.checkoutUrl ||
        response?.data?.handoffUrl ||
        response?.data?.redirectUrl ||
        response?.data?.checkoutUrl;

    if (!value) return null;
    try {
        const url = new URL(value, globalThis.location?.origin);
        return url.protocol === "https:" ? url.href : null;
    } catch {
        return null;
    }
}

export function redirectToPaymentProvider(response) {
    const url = getPaymentRedirectUrl(response);
    if (!url) throw new Error("The payment provider did not return a valid secure handoff URL.");
    globalThis.location.assign(url);
}

export function preventDuplicatePaymentAttempt(state = {}) {
    if (state.processing === true) {
        throw new Error("A payment request is already being processed.");
    }
    return { ...state, processing: true };
}
