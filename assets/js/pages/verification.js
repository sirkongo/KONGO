
/* =========================================================
   SIR KONG RIDES
   File: assets/js/pages/verification.js
   Purpose: Customer identity and driving verification
   Authentication: Backend-issued JWT
   Sensitive documents: Private backend storage only
   ========================================================= */

import {
    validateIdentityDetails,
    IDENTITY_DOCUMENT_PURPOSE
} from "../modules/identity-verification.js";

import {
    validateDrivingDetails,
    DRIVING_DOCUMENT_PURPOSE
} from "../modules/driving-verification.js";

import {
    getCustomerVerificationOverview,
    getVerificationStatusView
} from "../modules/verification-status.js";

import {
    uploadDocument
} from "../modules/document-upload.js";

const STATUS_ENDPOINT = "/verification/status";
const IDENTITY_ENDPOINT = "/verification/identity";
const DRIVING_ENDPOINT = "/verification/driving";
const PRIVATE_UPLOAD_ENDPOINT = "/uploads/private";

const state = {
    api: null,
    profile: null,
    verification: null,
    loading: false,
    submittingIdentity: false,
    submittingDriving: false
};

const $ = (selector, root = document) =>
    root.querySelector(selector);

function setText(selector, value) {
    const element = $(selector);
    if (element) element.textContent = value ?? "—";
}

function showElement(selector, visible = true) {
    const element = $(selector);
    if (element) element.hidden = !visible;
}

function displayError(selector, message) {
    setText(selector, message);
    showElement(selector.replace("-message]", "]"));
}

function setPageError(message) {
    const container = $("[data-verification-page-error]");

    if (container) {
        const paragraph = $("p", container);
        if (paragraph) paragraph.textContent = message;
        container.hidden = false;
    }
}

function clearPageError() {
    showElement("[data-verification-page-error]", false);
}

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    }).format(date);
}

function normalizeRecord(record) {
    if (!record || typeof record !== "object") {
        return { identity: { status: "not_submitted" }, driving: { status: "not_submitted" } };
    }

    const source = record.data || record.verification || record;
    const identity = source.identity ?? source.identityVerification ?? source.identitySubmission ?? "not_submitted";
    const driving = source.driving ?? source.drivingVerification ?? source.drivingSubmission ?? "not_submitted";

    return {
        ...source,
        identity: typeof identity === "string" ? { status: identity } : (identity || { status: "not_submitted" }),
        driving: typeof driving === "string" ? { status: driving } : (driving || { status: "not_submitted" })
    };
}

function getIdentityRecord(data) {
    const record = data.identity || data.identityVerification || data.identitySubmission || {};
    return typeof record === "string" ? { status: record } : record;
}

function getDrivingRecord(data) {
    const record = data.driving || data.drivingVerification || data.drivingSubmission || {};
    return typeof record === "string" ? { status: record } : record;
}

function statusLabel(status) {
    const view = getVerificationStatusView({ status });
    return view.label;
}

function setStatus(selector, status) {
    const element = $(selector);
    if (!element) return;

    element.textContent = statusLabel(status);
    element.dataset.status = String(status || "unknown")
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
}

function renderVerification(data) {
    const identity = getIdentityRecord(data);
    const driving = getDrivingRecord(data);

    const overview = getCustomerVerificationOverview({
        identity,
        driving
    });

    setStatus("[data-identity-status]", identity.status);
    setStatus("[data-driving-status]", driving.status);

    setText(
        "[data-identity-status-detail]",
        overview.identity.label
    );

    setText(
        "[data-driving-status-detail]",
        overview.driving.label
    );

    setText(
        "[data-identity-submitted-date]",
        formatDate(identity.submittedAt)
    );

    setText(
        "[data-driving-submitted-date]",
        formatDate(driving.submittedAt)
    );

    setText(
        "[data-identity-review-message]",
        identity.rejectionReason ||
        identity.reviewReason ||
        (overview.identity.verified
            ? "Your identity has been verified."
            : "No additional review information is available.")
    );

    setText(
        "[data-driving-review-message]",
        driving.rejectionReason ||
        driving.reviewReason ||
        (overview.driving.verified
            ? "Your driving licence has been verified."
            : "No additional review information is available.")
    );

    const overall = overview.identityVerified
        ? "Identity verified"
        : overview.identity.pending
            ? "Identity under review"
            : "Identity verification required";

    setText("[data-overall-verification-status]", overall);

    const latestDate = [
        identity.updatedAt,
        identity.submittedAt,
        driving.updatedAt,
        driving.submittedAt
    ]
        .filter(Boolean)
        .map(value => new Date(value))
        .filter(date => Number.isFinite(date.getTime()))
        .sort((a, b) => b - a)[0];

    setText(
        "[data-verification-last-updated]",
        latestDate ? formatDate(latestDate) : "No submissions yet"
    );

    const identityForm = $("[data-identity-verification-form]");
    const drivingForm = $("[data-driving-verification-form]");

    if (identityForm) {
        const blocked = [
            "pending",
            "under_review",
            "verified"
        ].includes(overview.identity.status);

        const button = $(
            "[data-submit-identity-verification]",
            identityForm
        );

        if (button) {
            button.disabled = blocked;
            button.textContent = overview.identity.verified
                ? "Identity verified"
                : overview.identity.pending
                    ? "Submission under review"
                    : "Submit identity verification";
        }
    }

    if (drivingForm) {
        const blocked = [
            "pending",
            "under_review",
            "verified"
        ].includes(overview.driving.status);

        const button = $(
            "[data-submit-driving-verification]",
            drivingForm
        );

        if (button) {
            button.disabled = blocked;
            button.textContent = overview.driving.verified
                ? "Driving licence verified"
                : overview.driving.pending
                    ? "Submission under review"
                    : "Submit driving licence";
        }
    }
}

