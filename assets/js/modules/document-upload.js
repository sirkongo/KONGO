
import { validateDocumentFile } from "./document-validation.js";

export function prepareDocumentUpload(file, options = {}) {
    const validation = validateDocumentFile(file, options);

    if (!validation.valid) {
        const error = new Error("The selected document is not valid.");
        error.validation = validation;
        throw error;
    }

    const formData = new FormData();
    formData.append(
        options.fieldName || "document",
        file,
        file.name
    );

    if (options.documentType) {
        formData.append("documentType", options.documentType);
    }

    if (options.side) {
        formData.append("side", options.side);
    }

    return formData;
}

export async function uploadDocument({
    file,
    uploader,
    documentType,
    side,
    fieldName,
    validationOptions = {},
    signal,
    onProgress
} = {}) {
    if (typeof uploader !== "function") {
        throw new Error(
            "A secure backend document-upload handler has not been configured."
        );
    }

    const formData = prepareDocumentUpload(file, {
        ...validationOptions,
        documentType,
        side,
        fieldName
    });

    // The injected uploader must use the approved private storage flow.
    // Do not save local preview URLs as permanent document references.
    return uploader(formData, {
        signal,
        onProgress,
        documentType,
        side
    });
}

export function removePendingDocument(fileState = {}) {
    return {
        ...fileState,
        file: null,
        upload: null,
        status: "removed",
        error: null
    };
}
