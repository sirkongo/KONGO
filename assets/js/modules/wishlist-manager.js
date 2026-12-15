const WISHLIST_ENDPOINT = "/wishlist";

export async function getWishlist(api, options = {}) {
    if (!api?.get) throw new Error("The wishlist API client is unavailable.");
    const response = await api.get(WISHLIST_ENDPOINT, options);
    return Array.isArray(response) ? response : response?.items || response?.wishlist || [];
}

export async function addToWishlist(api, vehicleId, options = {}) {
    if (!api?.post) throw new Error("The wishlist API client is unavailable.");
    if (!vehicleId) throw new Error("A vehicle ID is required.");
    return api.post(WISHLIST_ENDPOINT, { vehicleId }, options);
}

export async function removeFromWishlist(api, vehicleId, options = {}) {
    if (!api?.delete) throw new Error("The wishlist API client is unavailable.");
    if (!vehicleId) throw new Error("A vehicle ID is required.");
    return api.delete(`${WISHLIST_ENDPOINT}/${encodeURIComponent(vehicleId)}`, options);
}

export function isVehicleInWishlist(wishlist = [], vehicleId) {
    if (!vehicleId) return false;
    return wishlist.some(item => String(item.vehicleId || item.id || "") === String(vehicleId));
}

export function normalizeWishlistItem(item = {}) {
    return {
        id: item.vehicleId || item.id || "",
        vehicleId: item.vehicleId || item.id || "",
        vehicle: item.vehicle || null,
        createdAt: item.createdAt || null
    };
}

export function normalizeWishlist(response = []) {
    const items = Array.isArray(response) ? response : response?.wishlist || response?.items || [];
    return items.map(normalizeWishlistItem);
}

export { WISHLIST_ENDPOINT };
