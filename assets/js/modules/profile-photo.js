
/* =========================================================
   SIR KONG RIDES — JS
   profile-photo.js
   ========================================================= */

import {
    validateImageFile,
    previewImageFile,
    clearImagePreview
} from "./image-upload.js";

const PROFILE_PHOTO_ENDPOINT = "/customer/profile/photo";

export function validateProfilePhoto(file, options = {}) {
    return validateImageFile(file, {
        maxSizeBytes: options.maxSizeBytes || 5 * 1024 * 1024,
        allowedTypes: options.allowedTypes || [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]
    });
}

export function previewProfilePhoto(file, imageElement, options = {}) {
    const validation = validateProfilePhoto(file, options);

    if (!validation.valid) {
        const error = new Error("The selected profile photo is invalid.");
        error.validation = validation;
        throw error;
    }

    return previewImageFile(file, imageElement, options);
}

export function clearProfilePhotoPreview(imageElement) {
    clearImagePreview(imageElement);
}

export async function uploadProfilePhoto(
    api,
    file,
    options = {}
) {
    if (!api?.post) {
        throw new Error("The profile-photo API client is unavailable.");
    }

    const validation = validateProfilePhoto(file, options);

    if (!validation.valid) {
        const error = new Error("The selected profile photo is invalid.");
        error.validation = validation;
        throw error;
    }

    const formData = new FormData();
    formData.append("photo", file, file.name);

    // The backend owns storage credentials and provider integration.
    return api.post(PROFILE_PHOTO_ENDPOINT, formData, {
        ...options,
        headers: {
            ...(options.headers || {})
        }
    });
}

export function getProfilePhotoUrl(profile = {}) {
    const value =
        profile.photoUrl ||
        profile.profilePhotoUrl ||
        profile.avatarUrl ||
        "";

    if (!value) return "";

    try {
        const url = new URL(value, location.origin);

        if (
            url.protocol !== "https:" &&
            url.origin !== location.origin
        ) {
            return "";
        }

        return url.href;
    } catch {
        return "";
    }
}

export { PROFILE_PHOTO_ENDPOINT };
