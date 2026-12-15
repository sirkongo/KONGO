
/* =========================================================
   SIR KONG RIDES — JS
   profile.js
   ========================================================= */

const PROFILE_ENDPOINT = "/customer/profile";

export async function getCustomerProfile(api, options = {}) {
    if (!api?.get) {
        throw new Error("The profile API client is unavailable.");
    }

    const response = await api.get(PROFILE_ENDPOINT, options);
    return response?.data ?? response;
}

export async function updateCustomerProfile(
    api,
    profileData,
    options = {}
) {
    if (!api?.put) {
        throw new Error("The profile API client is unavailable.");
    }

    if (
        !profileData ||
        typeof profileData !== "object" ||
        Array.isArray(profileData)
    ) {
        throw new TypeError("Valid profile information is required.");
    }

    // Do not accept client-controlled UID or verification decisions.
    const {
        uid,
        userId,
        verified,
        identityStatus,
        drivingStatus,
        accountStatus,
        ...safeProfileData
    } = profileData;

    return api.put(
        PROFILE_ENDPOINT,
        safeProfileData,
        options
    );
}

export function normalizeCustomerProfile(response) {
    const profile = response?.profile || response || {};

    return {
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        fullName: profile.fullName || [
            profile.firstName,
            profile.lastName
        ].filter(Boolean).join(" "),
        email: profile.email || "",
        phone: profile.phone || "",
        dateOfBirth: profile.dateOfBirth || "",
        nationality: profile.nationality || "",
        country: profile.country || "",
        address: profile.address || "",
        photoUrl: profile.photoUrl || "",
        accountStatus: profile.accountStatus || "unknown",
        identityStatus: profile.identityStatus || "unknown",
        drivingStatus: profile.drivingStatus || "not_submitted"
    };
}

export function createProfileReviewPayload(original, changes) {
    if (!changes || typeof changes !== "object") {
        throw new TypeError("Profile changes are required.");
    }

    return {
        original: { ...original },
        proposedChanges: { ...changes },
        requiresReview: true,
        submittedAt: new Date().toISOString()
    };
}

export { PROFILE_ENDPOINT };
