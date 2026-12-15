
/* =========================================================
   SIR KONG RIDES — JS
   verification-status.js
   ========================================================= */

const VERIFICATION_STATUSES = Object.freeze([
    "not_submitted",
    "pending",
    "under_review",
    "verified",
    "rejected",
    "expired",
    "resubmission_required"
]);

const STATUS_LABELS = Object.freeze({
    not_submitted: "Not submitted",
    pending: "Pending",
    under_review: "Under review",
    verified: "Verified",
    rejected: "Rejected",
    expired: "Expired",
    resubmission_required: "Resubmission required",
    unknown: "Status unavailable"
});

export function normalizeVerificationStatus(value) {
    const status = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return VERIFICATION_STATUSES.includes(status)
        ? status
        : "unknown";
}

export function getVerificationStatusLabel(value) {
    return STATUS_LABELS[
        normalizeVerificationStatus(value)
    ];
}

export function isVerificationApproved(value) {
    return normalizeVerificationStatus(value) === "verified";
}

export function canResubmitVerification(value) {
    return [
        "not_submitted",
        "rejected",
        "expired",
        "resubmission_required"
    ].includes(normalizeVerificationStatus(value));
}

export function getVerificationStatusView(record = {}) {
    const status = normalizeVerificationStatus(record.status);

    return {
        status,
        label: STATUS_LABELS[status],
        verified: status === "verified",
        pending: [
            "pending",
            "under_review"
        ].includes(status),
        canResubmit: canResubmitVerification(status),
        rejectionReason: status === "rejected" &&
            typeof record.rejectionReason === "string"
                ? record.rejectionReason
                : "",
        reviewedAt: record.reviewedAt || null,
        submittedAt: record.submittedAt || null
    };
}

export function getCustomerVerificationOverview({
    identity = {},
    driving = {}
} = {}) {
    const identityView = getVerificationStatusView(identity);
    const drivingView = getVerificationStatusView(driving);

    return {
        identity: identityView,
        driving: drivingView,

        // Identity policy is configured by the business/backend.
        // Driving verification remains optional for general registration.
        identityVerified: identityView.verified,
        drivingVerified: drivingView.verified,
        drivingRequiredForSelfDrive:
            driving.requiredForSelfDrive === true
    };
}

export { VERIFICATION_STATUSES, STATUS_LABELS };
