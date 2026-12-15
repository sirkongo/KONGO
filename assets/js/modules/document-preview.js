/* =========================================================
   SIR KONG RIDES — Local document previews
   Object URLs are temporary and must never be saved as uploads.
   Supports image previews and PDF iframe previews.
   ========================================================= */

const activePreviews = new WeakMap();

function isImageElement(element) {
    return typeof HTMLImageElement !== "undefined" && element instanceof HTMLImageElement;
}

function isFrameElement(element) {
    return typeof HTMLIFrameElement !== "undefined" && element instanceof HTMLIFrameElement;
}

export function createDocumentPreview(file, previewElement) {
    if (typeof File === "undefined" || !(file instanceof File)) throw new TypeError("A valid file is required.");
    if (!isImageElement(previewElement) && !isFrameElement(previewElement)) {
        throw new TypeError("An image or iframe preview element is required.");
    }
    if (isImageElement(previewElement) && !file.type.startsWith("image/")) {
        throw new TypeError("An image element can preview image files only.");
    }
    if (isFrameElement(previewElement) && file.type !== "application/pdf") {
        throw new TypeError("An iframe preview supports PDF files only.");
    }

    revokeDocumentPreview(previewElement);
    const objectUrl = URL.createObjectURL(file);
    activePreviews.set(previewElement, objectUrl);
    previewElement.src = objectUrl;
    previewElement.hidden = false;
    return objectUrl;
}

export function revokeDocumentPreview(previewElement) {
    const existingUrl = activePreviews.get(previewElement);
    if (existingUrl) {
        URL.revokeObjectURL(existingUrl);
        activePreviews.delete(previewElement);
    }
    if (isImageElement(previewElement) || isFrameElement(previewElement)) {
        previewElement.removeAttribute("src");
        previewElement.hidden = true;
    }
}

export function clearDocumentPreviews(container) {
    if (!container?.querySelectorAll) return;
    container.querySelectorAll("img, iframe").forEach(revokeDocumentPreview);
}

export function createPreviewForInput(input, previewElement) {
    if (typeof HTMLInputElement === "undefined" || !(input instanceof HTMLInputElement) || !input.files?.length) {
        revokeDocumentPreview(previewElement);
        return null;
    }
    return createDocumentPreview(input.files[0], previewElement);
}
