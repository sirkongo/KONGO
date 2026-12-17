/* =========================================================
   SIR KONG RIDES — Vehicle search helpers
   Uses the supported public GET /vehicles endpoint and filters.
========================================================= */

const VEHICLES_ENDPOINT = "/vehicles";
// Kept as an exported compatibility constant; the backend does not expose /vehicles/search.
const VEHICLE_SEARCH_ENDPOINT = "/vehicles";

function validateSearchCriteria(criteria = {}) {
    const errors = {};
    if (criteria.pickup && !Number.isFinite(new Date(criteria.pickup).getTime())) errors.pickup = "Enter a valid pickup date.";
    if (criteria.return && !Number.isFinite(new Date(criteria.return).getTime())) errors.return = "Enter a valid return date.";
    if (criteria.pickup && criteria.return && new Date(criteria.return) <= new Date(criteria.pickup)) errors.return = "Return must be after pickup.";
    return { valid: Object.keys(errors).length === 0, errors };
}

function toMinorUnits(value, currency = "UGX") {
    if (value === undefined || value === null || value === "") return undefined;
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * (10 ** digits)) : undefined;
}

function buildQuery(criteria = {}) {
    const params = new URLSearchParams();
    const add = (key, value) => { if (value !== undefined && value !== null && value !== "") params.set(key, String(value)); };
    add("search", criteria.search);
    add("categoryId", criteria.categoryId || criteria.category);
    add("transmission", criteria.transmission);
    add("fuelType", criteria.fuelType);
    add("type", criteria.rentalType);
    if (criteria.pickup) add("availableFrom", new Date(criteria.pickup).toISOString());
    if (criteria.return) add("availableTo", new Date(criteria.return).toISOString());
    const currency = String(criteria.currency || "UGX").toUpperCase();
    add("currency", criteria.currency ? currency : undefined);
    add("minPriceMinor", toMinorUnits(criteria.minPrice, currency));
    add("maxPriceMinor", toMinorUnits(criteria.maxPrice, currency));
    add("seats", criteria.passengers);
    add("page", criteria.page || 1);
    add("limit", criteria.limit || 20);
    const sort = ({ sortBy: criteria.sortBy });
    const normalizedSort = sort.sortBy === "price-ascending" ? "price_asc" : sort.sortBy === "price-descending" ? "price_desc" : sort.sortBy;
    if (["newest", "oldest", "price_asc", "price_desc"].includes(normalizedSort)) add("sort", normalizedSort);
    return params.toString();
}

export async function searchVehicles(api, criteria = {}, options = {}) {
    if (!api?.get) throw new Error("The vehicle search API is unavailable.");
    const validation = validateSearchCriteria(criteria);
    if (!validation.valid) {
        const error = new Error("Please correct the vehicle search details.");
        error.validation = validation;
        throw error;
    }
    const query = buildQuery(criteria);
    const response = await api.get(`${VEHICLE_SEARCH_ENDPOINT}${query ? `?${query}` : ""}`, options);
    return normalizeVehicleSearchResponse(response?.data ?? response);
}

export async function getVehicles(api, options = {}) {
    if (!api?.get) throw new Error("The vehicle API is unavailable.");
    const response = await api.get(VEHICLES_ENDPOINT, options);
    return normalizeVehicleSearchResponse(response?.data ?? response);
}

export function normalizeVehicleSearchResponse(response) {
    const vehicles = Array.isArray(response) ? response : Array.isArray(response?.vehicles) ? response.vehicles : null;
    if (!vehicles) throw new Error("The backend returned an invalid vehicle response.");
    return { vehicles, pagination: { page: response?.page || 1, limit: response?.limit || vehicles.length, nextCursor: response?.nextCursor || null }, total: Number.isFinite(Number(response?.total)) ? Number(response.total) : vehicles.length };
}

export async function getVehicleById(api, vehicleId, options = {}) {
    if (!api?.get) throw new Error("The vehicle API is unavailable.");
    if (!vehicleId) throw new Error("A vehicle ID is required.");
    const response = await api.get(`${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}`, options);
    return response?.data ?? response;
}

export { VEHICLES_ENDPOINT, VEHICLE_SEARCH_ENDPOINT };
