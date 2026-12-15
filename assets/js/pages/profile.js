
/* =========================================================
   SIR KONG RIDES
   File: assets/js/pages/profile.js
   Purpose: Customer profile page controller
   Authentication: Backend-issued JWT
   ========================================================= */

import {
    normalizeCustomerProfile
} from "../modules/profile.js";

import {
    validateProfilePhoto,
    previewProfilePhoto,
    clearProfilePhotoPreview
} from "../modules/profile-photo.js";

import {
    calculateProfileCompletion
} from "../modules/profile-completion.js";

const PROFILE_ENDPOINT = "/profile";
const PUBLIC_UPLOAD_ENDPOINT = "/uploads/public-image";
const PHOTO_ENDPOINT = "/profile/photo";

let state = {
    api: null,
    profile: null,
    originalProfile: null,
    editing: false,
    loading: false,
    submitting: false
};

const $ = (selector, root = document) =>
    root.querySelector(selector);

const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

function setText(selector, value) {
    const element = $(selector);
    if (element) element.textContent = value ?? "";
}

function showElement(selector, show = true) {
    const element = $(selector);
    if (element) element.hidden = !show;
}

function showError(message) {
    setText("[data-profile-error-message]", message);
    showElement("[data-profile-error]");
    showElement("[data-profile-success]", false);
}

function showSuccess(message) {
    setText("[data-profile-success-message]", message);
    showElement("[data-profile-success]");
    showElement("[data-profile-error]", false);
}

function clearMessages() {
    showElement("[data-profile-error]", false);
    showElement("[data-profile-success]", false);
}

function setLoading(loading) {
    state.loading = loading;
    showElement("[data-profile-loading]", loading);

    const form = $("[data-profile-form]");
    if (form) {
        form.setAttribute("aria-busy", String(loading));
    }
}

function normalizeStatus(value) {
    const status = String(value || "unknown")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    const labels = {
        active: "Active",
        pending: "Pending",
        suspended: "Suspended",
        inactive: "Inactive",
        verified: "Verified",
        not_submitted: "Not submitted",
        under_review: "Under review",
        rejected: "Rejected",
        expired: "Expired",
        resubmission_required: "Resubmission required",
        unknown: "Unavailable"
    };

    return labels[status] || status.replace(/_/g, " ");
}

function getProfileRecord(response) {
    if (!response || typeof response !== "object") return {};

    return response.profile ||
        response.user?.profile ||
        response.user ||
        response;
}

function getProfileValues(profile) {
    return {
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        email: profile.email || "",
        phone: profile.phone || "",
        dateOfBirth: profile.dateOfBirth
            ? String(profile.dateOfBirth).slice(0, 10)
            : "",
        country: profile.country || "",
        address: profile.address || "",
        nationality: profile.nationality || "",
        photoUrl: profile.photoUrl || ""
    };
}

function populateForm(profile) {
    const values = getProfileValues(profile);

    const fields = {
        "[data-profile-first-name]": values.firstName,
        "[data-profile-last-name]": values.lastName,
        "[data-profile-email-input]": values.email,
        "[data-profile-phone]": values.phone,
        "[data-profile-date-of-birth]": values.dateOfBirth,
        "[data-profile-country]": values.country
    };

    Object.entries(fields).forEach(([selector, value]) => {
        const element = $(selector);
        if (element) element.value = value;
    });

    // The current profile form does not expose an address input.
    // Keep the backend value intact when submitting other fields.
}

function renderProfile(profile) {
    const fullName = profile.fullName ||
        [profile.firstName, profile.lastName]
            .filter(Boolean)
            .join(" ") ||
        "Customer";

    setText("[data-profile-full-name]", fullName);
    setText("[data-profile-email]", profile.email || "Email unavailable");
    setText(
        "[data-profile-account-status]",
        normalizeStatus(profile.accountStatus)
    );

    setText(
        "[data-profile-identity-status]",
        normalizeStatus(profile.identityStatus)
    );

    setText(
        "[data-profile-driving-status]",
        normalizeStatus(profile.drivingStatus || "not_submitted")
    );

    setText(
        "[data-profile-security-status]",
        "Protected account"
    );

    setText(
        "[data-profile-email-verification]",
        profile.emailVerified === true ? "Verified" : "Not verified"
    );

    setText(
        "[data-profile-phone-verification]",
        profile.phoneVerified === true ? "Verified" : "Not verified"
    );

    const photoUrl = profile.photoUrl || "";

    $$("[data-profile-photo], [data-user-avatar]").forEach(image => {
        if (photoUrl) {
            image.src = photoUrl;
        }
    });

    renderCompletion(profile);
}

