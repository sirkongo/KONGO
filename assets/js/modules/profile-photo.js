/* =========================================================
   SIR KONG RIDES — Profile photo handling
   Public image upload: POST /uploads/public-image
   Profile photo binding: POST /profile/photo
   ========================================================= */

import {
    validateImageFile,
    previewImageFile,
    clearImagePreview
} from "./image-upload.js";

export const PROFILE_PHOTO_ENDPOINT = "/profile/photo";
export const PUBLIC_IMAGE_UPLOAD_ENDPOINT = "/uploads/public-image";
export const PROFILE_PHOTO_PURPOSE = "public_profile_photos";

export function validateProfilePhoto(file, options = {}) {
    return validateImageFile(file, {
        maxSizeBytes: options.maxSizeBytes || 5 * 1024 * 1024,
        allowedTypes: options.allowedTypes || ["image/jpeg", "image/png", "image/webp"]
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

export async function uploadProfilePhoto(api, file, options = {}) {
    if (typeof api?.upload !== "function" || typeof api?.post !== "function") {
        throw new Error("The profile-photo API client is unavailable.");
    }

    const validation = validateProfilePhoto(file, options);
    if (!validation.valid) {
        const error = new Error(validation.errors?.join(" ") || "The selected profile photo is invalid.");
        error.validation = validation;
        throw error;
    }

    const formData = new FormData();
    formData.append("file", file, file.name);
    formData.append("purpose", PROFILE_PHOTO_PURPOSE);

    const uploaded = await api.upload(PUBLIC_IMAGE_UPLOAD_ENDPOINT, formData, options);
    const uploadId = uploaded?.uploadId || uploaded?.id || uploaded?.upload?.uploadId;

    if (!uploadId) {
        throw new Error("The image service did not return an upload reference.");
    }

    return api.post(PROFILE_PHOTO_ENDPOINT, { uploadId }, options);
}

export async function removeProfilePhoto(api, options = {}) {
    if (typeof api?.delete !== "function") {
        throw new Error("The profile-photo API client is unavailable.");
    }
    return api.delete(PROFILE_PHOTO_ENDPOINT, options);
}

export function getProfilePhotoUrl(profile = {}) {
    const value = profile.photoUrl || profile.profilePhotoUrl || profile.avatarUrl || "";
    if (!value) return "";

    try {
        const url = new URL(value, globalThis.location?.origin || "https://localhost");
        if (url.protocol !== "https:" && url.origin !== globalThis.location?.origin) return "";
        return url.href;
    } catch {
        return "";
    }
}
