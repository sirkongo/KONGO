
const BOOKING_ENDPOINT = "/customer/bookings";
const AVAILABILITY_ENDPOINT = "/vehicles/availability";

export async function checkVehicleAvailability(api, criteria, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    if (!criteria || typeof criteria !== "object") {
        throw new TypeError("Booking search criteria are required.");
    }

    const response = await api.get(AVAILABILITY_ENDPOINT, {
        ...options,
        query: criteria
    });

    return response?.data ?? response;
}

export async function createBooking(api, bookingData, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");

    if (!bookingData || typeof bookingData !== "object") {
        throw new TypeError("Booking information is required.");
    }

    if (!bookingData.vehicleId) {
        throw new Error("A vehicle must be selected.");
    }

    if (!bookingData.pickup || !bookingData.return) {
        throw new Error("Pickup and return details are required.");
    }

    if (
        new Date(bookingData.return).getTime() <=
        new Date(bookingData.pickup).getTime()
    ) {
        throw new Error("Return must be after pickup.");
    }

    // The backend must recheck availability, eligibility and final pricing.
    return api.post(BOOKING_ENDPOINT, bookingData, options);
}

export async function getCustomerBookings(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(BOOKING_ENDPOINT, options);
    return response?.data ?? response;
}

export async function getBookingById(api, bookingId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!bookingId) throw new Error("A booking ID is required.");

    const response = await api.get(
        `${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}`,
        options
    );

    return response?.data ?? response;
}

export async function updateBooking(api, bookingId, changes, options = {}) {
    if (!api?.put) throw new Error("API client is unavailable.");
    if (!bookingId) throw new Error("A booking ID is required.");

    return api.put(
        `${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}`,
        changes,
        options
    );
}

export async function requestBookingCancellation(api, bookingId, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!bookingId) throw new Error("A booking ID is required.");

    return api.post(
        `${BOOKING_ENDPOINT}/${encodeURIComponent(bookingId)}/cancel`,
        {},
        options
    );
}