function renderCompletion(profile) {
    let completion = null;

    try {
        if (typeof calculateProfileCompletion === "function") {
            completion = calculateProfileCompletion(profile);
        }
    } catch (error) {
        console.warn("Profile completion calculation failed:", error);
    }

    // Fallback counts only basic profile fields.
    // Driving verification is deliberately not mandatory here.
    if (completion === null || completion === undefined) {
        const required = [
            profile.firstName,
            profile.lastName,
            profile.email,
            profile.phone,
            profile.country,
            profile.dateOfBirth
        ];

        const completed = required.filter(value =>
            String(value || "").trim()
        ).length;

        completion = Math.round(
            (completed / required.length) * 100
        );
    }

    if (typeof completion === "object") {
        completion = completion.percentage ??
            completion.completion ??
            completion.value ??
            0;
    }

    completion = Math.max(
        0,
        Math.min(100, Number(completion) || 0)
    );

    setText(
        "[data-profile-completion-value]",
        `${completion}%`
    );

    const bar = $("[data-profile-completion-bar]");
    const fill = $("[data-profile-completion-fill]");

    if (bar) {
        bar.setAttribute("aria-valuenow", String(completion));
    }

    if (fill) {
        fill.style.width = `${completion}%`;
    }

    setText(
        "[data-profile-completion-note]",
        completion === 100
            ? "Your basic profile information is complete."
            : "Complete your personal details to improve your profile."
    );
}

function setEditing(enabled) {
    state.editing = enabled;

    const editableSelectors = [
        "[data-profile-first-name]",
        "[data-profile-last-name]",
        "[data-profile-phone]",
        "[data-profile-date-of-birth]",
        "[data-profile-country]",
        "[data-profile-photo-input]"
    ];

    editableSelectors.forEach(selector => {
        const element = $(selector);
        if (element) element.disabled = !enabled;
    });

    // Email is controlled by the authentication account.
    const email = $("[data-profile-email-input]");
    if (email) email.disabled = true;

    showElement("[data-profile-form-actions]", enabled);

    const editButton = $("[data-edit-profile]");
    if (editButton) editButton.hidden = enabled;
}

function clearFieldErrors() {
    $$("[data-profile-form] [data-error-for]").forEach(element => {
        element.textContent = "";
    });
}

function validateForm() {
    clearFieldErrors();

    const form = $("[data-profile-form]");
    if (!form) return { valid: false, errors: {} };

    const values = Object.fromEntries(
        new FormData(form).entries()
    );

    const errors = {};

    if (!String(values.firstName || "").trim()) {
        errors.firstName = "Enter your first name.";
    }

    if (!String(values.lastName || "").trim()) {
        errors.lastName = "Enter your last name.";
    }

    const phone = String(values.phone || "").trim();

    if (phone && phone.length < 6) {
        errors.phone = "Enter a valid phone number.";
    }

    if (values.dateOfBirth) {
        const date = new Date(values.dateOfBirth);

        if (
            !Number.isFinite(date.getTime()) ||
            date.getTime() > Date.now()
        ) {
            errors.dateOfBirth = "Enter a valid date of birth.";
        }
    }

    Object.entries(errors).forEach(([field, message]) => {
        const target = $(
            `[data-profile-form] [data-error-for="${field}"]`
        );

        if (target) target.textContent = message;
    });

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        values
    };
}

function collectChanges(values) {
    const original = getProfileValues(state.originalProfile || {});
    const changes = {};

    [
        "firstName",
        "lastName",
        "phone",
        "dateOfBirth",
        "country"
    ].forEach(key => {
        const nextValue = String(values[key] || "").trim();

        if (nextValue !== String(original[key] || "")) {
            changes[key] = nextValue;
        }
    });

    return changes;
}

function renderReviewDialog(changes) {
    const dialog = $("[data-profile-review-dialog]");
    const content = $("[data-profile-review-content]");

    if (!dialog || !content) {
        return false;
    }

    const fragment = document.createDocumentFragment();

    Object.entries(changes).forEach(([key, value]) => {
        const row = document.createElement("p");
        const label = document.createElement("strong");
        const text = document.createElement("span");

        label.textContent =
            `${key.replace(/([A-Z])/g, " $1")}: `;

        text.textContent = value || "Not provided";

        row.append(label, text);
        fragment.append(row);
    });

    content.replaceChildren(fragment);

    if (typeof dialog.showModal === "function") {
        dialog.showModal();
    } else {
        dialog.setAttribute("open", "");
    }

    return true;
}

