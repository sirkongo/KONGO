
const DRIVING_ENDPOINT = "/customer/driving";

export async function getDrivingVerification(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(DRIVING_ENDPOINT, options);
    return response?.data ?? response;
}

export async function submitDrivingVerification(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");

    validateDrivingDetails(payload);

    return api.post(DRIVING_ENDPOINT, payload, options);
}

export async function updateDrivingVerification(api, payload, options = {}) {
    if (!api?.put) throw new Error("API client is unavailable.");

    validateDrivingDetails(payload);

    return api.put(DRIVING_ENDPOINT, payload, options);
}

export async function removeDrivingVerification(api, options = {}) {
    if (!api?.delete) throw new Error("API client is unavailable.");

    return api.delete(DRIVING_ENDPOINT, options);
}

export function validateDrivingDetails(data = {}) {
    const errors = {};

    if (!data.licenceNumber?.trim()) {
        errors.licenceNumber = "Enter the driving licence number.";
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

    if (
        data.expiryDate &&
        new Date(data.expiryDate).getTime() < Date.now()
    ) {
        errors.expiryDate = "The driving licence has expired.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function normalizeDrivingStatus(value) {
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
