
/* =========================================================
   SIR KONG RIDES — JS
   booking.js
   ========================================================= */

export default async function initBooking(context = {}) {
    const { api } = context;
    const $ = (selector) => document.querySelector(selector);
    const form = $('[data-booking-form]');
    if (!form) return;

    const params = new URLSearchParams(location.search);
    const vehicleId = params.get('vehicleId') || params.get('id');

    const fields = {
        pickupDate: $('[data-pickup-date]'),
        pickupTime: $('[data-pickup-time]'),
        returnDate: $('[data-return-date]'),
        returnTime: $('[data-return-time]'),
        pickupLocation: $('[data-pickup-location]'),
        returnLocation: $('[data-return-location]')
    };

    const submitButton = $('[data-continue-to-checkout]');
    const errorBox = $('[data-booking-form-error]');
    const errorMessage = $('[data-booking-form-error-message]');
    const noticeBox = $('[data-booking-form-notice]');
    const noticeMessage = $('[data-booking-form-notice-message]');

    let vehicle = null;

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const result = await api[method](path, body);
        if (result?.success === false) {
            throw new Error(result.message || 'The request could not be completed.');
        }
        return result?.data ?? result ?? {};
    };

    const showError = (message) => {
        if (errorBox) errorBox.hidden = false;
        if (errorMessage) errorMessage.textContent = message;
        if (noticeBox) noticeBox.hidden = true;
    };

    const clearErrors = () => {
        if (errorBox) errorBox.hidden = true;
        form.querySelectorAll('[data-error-for]').forEach((el) => {
            el.textContent = '';
        });
    };

    const setFieldError = (name, message) => {
        const target = form.querySelector(`[data-error-for="${name}"]`);
        if (target) target.textContent = message;
    };

    function renderVehicle(data) {
        vehicle = data;
        const name = data.name || [data.brand, data.model].filter(Boolean).join(' ') || 'Selected vehicle';
        const image = data.imageUrl || data.image || data.images?.[0];

        $('[data-selected-vehicle-name]')?.replaceChildren(document.createTextNode(name));
        $('[data-selected-vehicle-category]')?.replaceChildren(
            document.createTextNode(data.category || data.type || '')
        );
        $('[data-selected-vehicle-specifications]')?.replaceChildren(
            document.createTextNode(data.transmission || data.description || '')
        );
        $('[data-selected-vehicle-price]')?.replaceChildren(
            document.createTextNode(data.dailyPrice || data.dailyRate
                ? `${data.currency || 'UGX'} ${data.dailyPrice || data.dailyRate} / day`
                : 'Price available on request')
        );

        const imageEl = $('[data-selected-vehicle-image]');
        if (imageEl && image) imageEl.src = image;

        $('[data-summary-vehicle]')?.replaceChildren(document.createTextNode(name));
        $('[data-no-vehicle-state]') && ($('[data-no-vehicle-state]').hidden = true);
        $('[data-vehicle-error]') && ($('[data-vehicle-error]').hidden = true);
        updateSummary();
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

        const pickup = fields.pickupDate?.value;
        const returned = fields.returnDate?.value;

        if (pickup && returned && returned < pickup) {
            setFieldError('returnDate', 'Return date must be after pickup date.');
            valid = false;
        }

        if (pickup && fields.pickupTime?.value && returned && fields.returnTime?.value) {
            const start = new Date(`${pickup}T${fields.pickupTime.value}`);
            const end = new Date(`${returned}T${fields.returnTime.value}`);
            if (end <= start) {
                setFieldError('returnTime', 'Return time must be after pickup time.');
                valid = false;
            }
        }

        return valid;
    }

    function updateSummary() {
        const pickup = fields.pickupDate?.value;
        const returned = fields.returnDate?.value;
        $('[data-summary-pickup]')?.replaceChildren(document.createTextNode(
            pickup ? `${pickup} ${fields.pickupTime?.value || ''}` : 'Not selected'
        ));
        $('[data-summary-return]')?.replaceChildren(document.createTextNode(
            returned ? `${returned} ${fields.returnTime?.value || ''}` : 'Not selected'
        ));

        if (submitButton) {
            submitButton.disabled = !vehicle || !pickup || !returned ||
                !fields.pickupLocation?.value || !fields.returnLocation?.value;
        }
    }

    async function loadVehicle() {
        if (!vehicleId) {
            $('[data-no-vehicle-state]') && ($('[data-no-vehicle-state]').hidden = false);
            if (submitButton) submitButton.disabled = true;
            return;
        }

        try {
            const data = await request('get', `/vehicles/${encodeURIComponent(vehicleId)}`);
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

        const payload = {
            vehicleId,
            pickupDate: fields.pickupDate.value,
            pickupTime: fields.pickupTime.value,
            returnDate: fields.returnDate.value,
            returnTime: fields.returnTime.value,
            pickupLocation: fields.pickupLocation.value,
            returnLocation: fields.returnLocation.value
        };

        try {
            submitButton.disabled = true;
            submitButton.textContent = 'Creating booking...';
            const result = await request('post', '/customer/bookings', payload);
            const bookingId = result.id || result.bookingId || result.reference;

            if (!bookingId) {
                throw new Error('The server did not return a booking reference.');
            }

            sessionStorage.setItem('sirKongBookingDraft', JSON.stringify({
                ...payload,
                bookingId,
                vehicle
            }));

            location.href = `checkout.html?bookingId=${encodeURIComponent(bookingId)}`;
        } catch (error) {
            showError(error.message);
            submitButton.disabled = false;
            submitButton.textContent = 'Continue to checkout';
        }
    });

    await loadVehicle();
    updateSummary();

    return { refreshVehicle: loadVehicle };
}
