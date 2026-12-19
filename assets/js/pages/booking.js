/* =========================================================
   SIR KONG RIDES — Booking page controller
   Fixed head-office locations, selectable rental type,
   live booking summary, availability check and booking creation.
   Existing page hooks and IDs are preserved.
========================================================= */

export default async function initBooking(context = {}) {
    const { api } = context;
    const $ = (selector) => document.querySelector(selector);
    const form = $('[data-booking-form]');
    if (!form) return;

    const params = new URLSearchParams(location.search);
    const vehicleId = params.get('vehicleId') || params.get('id') || params.get('vehicle');
    const HEAD_OFFICE = 'Stella, Entebbe Road, Uganda Head office.';
    const fields = {
        pickupDate: $('[data-pickup-date]'),
        pickupTime: $('[data-pickup-time]'),
        returnDate: $('[data-return-date]'),
        returnTime: $('[data-return-time]'),
        pickupLocation: $('[data-pickup-location]'),
        returnLocation: $('[data-return-location]')
    };
    const rentalTypeField = $('[data-rental-type]');
    const submitButton = $('[data-continue-to-checkout]');
    const errorBox = $('[data-booking-form-error]');
    const errorMessage = $('[data-booking-form-error-message]');
    const noticeBox = $('[data-booking-form-notice]');
    const noticeMessage = $('[data-booking-form-notice-message]');
    const availabilityStatus = $('[data-availability-status]');
    let vehicle = null;

    const request = async (method, path, body, options = {}) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        return method === 'get' || method === 'delete'
            ? api[method](path, options)
            : api[method](path, body, options);
    };
    const showError = (message) => {
        if (errorBox) errorBox.hidden = false;
        if (errorMessage) errorMessage.textContent = message;
        if (noticeBox) noticeBox.hidden = true;
    };
    const clearErrors = () => {
        if (errorBox) errorBox.hidden = true;
        form.querySelectorAll('[data-error-for]').forEach((el) => { el.textContent = ''; });
    };
    const setFieldError = (name, message) => {
        const target = form.querySelector(`[data-error-for="${name}"]`);
        if (target) target.textContent = message;
    };
    const dateTime = (date, time) => new Date(`${date}T${time || '00:00'}`).toISOString();
    const money = (minor, currency = 'UGX') => {
        const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 })
            .format(Number(minor || 0) / (10 ** digits));
    };
    const vehicleName = (data) => data.displayName || data.name ||
        [data.brand || data.make, data.model].filter(Boolean).join(' ') || 'Selected vehicle';
    const primaryImage = (data) => {
        const images = Array.isArray(data.images) ? data.images : [];
        const selected = images.find((item) => item && typeof item === 'object' && item.isPrimary && item.url)
            || images.find((item) => item && typeof item === 'object' && item.url)
            || images.find((item) => typeof item === 'string' && item)
            || data.imageUrl || data.coverImage;
        const url = typeof selected === 'string' ? selected : selected?.url;
        return typeof url === 'string' && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : '';
    };
    const rentalType = () => rentalTypeField?.value || '';
    const getRentalTypeLabel = (value) => value === 'with_driver' ? 'Car with Driver' : value === 'self_drive' ? 'Self Drive' : 'Not selected';

    function setFixedLocations() {
        [fields.pickupLocation, fields.returnLocation].forEach((select) => {
            if (!select) return;
            select.replaceChildren(new Option(HEAD_OFFICE, HEAD_OFFICE, true, true));
            select.value = HEAD_OFFICE;
        });
        const unavailable = $('[data-location-unavailable]');
        if (unavailable) unavailable.hidden = true;
    }

    function configureRentalTypes(data) {
        if (!rentalTypeField) return;
        const configured = Array.isArray(data.rentalTypes) ? data.rentalTypes : [];
        const supported = configured.length ? configured : ['self_drive', 'with_driver'];
        Array.from(rentalTypeField.options).forEach((option) => {
            if (!option.value) return;
            option.disabled = !supported.includes(option.value);
        });
        if (rentalTypeField.value && !supported.includes(rentalTypeField.value)) rentalTypeField.value = '';
        if (submitButton && !rentalType()) submitButton.disabled = true;
    }

    function renderVehicle(data) {
        vehicle = data;
        const name = vehicleName(data);
        const image = primaryImage(data);
        $('[data-selected-vehicle-name]')?.replaceChildren(document.createTextNode(name));
        $('[data-selected-vehicle-category]')?.replaceChildren(document.createTextNode(data.categoryName || data.category?.name || data.category || data.categoryId || ''));
        $('[data-selected-vehicle-specifications]')?.replaceChildren(document.createTextNode([
            data.transmission, data.fuelType, data.capacity?.passengers ? `${data.capacity.passengers} seats` : ''
        ].filter(Boolean).join(' · ')));
        const price = data.rates?.dailyRateMinor != null
            ? `${money(data.rates.dailyRateMinor, data.currency || 'UGX')} / day`
            : 'Price available on request';
        $('[data-selected-vehicle-price]')?.replaceChildren(document.createTextNode(price));
        const imageEl = $('[data-selected-vehicle-image]');
        if (imageEl) {
            if (image) imageEl.src = image;
            else imageEl.removeAttribute('src');
            imageEl.alt = `${name} image`;
        }
        $('[data-summary-vehicle]')?.replaceChildren(document.createTextNode(name));
        const noVehicle = $('[data-no-vehicle-state]');
        if (noVehicle) noVehicle.hidden = true;
        const vehicleError = $('[data-vehicle-error]');
        if (vehicleError) vehicleError.hidden = true;
        configureRentalTypes(data);
        updateSummary();
    }

    function getRentalDays() {
        const pickup = fields.pickupDate?.value;
        const returned = fields.returnDate?.value;
        const pickupTime = fields.pickupTime?.value || '00:00';
        const returnTime = fields.returnTime?.value || '00:00';
        if (!pickup || !returned) return 0;
        const start = new Date(`${pickup}T${pickupTime}`);
        const end = new Date(`${returned}T${returnTime}`);
        if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return 0;
        return Math.ceil((end - start) / 86400000);
    }

    function updateSummary() {
        const pickup = fields.pickupDate?.value;
        const returned = fields.returnDate?.value;
        $('[data-summary-pickup]')?.replaceChildren(document.createTextNode(pickup ? `${pickup} ${fields.pickupTime?.value || ''}` : 'Not selected'));
        $('[data-summary-return]')?.replaceChildren(document.createTextNode(returned ? `${returned} ${fields.returnTime?.value || ''}` : 'Not selected'));
        const rentalSummary = $('[data-summary-rental-type]');
        if (rentalSummary) rentalSummary.textContent = getRentalTypeLabel(rentalType());
        const days = getRentalDays();
        const dailyRate = Number(vehicle?.rates?.dailyRateMinor);
        const estimate = $('[data-booking-estimate]');
        if (estimate) {
            estimate.textContent = days && Number.isSafeInteger(dailyRate) && dailyRate >= 0
                ? `${money(dailyRate * days, vehicle.currency || 'UGX')} (${days} day${days === 1 ? '' : 's'})`
                : 'Select your rental period';
        }
        if (submitButton) {
            submitButton.disabled = !vehicle || !rentalType() || !pickup || !returned ||
                !fields.pickupLocation?.value || !fields.returnLocation?.value;
        }
    }

    function validate() {
        clearErrors();
        let valid = true;
        Object.entries(fields).forEach(([name, field]) => {
            if (!field?.value.trim()) {
                setFieldError(name, 'This field is required.');
                valid = false;
            }
        });
        if (!rentalType()) {
            setFieldError('rentalType', 'Select Self Drive or Car with Driver.');
            valid = false;
        }
        const pickup = fields.pickupDate?.value;
        const returned = fields.returnDate?.value;
        const start = pickup && fields.pickupTime?.value ? new Date(`${pickup}T${fields.pickupTime.value}`) : null;
        const end = returned && fields.returnTime?.value ? new Date(`${returned}T${fields.returnTime.value}`) : null;
        if (start && (!Number.isFinite(start.getTime()) || start <= new Date())) {
            setFieldError('pickupDate', 'Pickup must be in the future.');
            valid = false;
        }
        if (start && end && (!Number.isFinite(end.getTime()) || end <= start)) {
            setFieldError('returnTime', 'Return must be after pickup.');
            valid = false;
        }
        if (vehicle && Array.isArray(vehicle.rentalTypes) && vehicle.rentalTypes.length && !vehicle.rentalTypes.includes(rentalType())) {
            setFieldError('rentalType', 'This rental type is not available for the selected vehicle.');
            valid = false;
        }
        return valid;
    }

    async function loadVehicle() {
        if (!vehicleId) {
            const state = $('[data-no-vehicle-state]');
            if (state) state.hidden = false;
            if (submitButton) submitButton.disabled = true;
            return;
        }
        try {
            const response = await request('get', `/vehicles/${encodeURIComponent(vehicleId)}`);
            const data = response?.vehicle || response?.data?.vehicle || response?.data || response;
            if (!data || !(data.vehicleId || data.id || data._id)) throw new Error('The selected vehicle could not be found.');
            renderVehicle(data);
        } catch (error) {
            const box = $('[data-vehicle-error]');
            if (box) {
                box.hidden = false;
                const paragraph = box.querySelector('p');
                if (paragraph) paragraph.textContent = error.message;
            }
            if (submitButton) submitButton.disabled = true;
        }
    }

    Object.values(fields).forEach((field) => {
        field?.addEventListener('change', updateSummary);
        field?.addEventListener('input', updateSummary);
    });
    rentalTypeField?.addEventListener('change', updateSummary);
    $('[data-retry-vehicle]')?.addEventListener('click', loadVehicle);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!validate()) {
            showError('Please correct the highlighted fields.');
            return;
        }
        if (!vehicleId || !vehicle) {
            showError('Select a vehicle before continuing.');
            return;
        }
        let pickupAt;
        let returnAt;
        try {
            pickupAt = dateTime(fields.pickupDate.value, fields.pickupTime.value);
            returnAt = dateTime(fields.returnDate.value, fields.returnTime.value);
        } catch {
            showError('Enter valid pickup and return dates and times.');
            return;
        }
        const payload = {
            vehicleId: vehicle.vehicleId || vehicle.id || vehicle._id || vehicleId,
            rentalType: rentalType(),
            pickupAt,
            returnAt,
            pickupLocation: HEAD_OFFICE,
            returnLocation: HEAD_OFFICE,
            extras: []
        };
        try {
            submitButton.disabled = true;
            submitButton.textContent = 'Checking availability...';
            const query = new URLSearchParams({ pickupAt, returnAt, rentalType: payload.rentalType });
            const availability = await request('get', `/vehicles/${encodeURIComponent(payload.vehicleId)}/availability?${query}`);
            if (availability?.available !== true) {
                throw new Error('The vehicle is not available for the selected dates. Please choose another period.');
            }
            if (availabilityStatus) availabilityStatus.textContent = 'Vehicle availability confirmed. Creating your booking...';
            submitButton.textContent = 'Creating booking...';
            const idempotencyKey = `booking:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
            const result = await request('post', '/bookings', payload, { headers: { 'Idempotency-Key': idempotencyKey } });
            const bookingId = result?.bookingId || result?.id;
            if (!bookingId) throw new Error('The server did not return a booking ID.');
            try {
                sessionStorage.setItem('sirKongBookingDraft', JSON.stringify({ ...payload, bookingId, vehicle }));
            } catch { /* Session storage is optional; the booking is already saved by the server. */ }
            location.href = `checkout.html?bookingId=${encodeURIComponent(bookingId)}`;
        } catch (error) {
            showError(error.message || 'Your booking could not be created. Please try again.');
            if (availabilityStatus) availabilityStatus.textContent = 'Availability must be confirmed again before booking.';
            submitButton.disabled = false;
            submitButton.textContent = 'Check availability and continue';
        }
    });

    setFixedLocations();
    await loadVehicle();
    updateSummary();
    return { refreshVehicle: loadVehicle };
}
