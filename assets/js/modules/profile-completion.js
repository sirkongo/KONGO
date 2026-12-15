/* =========================================================
   SIR KONG RIDES — Profile completion
   Mirrors the backend completion fields in profile.service.js.
   ========================================================= */

const DEFAULT_REQUIRED_FIELDS = Object.freeze([
    "firstName",
    "lastName",
    "phone",
    "country"
]);

function hasValue(value) {
    return value !== null && value !== undefined &&
        (typeof value !== "string" || value.trim().length > 0);
}

export function calculateProfileCompletion(profile = {}, requiredFields = DEFAULT_REQUIRED_FIELDS) {
    const fields = Array.isArray(requiredFields) ? requiredFields : DEFAULT_REQUIRED_FIELDS;
    const completedFields = [];
    const missingFields = [];

    for (const field of fields) {
        (hasValue(profile[field]) ? completedFields : missingFields).push(field);
    }

    const total = fields.length;
    const completed = completedFields.length;
    return {
        percentage: total === 0 ? 100 : Math.round((completed / total) * 100),
        completed,
        total,
        completedFields,
        missingFields,
        isComplete: missingFields.length === 0
    };
}

export function getProfileCompletion(profile = {}, options = {}) {
    const result = calculateProfileCompletion(
        profile,
        options.requiredFields || DEFAULT_REQUIRED_FIELDS
    );
    return {
        ...result,
        drivingVerificationRequiredForProfile: false
    };
}

export function getProfileCompletionLabel(percentage) {
    const value = Math.max(0, Math.min(100, Number(percentage) || 0));
    if (value === 100) return "Profile complete";
    if (value >= 75) return "Almost complete";
    if (value >= 40) return "Profile in progress";
    return "Complete your profile";
}

export { DEFAULT_REQUIRED_FIELDS };
