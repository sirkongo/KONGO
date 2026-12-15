const STATUS_LABELS = Object.freeze({
    draft: "Draft",
    pending: "Pending",
    awaiting_payment: "Awaiting payment",
    confirmed: "Confirmed",
    scheduled: "Scheduled",
    active: "Active",
    completed: "Completed",
    cancelled: "Cancelled",
    rejected: "Rejected",
    expired: "Expired",
    unknown: "Status unavailable"
});

const PAYMENT_LABELS = Object.freeze({
    unpaid: "Payment not completed",
    pending: "Payment pending",
    processing: "Payment processing",
    successful: "Paid",
    succeeded: "Paid",
    paid: "Paid",
    failed: "Payment failed",
    cancelled: "Payment cancelled",
    refunded: "Refunded",
    partially_refunded: "Partially refunded",
    unknown: "Payment status unavailable"
});

export function normalizeBookingStatus(value) {
    const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return Object.hasOwn(STATUS_LABELS, status) ? status : "unknown";
}

export function getBookingStatusLabel(value) {
    return STATUS_LABELS[normalizeBookingStatus(value)];
}

export function getPaymentStatusLabel(value) {
    const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return PAYMENT_LABELS[status] || PAYMENT_LABELS.unknown;
}

export function canRequestCancellation(booking) {
    if (!booking || typeof booking !== "object") return false;
    return ["draft", "pending", "awaiting_payment"].includes(normalizeBookingStatus(booking.status));
}

export function getBookingStatusView(booking = {}) {
    return {
        bookingLabel: getBookingStatusLabel(booking.status),
        paymentLabel: getPaymentStatusLabel(booking.paymentStatus),
        canCancel: canRequestCancellation(booking),
        confirmedByBackend: normalizeBookingStatus(booking.status) === "confirmed" &&
            ["paid", "successful", "succeeded"].includes(String(booking.paymentStatus || "").toLowerCase())
    };
}
