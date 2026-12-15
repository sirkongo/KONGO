const BOOKING_ENDPOINT = "/bookings";

function createIdempotencyKey(prefix = "booking") {
    const random = globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return `${prefix}:${random}`;
}

function toIso(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) {
        throw new TypeError("A valid date and time are required.");
    }
    return date.toISOString();
}

export async function checkVehicleAvailability(api, criteria, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!criteria?.vehicleId) throw new Error("A vehicle must be selected.");

    const pickupAt = criteria.pickupAt || criteria.pickup;
    const returnAt = criteria.returnAt || criteria.return;
    if (!pickupAt || !returnAt) throw new Error("Pickup and return date/time are required.");

    const query = new URLSearchParams({
        pickupAt: toIso(pickupAt),
        returnAt: toIso(returnAt)
    });
    if (criteria.rentalType) query.set("rentalType", criteria.rentalType);

    return api.get(
        `/vehicles/${encodeURIComponent(criteria.vehicleId)}/availability?${query}`,
        options
    );
}

export async function createBooking(api, bookingData, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!bookingData || typeof bookingData !== "object") {
        throw new TypeError("Booking information is required.");
    }

    const payload = {
        vehicleId: bookingData.vehicleId,
        rentalType: bookingData.rentalType,
        pickupAt: toIso(bookingData.pickupAt || bookingData.pickup),
        returnAt: toIso(bookingData.returnAt || bookingData.return),
        pickupLocation: String(bookingData.pickupLocation || "").trim(),
        returnLocation: String(bookingData.returnLocation || "").trim(),
        extras: Array.isArray(bookingData.extras) ? bookingData.extras : []
    };

    if (!payload.vehicleId || !payload.rentalType || !payload.pickupLocation || !payload.returnLocation) {
        throw new Error("Vehicle, rental type, dates and both locations are required.");
    }

    const idempotencyKey = options.idempotencyKey || createIdempotencyKey();
    const requestOptions = {
        ...options,
        headers: {
            ...(options.headers || {}),
            "Idempotency-Key": idempotencyKey
        }
    };
    delete requestOptions.idempotencyKey;

    return api.post(BOOKING_ENDPOINT, payload, requestOptions);
}

export async function getCustomerBookings(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    return api.get(BOOKING_ENDPOINT, options);
}

export async function getBookingById(api, bookingId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!bookingId) throw new Error("A booking ID is required.");
    return api.get(`${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}`, options);
}

export async function updateBooking(api, bookingId, changes, options = {}) {
    if (!api?.patch) throw new Error("API client does not support PATCH.");
    if (!bookingId) throw new Error("A booking ID is required.");
    return api.patch(`${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}`, changes, options);
}

export async function requestBookingCancellation(api, bookingId, reason = "", options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!bookingId) throw new Error("A booking ID is required.");
    return api.post(
        `${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}/cancel`,
        { reason: String(reason || "").trim() },
        options
    );
}

export { BOOKING_ENDPOINT };