async function loadProfileCountry() {
    try {
        const profile = await state.api.get("/profile");

        state.profile =
            profile?.profile ||
            profile?.user?.profile ||
            profile?.user ||
            profile ||
            {};

        return state.profile.country ||
            state.profile.nationality ||
            "";
    } catch {
        return "";
    }
}

async function loadVerification() {
    state.loading = true;
    clearPageError();

    showElement("[data-verification-loading]", true);

    try {
        const [response, country] = await Promise.all([
            state.api.get(STATUS_ENDPOINT),
            loadProfileCountry()
        ]);

        const data = normalizeRecord(response);

        state.verification = data;
        state.country = country;

        renderVerification(data);

        return data;
    } catch (error) {
        setPageError(
            error.message ||
            "Verification information could not be loaded."
        );

        throw error;
    } finally {
        state.loading = false;
        showElement("[data-verification-loading]", false);
    }
}


function populateIdentityDocumentTypes() {
    const select = $("[data-identity-document-type]");
    if (!select) return;

    const currentValue = select.value;
    const options = [
        { value: "", label: "Select identity document type" },
        { value: "national_id", label: "National identity card" },
        { value: "passport", label: "Passport" }
    ];

    select.replaceChildren(...options.map(({ value, label }) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        return option;
    }));

    if (options.some(option => option.value === currentValue)) {
        select.value = currentValue;
    }
}

function clearFormErrors(form) {
    $$("[data-error-for]", form).forEach(element => {
        element.textContent = "";
    });
}

function showFormError(type, message) {
    const prefix = type === "identity"
        ? "identity"
        : "driving";

    setText(
        `[data-${prefix}-error-message]`,
        message
    );

    showElement(`[data-${prefix}-error]`, true);
    showElement(`[data-${prefix}-success]`, false);
}

function showFormSuccess(type, message) {
    const prefix = type === "identity"
        ? "identity"
        : "driving";

    setText(
        `[data-${prefix}-success-message]`,
        message
    );

    showElement(`[data-${prefix}-success]`, true);
    showElement(`[data-${prefix}-error]`, false);
}

function setProgress(type, visible, message = "Uploading securely...") {
    const prefix = type === "identity"
        ? "identity"
        : "driving";

    const container = $(`[data-${prefix}-upload-progress]`);

    if (container) {
        container.hidden = !visible;

        const text = $(
            `[data-${prefix}-upload-progress-message]`
        );

        if (text) text.textContent = message;
    }
}

function getCountry() {
    const identityCountry = $(
        "[data-identity-verification-form] [name='issuingCountry']"
    );

    const drivingCountry = $(
        "[data-driving-verification-form] [name='issuingCountry']"
    );

    return (
        identityCountry?.value ||
        drivingCountry?.value ||
        state.country ||
        ""
    ).trim();
}

async function uploadPrivateFile(file, purpose, type) {
    if (!file) {
        throw new Error("Select the required document file.");
    }

    setProgress(type, true);

    try {
        const result = await uploadDocument({
            file,
            purpose,
            documentType: purpose,
            fieldName: "file",
            validationOptions: {
                maxSizeBytes: 10 * 1024 * 1024,
                allowedTypes: ["image/jpeg", "image/png", "application/pdf"]
            },
            uploader: async formData => {
                return state.api.upload(
                    PRIVATE_UPLOAD_ENDPOINT,
                    formData
                );
            }
        });

        const uploadId =
            result?.uploadId ||
            result?.id ||
            result?.upload?.uploadId;

        if (!uploadId) {
            throw new Error(
                "The secure upload service did not return an upload reference."
            );
        }

        return uploadId;
    } finally {
        setProgress(type, false);
    }
}

