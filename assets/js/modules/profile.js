/* =========================================================
   SIR KONG RIDES — Customer profile API
   Backend routes: GET/PATCH /api/v1/profile
   ========================================================= */

export const PROFILE_ENDPOINT = "/profile";

export async function getCustomerProfile(api, options = {}) {
    if (typeof api?.get !== "function") {
        throw new Error("The profile API client is unavailable.");
    }

    const response = await api.get(PROFILE_ENDPOINT, options);
    return response?.data ?? response;
}

export async function updateCustomerProfile(api, profileData, options = {}) {
    if (typeof api?.patch !== "function") {
        throw new Error("The profile API client does not support PATCH requests.");
    }

    if (!profileData || typeof profileData !== "object" || Array.isArray(profileData)) {
        throw new TypeError("Valid profile information is required.");
    }

    const allowedFields = [
        "firstName", "lastName", "displayName", "phone", "dateOfBirth",
        "gender", "country", "city", "address", "postalCode"
    ];
    const safeProfileData = Object.fromEntries(
        Object.entries(profileData).filter(([key]) => allowedFields.includes(key))
    );

    if (Object.keys(safeProfileData).length === 0) {
        throw new TypeError("At least one supported editable profile field is required.");
    }

    return api.patch(PROFILE_ENDPOINT, safeProfileData, options);
}

export function normalizeCustomerProfile(response) {
    const envelope = response?.data ?? response ?? {};
    const profile = envelope?.profile || envelope?.user?.profile || envelope?.user || envelope;

    return {
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        fullName: profile.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(" "),
        email: profile.email || envelope.email || envelope.user?.email || "",
        phone: profile.phone || "",
        dateOfBirth: profile.dateOfBirth || "",
        nationality: profile.nationality || "",
        country: profile.country || "",
        city: profile.city || "",
        address: profile.address || "",
        postalCode: profile.postalCode || "",
        gender: profile.gender || "",
        photoUrl: profile.photoUrl || profile.profilePhotoUrl || "",
        photoUploadId: profile.photoUploadId || null,
        accountStatus: profile.accountStatus || envelope.accountStatus || "unknown",
        identityStatus: profile.identityStatus || envelope.verification?.identity?.status || "not_submitted",
        drivingStatus: profile.drivingStatus || envelope.verification?.driving?.status || "not_submitted"
    };
}

export function createProfileReviewPayload(original, changes) {
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
        throw new TypeError("Profile changes are required.");
    }

    return {
        original: { ...original },
        proposedChanges: { ...changes },
        requiresReview: true,
        submittedAt: new Date().toISOString()
    };
}
