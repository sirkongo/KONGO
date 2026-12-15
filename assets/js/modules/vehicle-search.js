
/* =========================================================
   SIR KONG RIDES — JS
   vehicle-search.js
   ========================================================= */

const VEHICLES_ENDPOINT = "/vehicles";
const VEHICLE_SEARCH_ENDPOINT = "/vehicles/search";

function validateSearchCriteria(criteria = {}) {
    const errors = {};

    if (
        criteria.pickup &&
        !Number.isFinite(new Date(criteria.pickup).getTime())
    ) {
        errors.pickup = "Enter a valid pickup date.";
    }

    if (
        criteria.return &&
        !Number.isFinite(new Date(criteria.return).getTime())
    ) {
        errors.return = "Enter a valid return date.";
    }

    if (
        criteria.pickup &&
        criteria.return &&
        new Date(criteria.return) <= new Date(criteria.pickup)
    ) {
        errors.return = "Return must be after pickup.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export async function searchVehicles(
    api,
    criteria = {},
    options = {}
) {
    if (!api?.get) {
        throw new Error("The vehicle search API is unavailable.");
    }

    const validation = validateSearchCriteria(criteria);

    if (!validation.valid) {
        const error = new Error("Please correct the vehicle search details.");
        error.validation = validation;
        throw error;
    }

    const response = await api.get(VEHICLE_SEARCH_ENDPOINT, {
        ...options,
        query: {
            search: criteria.search || undefined,
            category: criteria.category || undefined,
            brand: criteria.brand || undefined,
            pickup: criteria.pickup || undefined,
            return: criteria.return || undefined,
            pickupLocation: criteria.pickupLocation || undefined,
            returnLocation: criteria.returnLocation || undefined,
            minPrice: criteria.minPrice || undefined,
            maxPrice: criteria.maxPrice || undefined,
            transmission: criteria.transmission || undefined,
            fuelType: criteria.fuelType || undefined,
            passengers: criteria.passengers || undefined,
            rentalType: criteria.rentalType || undefined,
            page: criteria.page || undefined,
            limit: criteria.limit || undefined,
            sortBy: criteria.sortBy || undefined
        }
    });

    return normalizeVehicleSearchResponse(response?.data ?? response);
}

export async function getVehicles(api, options = {}) {
    if (!api?.get) {
        throw new Error("The vehicle API is unavailable.");
    }

    const response = await api.get(VEHICLES_ENDPOINT, options);

    return normalizeVehicleSearchResponse(
        response?.data ?? response
    );
}

export function normalizeVehicleSearchResponse(response) {
    const vehicles = Array.isArray(response)
        ? response
        : Array.isArray(response?.vehicles)
            ? response.vehicles
            : null;

    if (!vehicles) {
        throw new Error("The backend returned an invalid vehicle response.");
    }

    return {
        vehicles,
        pagination: response?.pagination || null,
        total: Number.isFinite(Number(response?.total))
            ? Number(response.total)
            : vehicles.length
    };
}

export async function getVehicleById(api, vehicleId, options = {}) {
    if (!api?.get) {
        throw new Error("The vehicle API is unavailable.");
    }

    if (!vehicleId) {
        throw new Error("A vehicle ID is required.");
    }

    const response = await api.get(
        `${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}`,
        options
    );

    return response?.data ?? response;
}

export { VEHICLES_ENDPOINT, VEHICLE_SEARCH_ENDPOINT };
