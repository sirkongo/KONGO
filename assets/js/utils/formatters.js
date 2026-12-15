/* =========================================================
   SIR KONG RIDES
   File: assets/js/utils/formatters.js
   Purpose: Reusable display and data formatting functions.
   ========================================================= */

import {
    APP,
    BOOKING_STATUS,
    PAYMENT_STATUS,
    VERIFICATION_STATUS
} from "./constants.js";

function toValidDate(value) {
    if (!value) {
        return null;
    }

    const date = value instanceof Date ? value : new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatCurrency(value, options = {}) {
    const {
        currency = APP.DEFAULT_CURRENCY,
        locale = APP.DEFAULT_LOCALE,
        minimumFractionDigits,
        maximumFractionDigits = 0
    } = options;

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    try {
        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            ...(minimumFractionDigits !== undefined
                ? { minimumFractionDigits }
                : {}),
            maximumFractionDigits
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString(locale)}`;
    }
}

export function formatNumber(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        maximumFractionDigits = 2
    } = options;

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return new Intl.NumberFormat(locale, {
        maximumFractionDigits
    }).format(number);
}

export function formatDate(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        dateStyle = "medium"
    } = options;

    const date = toValidDate(value);

    if (!date) {
        return "—";
    }

    return new Intl.DateTimeFormat(locale, {
        dateStyle
    }).format(date);
}

export function formatDateTime(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        dateStyle = "medium",
        timeStyle = "short"
    } = options;

    const date = toValidDate(value);

    if (!date) {
        return "—";
    }

    return new Intl.DateTimeFormat(locale, {
        dateStyle,
        timeStyle
    }).format(date);
}

export function formatTime(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        hour12
    } = options;

    const date = toValidDate(value);

    if (!date) {
        return "—";
    }

    return new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
        ...(hour12 !== undefined ? { hour12 } : {})
    }).format(date);
}

export function formatRelativeDate(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        numeric = "auto"
    } = options;

    const date = toValidDate(value);

    if (!date) {
        return "—";
    }

    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absoluteSeconds = Math.abs(seconds);

    const units = [
        ["year", 31536000],
        ["month", 2592000],
        ["week", 604800],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
        ["second", 1]
    ];

    const [unit, divisor] =
        units.find(([, size]) => absoluteSeconds >= size) || units.at(-1);

    const amount = Math.round(seconds / divisor);

    return new Intl.RelativeTimeFormat(locale, {
        numeric
    }).format(amount, unit);
}

export function formatPhone(value) {
    const phone = String(value ?? "").trim();

    if (!phone) {
        return "—";
    }

    return phone.replace(/\s+/g, " ");
}

export function formatFileSize(value) {
    const bytes = Number(value);

    if (!Number.isFinite(bytes) || bytes < 0) {
        return "—";
    }

    if (bytes === 0) {
        return "0 Bytes";
    }

    const units = ["Bytes", "KB", "MB", "GB", "TB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    const size = bytes / Math.pow(1024, index);

    return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDuration(minutesValue) {
    const minutes = Number(minutesValue);

    if (!Number.isFinite(minutes) || minutes < 0) {
        return "—";
    }

    const totalMinutes = Math.round(minutes);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const remainingMinutes = totalMinutes % 60;

    const parts = [];

    if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
    if (hours) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
    if (remainingMinutes) {
        parts.push(
            `${remainingMinutes} minute${remainingMinutes === 1 ? "" : "s"}`
        );
    }

    return parts.length ? parts.join(" ") : "0 minutes";
}

export function formatName(value) {
    return String(value ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/\b\p{L}/gu, character => character.toUpperCase());
}

export function formatInitials(firstName = "", lastName = "") {
    const first = String(firstName).trim();
    const last = String(lastName).trim();

    const initials = `${first.charAt(0)}${last.charAt(0)}`;

    return initials.toUpperCase() || "—";
}

export function formatStatus(value) {
    if (!value) {
        return "Unknown";
    }

    return String(value)
        .trim()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}

export function formatBookingStatus(status) {
    const knownStatuses = {
        [BOOKING_STATUS.PENDING]: "Pending",
        [BOOKING_STATUS.AWAITING_PAYMENT]: "Awaiting payment",
        [BOOKING_STATUS.CONFIRMED]: "Confirmed",
        [BOOKING_STATUS.ACTIVE]: "Active",
        [BOOKING_STATUS.COMPLETED]: "Completed",
        [BOOKING_STATUS.CANCELLED]: "Cancelled",
        [BOOKING_STATUS.REJECTED]: "Rejected",
        [BOOKING_STATUS.EXPIRED]: "Expired",
        [BOOKING_STATUS.FAILED]: "Failed"
    };

    return knownStatuses[String(status).toLowerCase()] || formatStatus(status);
}

export function formatPaymentStatus(status) {
    const knownStatuses = {
        [PAYMENT_STATUS.PENDING]: "Pending",
        [PAYMENT_STATUS.PROCESSING]: "Processing",
        [PAYMENT_STATUS.PAID]: "Paid",
        [PAYMENT_STATUS.SUCCESS]: "Successful",
        [PAYMENT_STATUS.FAILED]: "Failed",
        [PAYMENT_STATUS.CANCELLED]: "Cancelled",
        [PAYMENT_STATUS.REFUNDED]: "Refunded",
        [PAYMENT_STATUS.PARTIALLY_REFUNDED]: "Partially refunded"
    };

    return knownStatuses[String(status).toLowerCase()] || formatStatus(status);
}

export function formatVerificationStatus(status) {
    const knownStatuses = {
        [VERIFICATION_STATUS.NOT_SUBMITTED]: "Not submitted",
        [VERIFICATION_STATUS.PENDING]: "Pending",
        [VERIFICATION_STATUS.UNDER_REVIEW]: "Under review",
        [VERIFICATION_STATUS.VERIFIED]: "Verified",
        [VERIFICATION_STATUS.REJECTED]: "Rejected",
        [VERIFICATION_STATUS.RESUBMISSION_REQUIRED]: "Resubmission required"
    };

    return (
        knownStatuses[String(status).toLowerCase()] ||
        formatStatus(status)
    );
}

export function truncateText(value, maxLength = 100, suffix = "…") {
    const text = String(value ?? "").trim();

    if (text.length <= maxLength) {
        return text;
    }

    return `${text.slice(0, Math.max(0, maxLength - suffix.length)).trimEnd()}${suffix}`;
}

export function formatPercentage(value, options = {}) {
    const {
        locale = APP.DEFAULT_LOCALE,
        maximumFractionDigits = 1
    } = options;

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return new Intl.NumberFormat(locale, {
        style: "percent",
        maximumFractionDigits
    }).format(number / 100);
}

export default {
    formatCurrency,
    formatNumber,
    formatDate,
    formatDateTime,
    formatTime,
    formatRelativeDate,
    formatPhone,
    formatFileSize,
    formatDuration,
    formatName,
    formatInitials,
    formatStatus,
    formatBookingStatus,
    formatPaymentStatus,
    formatVerificationStatus,
    truncateText,
    formatPercentage
};