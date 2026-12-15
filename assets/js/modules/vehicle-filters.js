
/* =========================================================
   SIR KONG RIDES — JS
   vehicle-filters.js
   ========================================================= */

const DEFAULT_FILTERS = Object.freeze({
    search: "",
    category: "",
    brand: "",
    minPrice: "",
    maxPrice: "",
    transmission: "",
    fuelType: "",
    passengers: "",
    availability: "",
    rentalType: "",
    features: [],
    sortBy: "newest"
});

export function normalizeVehicleFilters(filters = {}) {
    return {
        ...DEFAULT_FILTERS,
        ...filters,
        search: String(filters.search || "").trim(),
        features: Array.isArray(filters.features)
            ? [...new Set(filters.features)]
            : []
    };
}

export function filterVehicles(vehicles = [], filters = {}) {
    const criteria = normalizeVehicleFilters(filters);

    return vehicles.filter(vehicle => {
        if (criteria.search) {
            const searchText = [
                vehicle.name,
                vehicle.brand,
                vehicle.model,
                vehicle.category
            ].filter(Boolean).join(" ").toLowerCase();

            if (!searchText.includes(criteria.search.toLowerCase())) {
                return false;
            }
        }

        if (
            criteria.category &&
            vehicle.category !== criteria.category
        ) return false;

        if (
            criteria.brand &&
            String(vehicle.brand || "").toLowerCase() !==
                criteria.brand.toLowerCase()
        ) return false;

        const price = Number(vehicle.dailyRate ?? vehicle.price);

        if (criteria.minPrice !== "" &&
            (!Number.isFinite(price) || price < Number(criteria.minPrice))) {
            return false;
        }

        if (criteria.maxPrice !== "" &&
            (!Number.isFinite(price) || price > Number(criteria.maxPrice))) {
            return false;
        }

        if (
            criteria.transmission &&
            vehicle.transmission !== criteria.transmission
        ) return false;

        if (
            criteria.fuelType &&
            vehicle.fuelType !== criteria.fuelType
        ) return false;

        if (
            criteria.passengers &&
            Number(vehicle.passengers || vehicle.seats || 0) <
                Number(criteria.passengers)
        ) return false;

        if (
            criteria.availability === "available" &&
            vehicle.available !== true
        ) return false;

        if (
            criteria.availability === "unavailable" &&
            vehicle.available !== false
        ) return false;

        if (
            criteria.rentalType &&
            !Array.isArray(vehicle.rentalTypes)
                ? vehicle.rentalType !== criteria.rentalType
                : !vehicle.rentalTypes.includes(criteria.rentalType)
        ) return false;

        if (criteria.features.length) {
            const vehicleFeatures = Array.isArray(vehicle.features)
                ? vehicle.features
                : [];

            if (!criteria.features.every(feature =>
                vehicleFeatures.includes(feature)
            )) return false;
        }

        return true;
    });
}

export function sortVehicles(vehicles = [], sortBy = "newest") {
    const result = [...vehicles];

    switch (sortBy) {
        case "price_low":
            return result.sort(
                (a, b) =>
                    Number(a.dailyRate ?? a.price ?? Infinity) -
                    Number(b.dailyRate ?? b.price ?? Infinity)
            );

        case "price_high":
            return result.sort(
                (a, b) =>
                    Number(b.dailyRate ?? b.price ?? 0) -
                    Number(a.dailyRate ?? a.price ?? 0)
            );

        case "name":
            return result.sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
            );

        case "newest":
            return result.sort((a, b) =>
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            );

        default:
            return result;
    }
}

export function getFilteredVehicles(vehicles, filters) {
    const normalized = normalizeVehicleFilters(filters);
    const filtered = filterVehicles(vehicles, normalized);

    return sortVehicles(filtered, normalized.sortBy);
}

export function clearVehicleFilters() {
    return { ...DEFAULT_FILTERS, features: [] };
}

export { DEFAULT_FILTERS };
