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
    let checkout = null;
    let booking = null;

    const request = async (method, path, body, options = {}) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        return api[method](path, body, options);
    };
    const set = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value == null || value === '' ? '—' : String(value);
    };
    const formatMinor = (minor, currency = 'UGX') => {
        const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(minor || 0) / (10 ** digits));
    };
    const key = (prefix) => `${prefix}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

    async function load() {
        if (!bookingId) {
            if (warning) warning.hidden = false;
            if (warningMessage) warningMessage.textContent = 'No booking reference was provided.';
            if (submit) submit.disabled = true;
            return;
        }
        try {
            booking = await request('get', `/bookings/${encodeURIComponent(bookingId)}`);
            const vehicle = booking.vehicleSnapshot || {};
            const price = booking.priceSnapshot || {};
            const currency = price.currency || booking.currency || 'UGX';
            set('[data-checkout-reference]', booking.bookingReference || bookingId);
            set('[data-checkout-vehicle-name]', vehicle.displayName || 'Selected vehicle');
            set('[data-checkout-vehicle-category]', vehicle.category || '');
            set('[data-checkout-vehicle-specifications]', [vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(' '));
            set('[data-checkout-pickup]', booking.pickupAt ? new Date(booking.pickupAt).toLocaleString() : '—');
            set('[data-checkout-return]', booking.returnAt ? new Date(booking.returnAt).toLocaleString() : '—');
            set('[data-checkout-pickup-location]', booking.pickupLocation);
            set('[data-checkout-return-location]', booking.returnLocation);
            const days = Number(price.days || 0);
            set('[data-checkout-duration]', days ? `${days} day${days === 1 ? '' : 's'}` : '—');
            set('[data-checkout-rental-amount]', formatMinor(price.subtotalMinor, currency));
            set('[data-checkout-extras]', formatMinor(0, currency));
            set('[data-checkout-fees]', formatMinor(0, currency));
            set('[data-checkout-discount]', formatMinor(0, currency));
            set('[data-checkout-total]', formatMinor(price.totalMinor, currency));
            const image = $('[data-checkout-vehicle-image]');
            if (image && vehicle.images?.[0]) image.src = vehicle.images[0];

            const user = auth?.user || {};
            set('[data-checkout-customer-email]', user.email);
            set('[data-checkout-customer-name]', [user.firstName, user.lastName].filter(Boolean).join(' ') || user.displayName);
            set('[data-checkout-customer-phone]', user.phone);

            if (!['pending', 'awaiting_payment'].includes(String(booking.status || '').toLowerCase())) {
                if (warning) warning.hidden = false;
                if (warningMessage) warningMessage.textContent = 'This booking is not currently eligible for checkout.';
                if (submit) submit.disabled = true;
                return;
            }

            // The booking snapshot is server-authoritative. A checkout record is
            // created only after a supported payment method is available.
            if (form) form.dataset.bookingLoaded = 'true';
        } catch (error) {
            if (warning) warning.hidden = false;
            if (warningMessage) warningMessage.textContent = error.message;
            if (submit) submit.disabled = true;
        }
    }

    async function loadPaymentMethods() {
        const loading = $('[data-payment-methods-loading]');
        const empty = $('[data-payment-methods-empty]');
        const error = $('[data-payment-methods-error]');
        if (loading) loading.hidden = true;
        if (empty) empty.hidden = false;
        if (error) error.hidden = true;
        if (empty) empty.textContent = 'The backend does not currently expose a customer payment-method catalogue. Payment cannot be started until supported methods and a payment provider adapter are configured.';
        if (submit) submit.disabled = true;
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.dataset.bookingLoaded || !checkout?.id) return;
        if (!form.querySelector('[name="termsAccepted"]')?.checked) {
            if (errorBox) errorBox.hidden = false;
            if (errorMessage) errorMessage.textContent = 'Please accept the booking terms to continue.';
            return;
        }
        const selectedMethod = form.querySelector('[name="paymentMethod"]:checked');
        if (!selectedMethod) {
            if (errorBox) errorBox.hidden = false;
            if (errorMessage) errorMessage.textContent = 'No supported payment method is available yet.';
            return;
        }
        try {
            if (submit) submit.disabled = true;
            if (processing) processing.hidden = false;
            if (errorBox) errorBox.hidden = true;
            checkout = await request('post', '/checkouts', { bookingId }, {
                headers: { 'Idempotency-Key': key('checkout') }
            });
            if (!checkout?.id) throw new Error('The server did not return a checkout ID.');
            const quote = await request('post', `/checkouts/${encodeURIComponent(checkout.id)}/quote`, {});
            const quoteCurrency = quote.currency || booking.priceSnapshot?.currency || booking.currency || 'UGX';
            set('[data-checkout-total]', formatMinor(quote.totalMinor, quoteCurrency));
            set('[data-checkout-rental-amount]', formatMinor(quote.subtotalMinor, quoteCurrency));

            const payment = await request('post', '/payments', {
                checkoutId: checkout.id,
                paymentMethod: selectedMethod.value
            }, { headers: { 'Idempotency-Key': key('payment') } });

            if (payment.handoffUrl) {
                const handoff = new URL(payment.handoffUrl);
                if (handoff.protocol !== 'https:') throw new Error('The payment provider returned an insecure handoff URL.');
                location.assign(handoff.href);
                return;
            }
            set('[data-checkout-payment-status]', `Payment status: ${payment.status || 'pending'}. The provider has not supplied a payment handoff URL; do not treat this as paid.`);
            if (processing) processing.hidden = true;
            if (submit) submit.disabled = true;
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
