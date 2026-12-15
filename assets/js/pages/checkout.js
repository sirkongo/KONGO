
/* =========================================================
   SIR KONG RIDES — JS
   checkout.js
   ========================================================= */

export default async function initCheckout({ api, auth } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const params = new URLSearchParams(location.search);
    const bookingId = params.get('bookingId') || params.get('id');

    const form = $('[data-checkout-form]');
    const submit = $('[data-submit-checkout]');
    const errorBox = $('[data-checkout-error]');
    const errorMessage = $('[data-checkout-error-message]');
    const warning = $('[data-checkout-warning]');
    const warningMessage = $('[data-checkout-warning-message]');
    const processing = $('[data-checkout-processing]');

    const set = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value == null || value === '' ? '—' : String(value);
    };

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const response = await api[method](path, body);
        if (response?.success === false) throw new Error(response.message || 'Checkout request failed.');
        return response?.data ?? response ?? {};
    };

    async function load() {
        if (!bookingId) {
            if (warning) warning.hidden = false;
            if (warningMessage) warningMessage.textContent = 'No booking reference was provided.';
            if (submit) submit.disabled = true;
            return;
        }

        try {
            const booking = await request('get', `/customer/bookings/${encodeURIComponent(bookingId)}`);
            const vehicle = booking.vehicle || {};
            set('[data-checkout-reference]', booking.reference || bookingId);
            set('[data-checkout-vehicle-name]', booking.vehicleName || vehicle.name);
            set('[data-checkout-vehicle-category]', vehicle.category || booking.category);
            set('[data-checkout-vehicle-specifications]', vehicle.transmission || vehicle.description);
            set('[data-checkout-pickup]', booking.pickupDate);
            set('[data-checkout-return]', booking.returnDate);
            set('[data-checkout-pickup-location]', booking.pickupLocation);
            set('[data-checkout-return-location]', booking.returnLocation);
            set('[data-checkout-rental-amount]', booking.rentalAmount);
            set('[data-checkout-fees]', booking.additionalFees);
            set('[data-checkout-discount]', booking.discount);
            set('[data-checkout-total]', booking.totalAmount || booking.total);

            const image = $('[data-checkout-vehicle-image]');
            if (image && (vehicle.imageUrl || booking.vehicleImage)) {
                image.src = vehicle.imageUrl || booking.vehicleImage;
            }

            const user = auth?.getCurrentUser?.();
            set('[data-checkout-customer-email]', user?.email || booking.customerEmail);
            set('[data-checkout-customer-name]', booking.customerName || user?.displayName);
            set('[data-checkout-customer-phone]', booking.customerPhone);

            if (form) form.dataset.bookingLoaded = 'true';
        } catch (error) {
            if (warning) warning.hidden = false;
            if (warningMessage) warningMessage.textContent = error.message;
            if (submit) submit.disabled = true;
        }
    }

    async function loadPaymentMethods() {
        const container = $('[data-payment-methods]');
        const loading = $('[data-payment-methods-loading]');
        const empty = $('[data-payment-methods-empty]');
        const error = $('[data-payment-methods-error]');

        if (loading) loading.hidden = false;
        if (empty) empty.hidden = true;
        if (error) error.hidden = true;

        try {
            const result = await request('get', '/customer/payment-methods');
            const methods = Array.isArray(result) ? result : result.items || result.methods || [];
            if (loading) loading.hidden = true;

            if (!container || !methods.length) {
                if (empty) empty.hidden = false;
                return;
            }

            container.querySelectorAll('[data-generated-payment-method]').forEach((el) => el.remove());

            methods.forEach((method, index) => {
                const label = document.createElement('label');
                label.className = 'payment-method-option';
                label.dataset.generatedPaymentMethod = 'true';

                const radio = document.createElement('input');
                radio.type = 'radio';
                radio.name = 'paymentMethod';
                radio.value = method.id || method.code || method.name;
                radio.required = index === 0;

                const name = document.createElement('span');
                name.textContent = method.displayName || method.name || 'Payment method';

                label.append(radio, name);
                container.append(label);
            });
        } catch (error) {
            if (loading) loading.hidden = true;
            if (error) {
                error.hidden = false;
                const p = error.querySelector('p');
                if (p) p.textContent = error.message;
            }
        }
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.dataset.bookingLoaded) return;

        if (!form.querySelector('[name="termsAccepted"]')?.checked) {
            if (errorBox) errorBox.hidden = false;
            if (errorMessage) errorMessage.textContent = 'Please accept the booking terms to continue.';
            return;
        }

        const selectedMethod = form.querySelector('[name="paymentMethod"]:checked');
        if (!selectedMethod) {
            if (errorBox) errorBox.hidden = false;
            if (errorMessage) errorMessage.textContent = 'Please select a payment method.';
            return;
        }

        try {
            if (submit) submit.disabled = true;
            if (processing) processing.hidden = false;
            if (errorBox) errorBox.hidden = true;

            const result = await request('post', '/customer/payments', {
                bookingId,
                paymentMethod: selectedMethod.value,
                billingNotes: form.querySelector('[name="billingNotes"]')?.value || ''
            });

            if (result.redirectUrl) {
                location.href = result.redirectUrl;
                return;
            }

            location.href = `booking-success.html?bookingId=${encodeURIComponent(
                result.bookingId || bookingId
            )}`;
        } catch (error) {
            if (processing) processing.hidden = true;
            if (submit) submit.disabled = false;
            if (errorBox) errorBox.hidden = false;
            if (errorMessage) errorMessage.textContent = error.message;
        }
    });

    $('[data-retry-checkout-booking]')?.addEventListener('click', load);
    await load();
    await loadPaymentMethods();

    return { refresh: load, refreshPaymentMethods: loadPaymentMethods };
}
