/* =========================================================
   SIR KONG RIDES — Public image upload helpers
   Backend multipart field: file
   ========================================================= */

const DEFAULT_IMAGE_RULES = Object.freeze({
    maxSizeBytes: 5 * 1024 * 1024,
    allowedTypes: ["image/jpeg", "image/png", "image/webp"]
});

export function validateImageFile(file, options = {}) {
    const rules = { ...DEFAULT_IMAGE_RULES, ...options };
    const errors = [];

    if (typeof File === "undefined" || !(file instanceof File)) {
        return { valid: false, errors: ["Select an image."] };
    }
    if (!rules.allowedTypes.includes(file.type)) errors.push("Choose a JPEG, PNG or WebP image.");
    if (file.size <= 0 || file.size > rules.maxSizeBytes) errors.push("The image size is outside the permitted limit.");

    return { valid: errors.length === 0, errors };
}

export function previewImageFile(file, imageElement, options = {}) {
    const validation = validateImageFile(file, options);
    if (!validation.valid) {
        const error = new Error("The image is not valid.");
        error.validation = validation;
        throw error;
    }
    if (typeof HTMLImageElement === "undefined" || !(imageElement instanceof HTMLImageElement)) {
        throw new TypeError("A preview image element is required.");
    }

    clearImagePreview(imageElement);
    const objectUrl = URL.createObjectURL(file);
    imageElement.src = objectUrl;
    imageElement.dataset.objectUrl = objectUrl;
    return objectUrl;
}

export function clearImagePreview(imageElement) {
    if (typeof HTMLImageElement === "undefined" || !(imageElement instanceof HTMLImageElement)) return;
    const objectUrl = imageElement.dataset.objectUrl;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    delete imageElement.dataset.objectUrl;
    imageElement.removeAttribute("src");
}

export async function uploadImage({ file, uploader, signal, onProgress, validationOptions = {} } = {}) {
    const validation = validateImageFile(file, validationOptions);
    if (!validation.valid) {
        const error = new Error("The selected image is invalid.");
        error.validation = validation;
        throw error;
    }
    if (typeof uploader !== "function") throw new Error("A secure image upload service is not configured.");

    const formData = new FormData();
    formData.append("file", file, file.name);
    return uploader(formData, { signal, onProgress });
}

export { DEFAULT_IMAGE_RULES };
