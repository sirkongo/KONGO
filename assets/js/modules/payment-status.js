/**
 * SIR KONG RIDES — payment status helpers.
 * The backend's verified status is authoritative; browser redirects alone
 * must never mark a booking as paid.
 */
const PAYMENTS_ENDPOINT = "/payments";

const STATUS_ALIASES = Object.freeze({
    completed: "successful",
    complete: "successful",
    paid: "successful",
    success: "successful",
    succeeded: "successful",
    successful: "successful",
    pending: "pending",
    processing: "processing",
    initiated: "pending",
    failed: "failed",
    cancelled: "cancelled",
    canceled: "cancelled",
    refunded: "refunded",
    partially_refunded: "partially_refunded"
});

export const VALID_PAYMENT_STATUSES = Object.freeze([
    "pending", "processing", "successful", "failed",
    "cancelled", "refunded", "partially_refunded"
]);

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
    return STATUS_ALIASES[status] || "unknown";
}

export function isPaymentConfirmed(payment) {
    const status = normalizePaymentStatus(payment?.status || payment?.paymentStatus);
    return status === "successful";
}

export function getPaymentStatusMessage(payment) {
    const messages = {
        pending: "Your payment is awaiting confirmation.",
        processing: "Your payment is being processed.",
        successful: "Your payment has been confirmed by the payment service.",
        failed: "The payment was unsuccessful. You can try again.",
        cancelled: "The payment was cancelled.",
        refunded: "The payment has been refunded.",
        partially_refunded: "Part of the payment has been refunded.",
        unknown: "Payment status is not currently available."
    };
    return messages[normalizePaymentStatus(payment?.status || payment?.paymentStatus)];
}

export { PAYMENTS_ENDPOINT };
