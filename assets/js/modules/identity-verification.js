
const IDENTITY_ENDPOINT = "/customer/identity";

const ALLOWED_DOCUMENT_TYPES = [
    "national_id",
    "passport"
];

export async function getIdentityVerification(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(IDENTITY_ENDPOINT, options);
    return response?.data ?? response;
}

export async function submitIdentityVerification(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");

    validateIdentityDetails(payload);

    return api.post(IDENTITY_ENDPOINT, payload, options);
}

export async function updateIdentityVerification(api, payload, options = {}) {
    if (!api?.put) throw new Error("API client is unavailable.");

    validateIdentityDetails(payload);

    return api.put(IDENTITY_ENDPOINT, payload, options);
}

export function validateIdentityDetails(data = {}) {
    const errors = {};

    if (!ALLOWED_DOCUMENT_TYPES.includes(data.documentType)) {
        errors.documentType = "Select a supported identity document.";
    }

    if (!data.documentNumber?.trim()) {
        errors.documentNumber = "Enter the document number.";
    }

    if (!data.issuingCountry?.trim()) {
        errors.issuingCountry = "Select the issuing country.";
    }

    if (
        data.expiryDate &&
        !Number.isFinite(new Date(data.expiryDate).getTime())
    ) {
        errors.expiryDate = "Enter a valid expiry date.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function normalizeIdentityStatus(value) {
    const allowed = [
        "not_submitted",
        "pending",
        "under_review",
        "verified",
        "rejected",
        "expired",
        "resubmission_required"
    ];

    const status = String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return allowed.includes(status) ? status : "unknown";
}

export function getIdentityRejectionReason(record) {
    if (normalizeIdentityStatus(record?.status) !== "rejected") {
        return "";
    }

    return typeof record?.rejectionReason === "string"
        ? record.rejectionReason
        : "";
}

export { ALLOWED_DOCUMENT_TYPES };
