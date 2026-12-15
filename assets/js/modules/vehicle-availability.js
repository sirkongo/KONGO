const AVAILABILITY_ENDPOINT = "/vehicles";

function toIso(value) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function validateAvailabilityCriteria(criteria = {}) {
    const errors = {};
    const pickupAt = criteria.pickupAt || criteria.pickup;
    const returnAt = criteria.returnAt || criteria.return;

    if (!criteria.vehicleId) errors.vehicleId = "A vehicle ID is required.";
    if (!toIso(pickupAt)) errors.pickupAt = "A valid pickup date and time is required.";
    if (!toIso(returnAt)) errors.returnAt = "A valid return date and time is required.";
    if (toIso(pickupAt) && toIso(returnAt) && new Date(returnAt) <= new Date(pickupAt)) {
        errors.returnAt = "The return must be after pickup.";
    }

    return { valid: Object.keys(errors).length === 0, errors };
}

export async function checkVehicleAvailability(api, criteria, options = {}) {
    if (!api?.get) throw new Error("The vehicle availability API is unavailable.");
    const validation = validateAvailabilityCriteria(criteria);
    if (!validation.valid) {
        const error = new Error("Invalid availability search details.");
        error.validation = validation;
        throw error;
    }

    const query = new URLSearchParams({
        pickupAt: toIso(criteria.pickupAt || criteria.pickup),
        returnAt: toIso(criteria.returnAt || criteria.return)
    });
    if (criteria.rentalType) query.set("rentalType", criteria.rentalType);

    const response = await api.get(
        `${AVAILABILITY_ENDPOINT}/${encodeURIComponent(criteria.vehicleId)}/availability?${query}`,
        options
    );
    return response?.availability || response;
}

export function normalizeAvailability(response) {
    const data = response?.availability || response || {};
    return {
        available: data.available === true,
        vehicleId: data.vehicleId || "",
        pickupAt: data.pickupAt || null,
        returnAt: data.returnAt || null,
        reason: data.reason || "",
        checkedAt: data.checkedAt || null,
        requiresRecheck: true
    };
}

export function isVehicleAvailable(response) {
    return normalizeAvailability(response).available === true;
}

export { AVAILABILITY_ENDPOINT, validateAvailabilityCriteria };
