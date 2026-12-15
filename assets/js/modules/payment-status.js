
const PAYMENTS_ENDPOINT = "/customer/payments";

const VALID_PAYMENT_STATUSES = [
    "pending",
    "processing",
    "success",
    "paid",
    "failed",
    "cancelled",
    "expired",
    "refunded"
];

export async function getPayment(api, paymentId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!paymentId) throw new Error("A payment ID is required.");

    const response = await api.get(
        `${PAYMENTS_ENDPOINT}/${encodeURIComponent(paymentId)}`,
        options
    );

    return response?.data ?? response;
}

export async function verifyPaymentStatus(api, paymentId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!paymentId) throw new Error("A payment ID is required.");

    const response = await api.get(
        `${PAYMENTS_ENDPOINT}/${encodeURIComponent(paymentId)}/status`,
        options
    );

    return response?.data ?? response;
}

export function normalizePaymentStatus(value) {
    const status = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return VALID_PAYMENT_STATUSES.includes(status)
        ? status
        : "unknown";
}

export function isPaymentConfirmed(payment) {
    const status = normalizePaymentStatus(payment?.status);

    return (
        payment?.verified === true &&
        ["success", "paid"].includes(status)
    );
}

export function getPaymentStatusMessage(payment) {
    const status = normalizePaymentStatus(payment?.status);

    const messages = {
        pending: "Your payment is awaiting confirmation.",
        processing: "Your payment is being processed.",
        success: "Your payment has been confirmed.",
        paid: "Your payment has been confirmed.",
        failed: "The payment was unsuccessful.",
        cancelled: "The payment was cancelled.",
        expired: "The payment request has expired.",
        refunded: "The payment has been refunded.",
        unknown: "Payment status is not currently available."
    };

    return messages[status];
}

export { VALID_PAYMENT_STATUSES };
