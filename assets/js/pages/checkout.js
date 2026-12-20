import { PAYMENT_METHODS, findPaymentMethod } from "../modules/payment-methods.js";
import { createPayment, getPaymentRedirectUrl } from "../modules/payment-processing.js";
import { normalizePaymentStatus, getPaymentStatusMessage } from "../modules/payment-status.js";

/* =========================================================
   SIR KONG RIDES — Checkout page controller
   Loads the server-saved booking and starts checkout only
   when a payment method is actually available in the page.
   Never marks a booking as paid based on a browser redirect.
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
    let booking = null;
    let checkout = null;

    const request = async (method, path, body, options = {}) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        return method === 'get' || method === 'delete'
            ? api[method](path, options)
            : api[method](path, body, options);
    };
    const set = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value == null || value === '' ? '—' : String(value);
    };
    const formatMinor = (minor, currency = 'UGX') => {
        const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 })
            .format(Number(minor || 0) / (10 ** digits));
    };
    const key = (prefix) => `${prefix}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    const showWarning = (message) => {
        if (warning) warning.hidden = false;
        if (warningMessage) warningMessage.textContent = message;
    };
    const showError = (message) => {
        if (errorBox) errorBox.hidden = false;
        if (errorMessage) errorMessage.textContent = message;
    };

    async function load() {
        if (!bookingId) {
            showWarning('No booking reference was provided. Return to the booking page and try again.');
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
            set('[data-checkout-duration]', price.days ? `${price.days} day${price.days === 1 ? '' : 's'}` : '—');
            set('[data-checkout-rental-amount]', formatMinor(price.subtotalMinor, currency));
            set('[data-checkout-extras]', formatMinor(0, currency));
            set('[data-checkout-fees]', formatMinor((Number(price.taxMinor) || 0) + (Number(price.serviceFeeMinor) || 0), currency));
            set('[data-checkout-discount]', formatMinor(price.discountMinor, currency));
            set('[data-checkout-total]', formatMinor(price.totalMinor, currency));
            set('[data-checkout-rental-type]', booking.rentalType === 'with_driver' ? 'Car with Driver' : booking.rentalType === 'self_drive' ? 'Self Drive' : booking.rentalType);
            const image = $('[data-checkout-vehicle-image]');
            const firstImage = Array.isArray(vehicle.images) ? vehicle.images[0] : '';
            const imageUrl = typeof firstImage === 'string' ? firstImage : firstImage?.url;
            if (image && imageUrl) image.src = imageUrl;

            const user = auth?.user || {};
            set('[data-checkout-customer-email]', user.email);
            set('[data-checkout-customer-name]', [user.firstName, user.lastName].filter(Boolean).join(' ') || user.displayName);
            set('[data-checkout-customer-phone]', user.phone);

            if (!['pending', 'awaiting_payment'].includes(String(booking.status || '').toLowerCase())) {
                showWarning('This booking is not currently eligible for checkout.');
                if (submit) submit.disabled = true;
                return;
            }
            if (form) form.dataset.bookingLoaded = 'true';
            updateSubmitState();
        } catch (error) {
            showWarning(error.message || 'The booking could not be loaded.');
            if (submit) submit.disabled = true;
        }
    }

    function selectedPaymentMethod() {
        return form?.querySelector('[name="paymentMethod"]:checked') || null;
    }

    function updateSubmitState() {
        if (!submit) return;
        const hasMethod = Boolean(selectedPaymentMethod());
        const phone = normalizeUgandaMobileNumber(form?.querySelector('[name="mobileMoneyNumber"]')?.value);
        submit.disabled = !form?.dataset.bookingLoaded || !hasMethod || !phone || !booking || Boolean(checkout);
    }

    async function loadPaymentMethods() {
        const container = $('[data-payment-methods]');
        const loading = $('[data-payment-methods-loading]');
        const empty = $('[data-payment-methods-empty]');
        const error = $('[data-payment-methods-error]');
        if (!container) return;

        if (loading) loading.hidden = true;
        if (empty) empty.hidden = true;
        if (error) error.hidden = true;

        container.querySelectorAll('[data-rendered-payment-option], [data-mobile-money-number-field]')
            .forEach(node => node.remove());

        PAYMENT_METHODS.forEach(method => {
            const label = document.createElement('label');
            label.className = 'payment-method';
            label.dataset.renderedPaymentOption = 'true';

            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'paymentMethod';
            radio.value = method.id;
            radio.required = true;

            const content = document.createElement('span');
            content.className = 'payment-method__content';
            const title = document.createElement('strong');
            title.textContent = method.name;
            const description = document.createElement('small');
            description.textContent = method.description;
            content.append(title, description);
            label.append(radio, content);
            container.append(label);
        });

        const field = document.createElement('div');
        field.className = 'form-field mobile-money-number-field';
        field.dataset.mobileMoneyNumberField = 'true';
        field.hidden = true;

        const label = document.createElement('label');
        label.htmlFor = 'checkout-mobile-money-number';
        label.textContent = 'Mobile Money number';

        const input = document.createElement('input');
        input.type = 'tel';
        input.id = 'checkout-mobile-money-number';
        input.name = 'mobileMoneyNumber';
        input.inputMode = 'tel';
        input.autocomplete = 'tel';
        input.placeholder = 'e.g. 0772 123 456';
        input.maxLength = 16;
        input.setAttribute('aria-describedby', 'checkout-mobile-money-help');

        const help = document.createElement('p');
        help.id = 'checkout-mobile-money-help';
        help.className = 'form-help';
        help.textContent = 'Enter the phone number registered to the selected Mobile Money account.';

        field.append(label, input, help);
        container.append(field);

        const updatePhoneField = () => {
            const method = findPaymentMethod(PAYMENT_METHODS, selectedPaymentMethod()?.value);
            const required = Boolean(method?.requiresPhoneNumber);
            field.hidden = !required;
            input.required = required;
            label.textContent = method?.id === 'mtn'
                ? 'MTN Mobile Money number'
                : 'Airtel Money number';
            input.placeholder = method?.id === 'mtn'
                ? 'Enter your MTN number'
                : 'Enter your Airtel number';
            if (!required) input.value = '';
            updateSubmitState();
        };

        container.addEventListener('change', event => {
            if (event.target?.name === 'paymentMethod') updatePhoneField();
        });
        input.addEventListener('input', updateSubmitState);
        updatePhoneField();
    }

    function normalizeUgandaMobileNumber(value) {
        const digits = String(value || '').replace(/\D/g, '');
        if (/^0[237]\d{8}$/.test(digits)) return `256${digits.slice(1)}`;
        if (/^256[237]\d{8}$/.test(digits)) return digits;
        return null;
    }

    form?.addEventListener('change', (event) => {
        if (event.target?.name === 'paymentMethod') updateSubmitState();
    });

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.dataset.bookingLoaded || !booking) return;
        if (!form.querySelector('[name="termsAccepted"]')?.checked) {
            showError('Please accept the booking terms to continue.');
            return;
        }
        const selectedMethod = selectedPaymentMethod();
        if (!selectedMethod) {
            showError('Please select MTN Mobile Money or Airtel Money.');
            return;
        }
        const mobileMoneyInput = form.querySelector('[name="mobileMoneyNumber"]');
        const mobileMoneyNumber = normalizeUgandaMobileNumber(mobileMoneyInput?.value);
        if (!mobileMoneyNumber) {
            showError('Enter a valid Uganda Mobile Money number, for example 0772 123 456.');
            mobileMoneyInput?.focus();
            return;
        }
        try {
            if (submit) submit.disabled = true;
            if (processing) processing.hidden = false;
            if (errorBox) errorBox.hidden = true;
            checkout = await request('post', '/checkouts', { bookingId }, {
                headers: { 'Idempotency-Key': key('checkout') }
            });
            const checkoutId = checkout?.checkoutId || checkout?.id;
            if (!checkoutId) throw new Error('The server did not return a checkout ID.');
            const quote = await request('post', `/checkouts/${encodeURIComponent(checkoutId)}/quote`, {});
            const quoteCurrency = quote.currency || booking.priceSnapshot?.currency || booking.currency || 'UGX';
            set('[data-checkout-total]', formatMinor(quote.totalMinor, quoteCurrency));
            set('[data-checkout-rental-amount]', formatMinor(quote.subtotalMinor, quoteCurrency));

            const payment = await createPayment(api, {
                checkoutId,
                paymentMethod: selectedMethod.value,
                phoneNumber: mobileMoneyNumber,
                returnUrl: `${location.origin}/booking-success.html?bookingId=${encodeURIComponent(bookingId)}`
            }, { headers: { 'Idempotency-Key': key('payment') } });

            const handoffUrl = getPaymentRedirectUrl(payment);
            if (handoffUrl) {
                location.assign(handoffUrl);
                return;
            }

            const paymentStatus = normalizePaymentStatus(payment?.status || payment?.paymentStatus);
            if (paymentStatus === 'pending' || paymentStatus === 'processing') {
                showWarning(getPaymentStatusMessage(payment));
                if (processing) processing.hidden = true;
                checkout = null;
                updateSubmitState();
                return;
            }
            throw new Error('The payment provider did not return a secure payment handoff. Do not treat this booking as paid.');
        } catch (error) {
            checkout = null;
            if (processing) processing.hidden = true;
            showError(error.message || 'Checkout could not be started.');
            updateSubmitState();
        }
    });

    $('[data-retry-checkout-booking]')?.addEventListener('click', load);
    await load();
    await loadPaymentMethods();
    return { refresh: load, refreshPaymentMethods: loadPaymentMethods };
}