function validateIdentityForm(form) {
    clearFormErrors(form);

    const documentType = $(
        "[data-identity-document-type]"
    )?.value || "";

    const documentNumber = $(
        "[data-identity-document-number]"
    )?.value.trim() || "";

    const issuingCountry = getCountry();

    const validation = validateIdentityDetails({
        documentType,
        documentNumber,
        issuingCountry
    });

    const errors = { ...validation.errors };

    if (!issuingCountry) {
        errors.issuingCountry =
            "Your country is missing from your profile. Update your profile before submitting verification.";
    }

    const file = $(
        "[data-identity-document-file]"
    )?.files?.[0];

    if (!file) {
        errors.identityDocument = "Select your identity document.";
    }

    Object.entries(errors).forEach(([field, message]) => {
        const element = $(
            `[data-identity-verification-form] [data-error-for="${field}"]`
        );

        if (element) element.textContent = message;
    });

    return {
        valid: Object.keys(errors).length === 0,
        documentType,
        documentNumber,
        issuingCountry,
        file
    };
}

function validateDrivingForm(form) {
    clearFormErrors(form);

    const licenceNumber = $(
        "[data-licence-number]"
    )?.value.trim() || "";

    const expiryDate = $(
        "[data-licence-expiry]"
    )?.value || "";

    const issuingCountry = getCountry();

    const validation = validateDrivingDetails({
        licenceNumber,
        expiryDate,
        issuingCountry
    });

    const errors = { ...validation.errors };

    if (!issuingCountry) {
        errors.issuingCountry =
            "Your country is missing from your profile. Update your profile before submitting verification.";
    }

    const file = $(
        "[data-licence-document-file]"
    )?.files?.[0];

    if (!file) {
        errors.licenceDocument =
            "Select your driving licence document.";
    }

    Object.entries(errors).forEach(([field, message]) => {
        const element = $(
            `[data-driving-verification-form] [data-error-for="${field}"]`
        );

        if (element) element.textContent = message;
    });

    return {
        valid: Object.keys(errors).length === 0,
        licenceNumber,
        expiryDate,
        issuingCountry,
        file
    };
}

async function submitIdentity(event) {
    event.preventDefault();

    if (state.submittingIdentity) return;

    const form = event.currentTarget;
    const result = validateIdentityForm(form);

    if (!result.valid) return;

    state.submittingIdentity = true;
    const button = $("[data-submit-identity-verification]");
    if (button) button.disabled = true;

    showElement("[data-identity-error]", false);
    showElement("[data-identity-success]", false);

    try {
        const uploadId = await uploadPrivateFile(
            result.file,
            IDENTITY_DOCUMENT_PURPOSE,
            "identity"
        );

        await state.api.post(IDENTITY_ENDPOINT, {
            documentType: result.documentType,
            documentNumber: result.documentNumber,
            issuingCountry: result.issuingCountry,
            uploadIds: [uploadId]
        });

        showFormSuccess(
            "identity",
            "Your identity verification submission has been received."
        );

        form.reset();

        await loadVerification();
    } catch (error) {
        showFormError(
            "identity",
            error.message ||
            "Your identity verification could not be submitted."
        );
    } finally {
        state.submittingIdentity = false;

        if (button && !button.textContent.includes("verified")) {
            button.disabled = false;
        }
    }
}

async function submitDriving(event) {
    event.preventDefault();

    if (state.submittingDriving) return;

    const form = event.currentTarget;
    const result = validateDrivingForm(form);

    if (!result.valid) return;

    state.submittingDriving = true;
    const button = $("[data-submit-driving-verification]");
    if (button) button.disabled = true;

    showElement("[data-driving-error]", false);
    showElement("[data-driving-success]", false);

    try {
        const uploadId = await uploadPrivateFile(
            result.file,
            DRIVING_DOCUMENT_PURPOSE,
            "driving"
        );

        await state.api.post(DRIVING_ENDPOINT, {
            licenceNumber: result.licenceNumber,
            issuingCountry: result.issuingCountry,
            expiryDate: result.expiryDate || null,
            uploadIds: [uploadId]
        });

        showFormSuccess(
            "driving",
            "Your driving licence verification has been submitted."
        );

        form.reset();

        await loadVerification();
    } catch (error) {
        showFormError(
            "driving",
            error.message ||
            "Your driving licence could not be submitted."
        );
    } finally {
        state.submittingDriving = false;

        if (button && !button.textContent.includes("verified")) {
            button.disabled = false;
        }
    }
}

function bindEvents() {
    $("[data-identity-verification-form]")?.addEventListener(
        "submit",
        submitIdentity
    );

    $("[data-driving-verification-form]")?.addEventListener(
        "submit",
        submitDriving
    );

    $("[data-retry-verification]")?.addEventListener(
        "click",
        () => {
            void loadVerification().catch(() => {});
        }
    );
}

export async function init({ api }) {
    if (!api) {
        throw new Error("The backend API client is unavailable.");
    }

    state.api = api;

    populateIdentityDocumentTypes();
    bindEvents();

    try {
        await loadVerification();
    } catch {
        // The page displays the backend error.
    }
}

export default init;
