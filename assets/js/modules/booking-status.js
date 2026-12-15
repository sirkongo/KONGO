
const STATUS_LABELS = Object.freeze({
    pending: "Pending",
    confirmed: "Confirmed",
    awaiting_payment: "Awaiting payment",
    active: "Active",
    completed: "Completed",
    cancelled: "Cancelled",
    rejected: "Rejected",
    processing: "Processing",
    unknown: "Status unavailable"
});

const PAYMENT_LABELS = Object.freeze({
    pending: "Payment pending",
    processing: "Payment processing",
    success: "Paid",
    paid: "Paid",
    failed: "Payment failed",
    cancelled: "Payment cancelled",
    expired: "Payment expired",
    refunded: "Refunded",
    unknown: "Payment status unavailable"
});

export function normalizeBookingStatus(value) {
    const status = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return Object.prototype.hasOwnProperty.call(STATUS_LABELS, status)
        ? status
        : "unknown";
}

export function getBookingStatusLabel(value) {
    return STATUS_LABELS[normalizeBookingStatus(value)];
}

export function getPaymentStatusLabel(value) {
    const status = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return PAYMENT_LABELS[status] || PAYMENT_LABELS.unknown;
}

export function canRequestCancellation(booking) {
    if (!booking || typeof booking !== "object") return false;

    const status = normalizeBookingStatus(booking.status);

    return (
        booking.permissions?.canCancel === true &&
        ["pending", "confirmed", "awaiting_payment"].includes(status)
    );
}

export function getBookingStatusView(booking) {
    return {
        bookingLabel: getBookingStatusLabel(booking?.status),
        paymentLabel: getPaymentStatusLabel(booking?.paymentStatus),
        canCancel: canRequestCancellation(booking),
        confirmedByBackend: Boolean(
            booking?.confirmed === true &&
            normalizeBookingStatus(booking?.status) === "confirmed"
        )
    };
}
