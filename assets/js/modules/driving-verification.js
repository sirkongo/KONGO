/* =========================================================
   SIR KONG RIDES — Driving licence verification
   Backend route: /verification/driving
   ========================================================= */

export const DRIVING_VERIFICATION_ENDPOINT = "/verification/driving";
export const DRIVING_DOCUMENT_PURPOSE = "private_driving_licence_documents";

export async function getDrivingVerification(api, options = {}) {
    if (typeof api?.get !== "function") throw new Error("API client is unavailable.");
    const response = await api.get("/verification/status", options);
    const status = response?.driving ?? response?.verification?.driving ?? "not_submitted";
    return typeof status === "string" ? { status } : status;
}

export async function submitDrivingVerification(api, payload, options = {}) {
    if (typeof api?.post !== "function") throw new Error("API client is unavailable.");
    const validation = validateDrivingDetails(payload);
    if (!validation.valid) {
        const error = new Error("Driving licence details are invalid.");
        error.validation = validation;
        throw error;
    }
    return api.post(DRIVING_VERIFICATION_ENDPOINT, payload, options);
}

export async function updateDrivingVerification(api, payload, options = {}) {
    return submitDrivingVerification(api, payload, options);
}

export async function removeDrivingVerification(api, options = {}) {
    if (typeof api?.delete !== "function") throw new Error("API client is unavailable.");
    throw new Error("The backend does not expose a customer driving-verification deletion route.");
}

export function validateDrivingDetails(data = {}) {
    const errors = {};
    if (typeof data.licenceNumber !== "string" || data.licenceNumber.trim().length < 3 || data.licenceNumber.trim().length > 100) {
        errors.licenceNumber = "Enter a valid driving licence number.";
    }
    if (typeof data.issuingCountry !== "string" || !data.issuingCountry.trim() || data.issuingCountry.trim().length > 100) {
        errors.issuingCountry = "Select the issuing country.";
    }
    const expiry = typeof data.expiryDate === "string" ? Date.parse(data.expiryDate) : NaN;
    if (!Number.isFinite(expiry) || expiry <= Date.now()) {
        errors.expiryDate = "Enter a valid future driving licence expiry date.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export function normalizeDrivingStatus(value) {
    const allowed = ["not_submitted", "pending", "under_review", "verified", "rejected", "expired", "resubmission_required"];
    const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return allowed.includes(status) ? status : "unknown";
}
