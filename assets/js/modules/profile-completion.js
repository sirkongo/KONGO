
/* =========================================================
   SIR KONG RIDES — JS
   profile-completion.js
   ========================================================= */

const DEFAULT_REQUIRED_FIELDS = [
    "firstName",
    "lastName",
    "email",
    "phone",
    "dateOfBirth",
    "nationality",
    "country",
    "address"
];

function hasValue(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim().length > 0;
    return true;
}

export function calculateProfileCompletion(
    profile = {},
    requiredFields = DEFAULT_REQUIRED_FIELDS
) {
    const fields = Array.isArray(requiredFields)
        ? requiredFields
        : DEFAULT_REQUIRED_FIELDS;

    const completedFields = [];
    const missingFields = [];

    for (const field of fields) {
        const value = profile[field];

        if (hasValue(value)) {
            completedFields.push(field);
        } else {
            missingFields.push(field);
        }
    }

    const total = fields.length;
    const completed = completedFields.length;

    return {
        percentage: total === 0
            ? 100
            : Math.round((completed / total) * 100),
        completed,
        total,
        completedFields,
        missingFields,
        isComplete: missingFields.length === 0
    };
}

export function getProfileCompletion(profile = {}, options = {}) {
    const requiredFields =
        options.requiredFields || DEFAULT_REQUIRED_FIELDS;

    const result = calculateProfileCompletion(
        profile,
        requiredFields
    );

    return {
        ...result,
        // Driving verification is intentionally not counted as a
        // mandatory general account-profile field.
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
