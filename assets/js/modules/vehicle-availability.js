
/* =========================================================
   SIR KONG RIDES — JS
   vehicle-availability.js
   ========================================================= */

const AVAILABILITY_ENDPOINT = "/vehicles/availability";

function validateAvailabilityCriteria(criteria = {}) {
    const errors = {};

    if (!criteria.vehicleId) {
        errors.vehicleId = "A vehicle ID is required.";
    }

    if (!criteria.pickup) {
        errors.pickup = "A pickup date and time are required.";
    }

    if (!criteria.return) {
        errors.return = "A return date and time are required.";
    }

    if (
        criteria.pickup &&
        criteria.return &&
        (
            !Number.isFinite(new Date(criteria.pickup).getTime()) ||
            !Number.isFinite(new Date(criteria.return).getTime()) ||
            new Date(criteria.return) <= new Date(criteria.pickup)
        )
    ) {
        errors.return = "The return date must be after pickup.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export async function checkVehicleAvailability(
    api,
    criteria,
    options = {}
) {
    if (!api?.get) {
        throw new Error("The vehicle availability API is unavailable.");
    }

    const validation = validateAvailabilityCriteria(criteria);

    if (!validation.valid) {
        const error = new Error("Invalid availability search details.");
        error.validation = validation;
        throw error;
    }

    const response = await api.get(AVAILABILITY_ENDPOINT, {
        ...options,
        query: {
            vehicleId: criteria.vehicleId,
            pickup: criteria.pickup,
            return: criteria.return,
            pickupLocation: criteria.pickupLocation || undefined,
            returnLocation: criteria.returnLocation || undefined
        }
    });

    return response?.data ?? response;
}

export function normalizeAvailability(response) {
    const data = response?.availability || response || {};

    return {
        available: data.available === true,
        vehicleId: data.vehicleId || "",
        pickup: data.pickup || null,
        return: data.return || null,
        reason: data.reason || "",
        checkedAt: data.checkedAt || null,
        requiresRecheck: true
    };
}

export function isVehicleAvailable(response) {
    return normalizeAvailability(response).available === true;
}

export { AVAILABILITY_ENDPOINT };