async function loadProfile() {
    setLoading(true);
    clearMessages();

    try {
        const response = await state.api.get(PROFILE_ENDPOINT);

        const record = getProfileRecord(response);

        state.profile = normalizeCustomerProfile(record);
        state.originalProfile = { ...state.profile };

        // Retain additional backend fields used by the page.
        state.profile.emailVerified =
            record.emailVerified ?? record.account?.emailVerified;

        state.profile.phoneVerified =
            record.phoneVerified ?? record.account?.phoneVerified;

        state.profile.photoUrl =
            record.photoUrl ||
            record.profilePhotoUrl ||
            state.profile.photoUrl;

        state.profile.accountStatus =
            record.accountStatus ||
            record.status ||
            state.profile.accountStatus;

        state.profile.identityStatus =
            record.identityStatus ||
            record.verification?.identity?.status ||
            state.profile.identityStatus;

        state.profile.drivingStatus =
            record.drivingStatus ||
            record.verification?.driving?.status ||
            state.profile.drivingStatus;

        populateForm(state.profile);
        renderProfile(state.profile);
        setEditing(false);

        return state.profile;
    } catch (error) {
        showError(
            error.message || "Your profile could not be loaded."
        );
        throw error;
    } finally {
        setLoading(false);
    }
}

async function saveProfile(changes) {
    if (!Object.keys(changes).length) {
        showSuccess("There are no profile changes to submit.");
        setEditing(false);
        return;
    }

    state.submitting = true;
    clearMessages();

    const submitButton = $("[data-review-profile-changes]");
    if (submitButton) submitButton.disabled = true;

    try {
        // Backend profile route accepts PATCH.
        await state.api.patch(PROFILE_ENDPOINT, changes);

        await loadProfile();

        showSuccess(
            "Your profile changes have been submitted successfully."
        );
    } catch (error) {
        showError(
            error.message || "Your profile could not be updated."
        );
    } finally {
        state.submitting = false;
        if (submitButton) submitButton.disabled = false;
    }
}

async function uploadPhoto(file) {
    if (!file) return;

    const validation = validateProfilePhoto(file);

    if (!validation.valid) {
        throw new Error(
            validation.errors?.join(" ") ||
            "The selected profile photo is invalid."
        );
    }

    const preview = $("[data-profile-photo-preview]");

    if (preview) {
        previewProfilePhoto(file, preview);
    }

    const formData = new FormData();
    formData.append("image", file, file.name);
    formData.append("purpose", "profile_photo");

    // Upload public profile image through the backend.
    // The browser never receives the ImgBB API key.
    const uploadResult = await state.api.upload(
        PUBLIC_UPLOAD_ENDPOINT,
        formData
    );

    const uploadId =
        uploadResult?.uploadId ||
        uploadResult?.id ||
        uploadResult?.upload?.uploadId;

    if (!uploadId) {
        throw new Error(
            "The upload service did not return an upload reference."
        );
    }

    // The backend profile controller expects an uploadId.
    await state.api.post(PHOTO_ENDPOINT, { uploadId });

    await loadProfile();

    showSuccess("Your profile photo has been updated.");
}

function bindEvents() {
    const editButton = $("[data-edit-profile]");

    editButton?.addEventListener("click", () => {
        clearMessages();
        setEditing(true);
    });

    $("[data-cancel-profile-edit]")?.addEventListener("click", () => {
        populateForm(state.originalProfile || {});
        setEditing(false);
        clearFieldErrors();
        clearMessages();
    });

    $("[data-profile-form]")?.addEventListener("submit", event => {
        event.preventDefault();

        if (state.submitting) return;

        const result = validateForm();

        if (!result.valid) return;

        const changes = collectChanges(result.values);

        if (!Object.keys(changes).length) {
            showSuccess("No changes have been made.");
            setEditing(false);
            return;
        }

        state.pendingChanges = changes;

        if (!renderReviewDialog(changes)) {
            void saveProfile(changes);
        }
    });

    $("[data-confirm-profile-changes]")?.addEventListener(
        "click",
        async () => {
            const dialog = $("[data-profile-review-dialog]");
            const changes = state.pendingChanges || {};

            if (dialog?.open) dialog.close();

            state.pendingChanges = null;
            await saveProfile(changes);
        }
    );

    $("[data-profile-photo-input]")?.addEventListener(
        "change",
        async event => {
            const file = event.target.files?.[0];
            if (!file) return;

            clearMessages();

            try {
                await uploadPhoto(file);
            } catch (error) {
                showError(
                    error.message ||
                    "The profile photo could not be uploaded."
                );
            } finally {
                event.target.value = "";
            }
        }
    );
}

export async function init({ api }) {
    if (!api) {
        throw new Error("The backend API client is unavailable.");
    }

    state.api = api;

    bindEvents();

    try {
        await loadProfile();
    } catch {
        // The error is already displayed in the page.
    }
}

export default init;
