/* =========================================================
   SIR KONG RIDES — Private verification document validation
   Matches backend private-document MIME allowlist.
   ========================================================= */

const DEFAULT_RULES = Object.freeze({
    maxSizeBytes: 10 * 1024 * 1024,
    allowedTypes: ["image/jpeg", "image/png", "application/pdf"]
});

export function validateDocumentFile(file, options = {}) {
    const rules = { ...DEFAULT_RULES, ...options };
    const errors = [];

    if (typeof File === "undefined" || !(file instanceof File)) {
        return { valid: false, errors: ["Select a document file."] };
    }
    if (!rules.allowedTypes.includes(file.type)) errors.push("Choose a JPEG, PNG or PDF document.");
    if (file.size <= 0) errors.push("The selected document is empty.");
    if (file.size > rules.maxSizeBytes) errors.push("The selected document exceeds the permitted size.");

    return {
        valid: errors.length === 0,
        errors,
        file: errors.length === 0 ? { name: file.name, type: file.type, size: file.size } : null
    };
}

export function validateDocumentSet(documents = {}, options = {}) {
    const errors = {};
    for (const [field, file] of Object.entries(documents)) {
        if (!file) {
            if (options.requiredFields?.includes(field)) errors[field] = "This document is required.";
            continue;
        }
        const result = validateDocumentFile(file, options);
        if (!result.valid) errors[field] = result.errors;
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export { DEFAULT_RULES };
