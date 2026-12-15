
const PAYMENTS_ENDPOINT = "/customer/payments";

export async function createPayment(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");

    if (!payload?.bookingId) {
        throw new Error("A booking reference is required for payment.");
    }

    if (!payload?.paymentMethodId) {
        throw new Error("Select a supported payment method.");
    }

    // Never submit raw card details from this frontend module.
    const safePayload = {
        bookingId: payload.bookingId,
        paymentMethodId: payload.paymentMethodId,
        returnUrl: payload.returnUrl || undefined
    };

    return api.post(PAYMENTS_ENDPOINT, safePayload, options);
}

export function getPaymentRedirectUrl(response) {
    const urlValue =
        response?.data?.redirectUrl ||
        response?.redirectUrl;

    if (!urlValue) return null;

    try {
        const url = new URL(urlValue);

        if (url.protocol !== "https:") return null;

        return url.href;
    } catch {
        return null;
    }
}

export function redirectToPaymentProvider(response) {
    const url = getPaymentRedirectUrl(response);

    if (!url) {
        throw new Error("The payment provider did not return a valid redirect URL.");
    }

    location.assign(url);
}

export function preventDuplicatePaymentAttempt(state = {}) {
    if (state.processing === true) {
        throw new Error("A payment request is already being processed.");
    }

    return {
        ...state,
        processing: true
    };
}
