/* =========================================================
   SIR KONG RIDES — Identity verification API and validation
   Backend route: /verification/identity
   ========================================================= */

export const IDENTITY_VERIFICATION_ENDPOINT = "/verification/identity";
export const IDENTITY_DOCUMENT_PURPOSE = "private_identity_documents";

const ALLOWED_DOCUMENT_TYPES = Object.freeze(["national_id", "passport"]);

export async function getIdentityVerification(api, options = {}) {
    if (typeof api?.get !== "function") throw new Error("API client is unavailable.");
    const response = await api.get("/verification/status", options);
    const status = response?.identity ?? response?.verification?.identity ?? "not_submitted";
    return typeof status === "string" ? { status } : status;
}

export async function submitIdentityVerification(api, payload, options = {}) {
    if (typeof api?.post !== "function") throw new Error("API client is unavailable.");
    const validation = validateIdentityDetails(payload);
    if (!validation.valid) {
        const error = new Error("Identity verification details are invalid.");
        error.validation = validation;
        throw error;
    }
    return api.post(IDENTITY_VERIFICATION_ENDPOINT, payload, options);
}

export async function updateIdentityVerification(api, payload, options = {}) {
    // The backend exposes POST for a new submission, not PUT for updates.
    return submitIdentityVerification(api, payload, options);
}

export function validateIdentityDetails(data = {}) {
    const errors = {};
    if (!ALLOWED_DOCUMENT_TYPES.includes(data.documentType)) errors.documentType = "Select a supported identity document.";
    if (typeof data.documentNumber !== "string" || data.documentNumber.trim().length < 3 || data.documentNumber.trim().length > 100) {
        errors.documentNumber = "Enter a valid identity document number.";
    }
    if (typeof data.issuingCountry !== "string" || !data.issuingCountry.trim() || data.issuingCountry.trim().length > 100) {
        errors.issuingCountry = "Select the issuing country.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export function normalizeIdentityStatus(value) {
    const allowed = ["not_submitted", "pending", "under_review", "verified", "rejected", "expired", "resubmission_required"];
    const status = String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return allowed.includes(status) ? status : "unknown";
}

export function getIdentityRejectionReason(record) {
    if (normalizeIdentityStatus(record?.status) !== "rejected") return "";
    return typeof record?.rejectionReason === "string" ? record.rejectionReason : "";
}

export { ALLOWED_DOCUMENT_TYPES };
