/* =========================================================
   SIR KONG RIDES — Booking page controller
   Loads the selected published vehicle from GET /vehicles/:id.
   Existing form hooks and booking/checkout flow are preserved.
========================================================= */

export default async function initBooking(context = {}) {
    const { api } = context;
    const $ = (selector) => document.querySelector(selector);
    const form = $('[data-booking-form]');
    if (!form) return;
    const params = new URLSearchParams(location.search);
    const vehicleId = params.get("vehicleId") || params.get("id") || params.get("vehicle");
    const fields = {
        pickupDate: $('[data-pickup-date]'), pickupTime: $('[data-pickup-time]'),
        returnDate: $('[data-return-date]'), returnTime: $('[data-return-time]'),
        pickupLocation: $('[data-pickup-location]'), returnLocation: $('[data-return-location]')
    };
    const submitButton = $('[data-continue-to-checkout]');
    const errorBox = $('[data-booking-form-error]');
    const errorMessage = $('[data-booking-form-error-message]');
    const noticeBox = $('[data-booking-form-notice]');
    const noticeMessage = $('[data-booking-form-notice-message]');
    const availabilityStatus = $('[data-availability-status]');
    let vehicle = null;
    let destinations = [];

    const request = async (method, path, body, options = {}) => {
        if (!api?.[method]) throw new Error("The API client is unavailable.");
        return method === "get" || method === "delete" ? api[method](path, options) : api[method](path, body, options);
    };
    const showError = (message) => { if (errorBox) errorBox.hidden = false; if (errorMessage) errorMessage.textContent = message; if (noticeBox) noticeBox.hidden = true; };
    const clearErrors = () => { if (errorBox) errorBox.hidden = true; form.querySelectorAll("[data-error-for]").forEach((el) => { el.textContent = ""; }); };
    const setFieldError = (name, message) => { const target = form.querySelector(`[data-error-for="${name}"]`); if (target) target.textContent = message; };
    const dateTime = (date, time) => new Date(`${date}T${time || "00:00"}`).toISOString();
    const rentalType = () => vehicle?.rentalTypes?.[0] || "";
    const money = (minor, currency = "UGX") => {
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(minor) / (10 ** digits));
    };
    const vehicleName = (data) => data.displayName || data.name || [data.brand || data.make, data.model].filter(Boolean).join(" ") || "Selected vehicle";
    const primaryImage = (data) => {
        const images = Array.isArray(data.images) ? data.images : [];
        const selected = images.find((item) => item && typeof item === "object" && item.isPrimary && item.url)
            || images.find((item) => item && typeof item === "object" && item.url)
            || images.find((item) => typeof item === "string" && item)
            || data.imageUrl || data.coverImage;
        const url = typeof selected === "string" ? selected : selected?.url;
        return typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : "";
    };

    function renderVehicle(data) {
        vehicle = data;
        const name = vehicleName(data);
        const image = primaryImage(data);
        $('[data-selected-vehicle-name]')?.replaceChildren(document.createTextNode(name));
        $('[data-selected-vehicle-category]')?.replaceChildren(document.createTextNode(data.categoryName || data.category?.name || data.category || data.categoryId || ""));
        $('[data-selected-vehicle-specifications]')?.replaceChildren(document.createTextNode([data.transmission, data.fuelType, data.capacity?.passengers ? `${data.capacity.passengers} seats` : ""].filter(Boolean).join(" · ")));
        const price = data.rates?.dailyRateMinor != null ? `${money(data.rates.dailyRateMinor, data.currency || "UGX")} / day` : "Price available on request";
        $('[data-selected-vehicle-price]')?.replaceChildren(document.createTextNode(price));
        const imageEl = $('[data-selected-vehicle-image]');
        if (imageEl) {
            if (image) imageEl.src = image;
            else imageEl.removeAttribute("src");
            imageEl.alt = `${name} image`;
        }
        $('[data-summary-vehicle]')?.replaceChildren(document.createTextNode(name));
        const noVehicle = $('[data-no-vehicle-state]'); if (noVehicle) noVehicle.hidden = true;
        const vehicleError = $('[data-vehicle-error]'); if (vehicleError) vehicleError.hidden = true;
        if (submitButton && !rentalType()) submitButton.disabled = true;
        updateSummary();
    }

    function validate() {
        clearErrors();
        let valid = true;
        Object.entries(fields).forEach(([name, field]) => {
            if (!field?.value.trim()) { setFieldError(name, "This field is required."); valid = false; }
        });
        if (!rentalType()) { showError("This vehicle has no configured rental type. Please contact support."); valid = false; }
        const pickup = fields.pickupDate?.value, returned = fields.returnDate?.value;
        if (pickup && returned && fields.pickupTime?.value && fields.returnTime?.value) {
            const start = new Date(`${pickup}T${fields.pickupTime.value}`);
            const end = new Date(`${returned}T${fields.returnTime.value}`);
            if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) { setFieldError("returnTime", "Return must be after pickup."); valid = false; }
            if (start <= new Date()) { setFieldError("pickupDate", "Pickup must be in the future."); valid = false; }
        }
        return valid;
    }

    function updateSummary() {
        const pickup = fields.pickupDate?.value, returned = fields.returnDate?.value;
        $('[data-summary-pickup]')?.replaceChildren(document.createTextNode(pickup ? `${pickup} ${fields.pickupTime?.value || ""}` : "Not selected"));
        $('[data-summary-return]')?.replaceChildren(document.createTextNode(returned ? `${returned} ${fields.returnTime?.value || ""}` : "Not selected"));
        if (submitButton) submitButton.disabled = !vehicle || !rentalType() || !pickup || !returned || !fields.pickupLocation?.value || !fields.returnLocation?.value;
    }

    async function loadDestinations() {
        const pickup = fields.pickupLocation, returned = fields.returnLocation;
        if (!pickup || !returned) return;
        try {
            const result = await request("get", "/destinations?limit=50");
            destinations = Array.isArray(result) ? result : result?.items || result?.destinations || [];
            [pickup, returned].forEach((select) => {
                const current = select.value;
                select.replaceChildren(new Option("Select a location", ""));
                destinations.forEach((destination) => {
                    const label = destination.name || destination.displayName || destination.title;
                    if (label) select.add(new Option(label, label));
                });
                if (current) select.value = current;
            });
            const unavailable = $("[data-location-unavailable]"); if (unavailable) unavailable.hidden = destinations.length > 0;
        } catch (error) {
            const unavailable = $("[data-location-unavailable]"); if (unavailable) unavailable.hidden = false;
            [pickup, returned].forEach((select) => { if (select.options.length === 1) select.options[0].textContent = "Locations unavailable"; });
            console.warn("Booking destinations could not be loaded:", error.message);
        }
    }

    async function loadVehicle() {
        if (!vehicleId) {
            const state = $("[data-no-vehicle-state]"); if (state) state.hidden = false;
            if (submitButton) submitButton.disabled = true;
            return;
        }
        try {
            const response = await request("get", `/vehicles/${encodeURIComponent(vehicleId)}`);
            const data = response?.vehicle || response?.data?.vehicle || response?.data || response;
            if (!data || !(data.vehicleId || data.id || data._id)) throw new Error("The selected vehicle could not be found.");
            renderVehicle(data);
        } catch (error) {
            const box = $("[data-vehicle-error]");
            if (box) { box.hidden = false; const paragraph = box.querySelector("p"); if (paragraph) paragraph.textContent = error.message; }
            if (submitButton) submitButton.disabled = true;
        }
    }

    Object.values(fields).forEach((field) => { field?.addEventListener("change", updateSummary); field?.addEventListener("input", updateSummary); });
    $("[data-retry-vehicle]")?.addEventListener("click", loadVehicle);
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!validate()) { showError("Please correct the highlighted fields."); return; }
        if (!vehicleId || !vehicle) { showError("Select a vehicle before continuing."); return; }
        let pickupAt, returnAt;
        try { pickupAt = dateTime(fields.pickupDate.value, fields.pickupTime.value); returnAt = dateTime(fields.returnDate.value, fields.returnTime.value); }
        catch { showError("Enter valid pickup and return dates and times."); return; }
        const payload = {
            vehicleId: vehicle.vehicleId || vehicle.id || vehicle._id || vehicleId,
            rentalType: rentalType(), pickupAt, returnAt,
            pickupLocation: fields.pickupLocation.value,
            returnLocation: fields.returnLocation.value,
            extras: []
        };
        try {
            submitButton.disabled = true; submitButton.textContent = "Checking availability...";
            const query = new URLSearchParams({ pickupAt, returnAt, rentalType: payload.rentalType });
            const availability = await request("get", `/vehicles/${encodeURIComponent(payload.vehicleId)}/availability?${query}`);
            if (availability?.available !== true) throw new Error("The vehicle is not available for the selected dates. Please choose another period.");
            if (availabilityStatus) availabilityStatus.textContent = "Vehicle availability confirmed. Creating your booking...";
            submitButton.textContent = "Creating booking...";
            const idempotencyKey = `booking:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
            const result = await request("post", "/bookings", payload, { headers: { "Idempotency-Key": idempotencyKey } });
            const bookingId = result.bookingId || result.id;
            if (!bookingId) throw new Error("The server did not return a booking ID.");
            sessionStorage.setItem("sirKongBookingDraft", JSON.stringify({ ...payload, bookingId, vehicle }));
            location.href = `checkout.html?bookingId=${encodeURIComponent(bookingId)}`;
        } catch (error) {
            showError(error.message);
            if (availabilityStatus) availabilityStatus.textContent = "Availability must be confirmed again before booking.";
            submitButton.disabled = false; submitButton.textContent = "Check availability and continue";
        }
    });

    await Promise.all([loadVehicle(), loadDestinations()]);
    updateSummary();
    return { refreshVehicle: loadVehicle, refreshDestinations: loadDestinations };
}
