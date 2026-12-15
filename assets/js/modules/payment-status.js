const PAYMENTS_ENDPOINT = "/payments";
const VALID_PAYMENT_STATUSES = [
    "pending", "processing", "successful", "succeeded", "failed",
    "cancelled", "refunded", "partially_refunded"
];

export async function getPayment(api, paymentId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!paymentId) throw new Error("A payment ID is required.");
    return api.get(`${PAYMENTS_ENDPOINT}/${encodeURIComponent(paymentId)}`, options);
}

export async function verifyPaymentStatus(api, paymentId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!paymentId) throw new Error("A payment ID is required.");
    return api.get(`${PAYMENTS_ENDPOINT}/${encodeURIComponent(paymentId)}/status`, options);
}

export function normalizePaymentStatus(value) {
    const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return VALID_PAYMENT_STATUSES.includes(status) ? status : "unknown";
}

// Payment status is read from the authenticated backend after provider webhook verification.
export function isPaymentConfirmed(payment) {
    return ["successful", "succeeded"].includes(normalizePaymentStatus(payment?.status));
}

export function getPaymentStatusMessage(payment) {
    const messages = {
        pending: "Your payment is awaiting confirmation.",
        processing: "Your payment is being processed.",
        successful: "Your payment has been confirmed by the payment service.",
        succeeded: "Your payment has been confirmed by the payment service.",
        failed: "The payment was unsuccessful.",
        cancelled: "The payment was cancelled.",
        refunded: "The payment has been refunded.",
        partially_refunded: "Part of the payment has been refunded.",
        unknown: "Payment status is not currently available."
    };
    return messages[normalizePaymentStatus(payment?.status)];
}

export { VALID_PAYMENT_STATUSES, PAYMENTS_ENDPOINT };
