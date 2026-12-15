
const activePreviews = new WeakMap();

export function createDocumentPreview(file, imageElement) {
    if (!(file instanceof File)) {
        throw new TypeError("A valid file is required.");
    }

    if (!(imageElement instanceof HTMLImageElement)) {
        throw new TypeError("An image element is required.");
    }

    if (!file.type.startsWith("image/")) {
        throw new TypeError("Only image previews are supported.");
    }

    revokeDocumentPreview(imageElement);

    const objectUrl = URL.createObjectURL(file);

    activePreviews.set(imageElement, objectUrl);
    imageElement.src = objectUrl;
    imageElement.hidden = false;

    return objectUrl;
}

export function revokeDocumentPreview(imageElement) {
    const existingUrl = activePreviews.get(imageElement);

    if (existingUrl) {
        URL.revokeObjectURL(existingUrl);
        activePreviews.delete(imageElement);
    }

    if (imageElement instanceof HTMLImageElement) {
        imageElement.removeAttribute("src");
        imageElement.hidden = true;
    }
}

export function clearDocumentPreviews(container) {
    if (!container?.querySelectorAll) return;

    container.querySelectorAll("img").forEach(imageElement => {
        revokeDocumentPreview(imageElement);
    });
}

export function createPreviewForInput(input, imageElement) {
    if (!(input instanceof HTMLInputElement) || !input.files?.length) {
        revokeDocumentPreview(imageElement);
        return null;
    }

    return createDocumentPreview(input.files[0], imageElement);
}
