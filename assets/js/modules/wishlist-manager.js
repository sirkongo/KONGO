
/* =========================================================
   SIR KONG RIDES — JS
   wishlist-manager.js
   ========================================================= */

const WISHLIST_ENDPOINT = "/customer/wishlist";

export async function getWishlist(api, options = {}) {
    if (!api?.get) {
        throw new Error("The wishlist API client is unavailable.");
    }

    const response = await api.get(WISHLIST_ENDPOINT, options);
    const data = response?.data ?? response;

    return Array.isArray(data)
        ? data
        : Array.isArray(data?.wishlist)
            ? data.wishlist
            : [];
}

export async function addToWishlist(
    api,
    vehicleId,
    options = {}
) {
    if (!api?.post) {
        throw new Error("The wishlist API client is unavailable.");
    }

    if (!vehicleId) {
        throw new Error("A vehicle ID is required.");
    }

    return api.post(
        WISHLIST_ENDPOINT,
        { vehicleId },
        options
    );
}

export async function removeFromWishlist(
    api,
    wishlistItemId,
    options = {}
) {
    if (!api?.delete) {
        throw new Error("The wishlist API client is unavailable.");
    }

    if (!wishlistItemId) {
        throw new Error("A wishlist item ID is required.");
    }

    return api.delete(
        `${WISHLIST_ENDPOINT}/${encodeURIComponent(wishlistItemId)}`,
        options
    );
}

export function isVehicleInWishlist(wishlist = [], vehicleId) {
    if (!vehicleId) return false;

    return wishlist.some(item =>
        String(item.vehicleId || item.id || "") === String(vehicleId)
    );
}

export function normalizeWishlistItem(item = {}) {
    return {
        id: item.id || item.wishlistId || "",
        vehicleId: item.vehicleId || item.vehicle?.id || "",
        vehicle: item.vehicle || null,
        createdAt: item.createdAt || null
    };
}

export function normalizeWishlist(response = []) {
    const items = Array.isArray(response)
        ? response
        : Array.isArray(response?.wishlist)
            ? response.wishlist
            : [];

    return items.map(normalizeWishlistItem);
}

export { WISHLIST_ENDPOINT };
