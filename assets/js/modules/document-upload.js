/* =========================================================
   SIR KONG RIDES — Private document upload preparation
   Backend multipart field: file
   ========================================================= */

import { validateDocumentFile } from "./document-validation.js";

export function prepareDocumentUpload(file, options = {}) {
    const validation = validateDocumentFile(file, options);
    if (!validation.valid) {
        const error = new Error("The selected document is not valid.");
        error.validation = validation;
        throw error;
    }

    const formData = new FormData();
    formData.append(options.fieldName || "file", file, file.name);
    if (options.purpose) formData.append("purpose", options.purpose);
    if (options.documentType) formData.append("documentType", options.documentType);
    if (options.side) formData.append("side", options.side);
    if (options.relatedEntityId) formData.append("relatedEntityId", options.relatedEntityId);
    return formData;
}

export async function uploadDocument({
    file, uploader, purpose, documentType, side, fieldName,
    relatedEntityId, validationOptions = {}, signal, onProgress
} = {}) {
    if (typeof uploader !== "function") {
        throw new Error("A secure backend document-upload handler has not been configured.");
    }
    if (!purpose) throw new Error("A private document upload purpose is required.");

    const formData = prepareDocumentUpload(file, {
        ...validationOptions,
        purpose,
        documentType,
        side,
        fieldName,
        relatedEntityId
    });

    return uploader(formData, { signal, onProgress, purpose, documentType, side });
}

export function removePendingDocument(fileState = {}) {
    return { ...fileState, file: null, upload: null, status: "removed", error: null };
}
