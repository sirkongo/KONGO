
/* =========================================================
   SIR KONG RIDES — JS
   booking-details.js
   ========================================================= */

export default async function initBookingDetails({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const id = new URLSearchParams(location.search).get('id') ||
        new URLSearchParams(location.search).get('bookingId');

    const loading = $('[data-loading-state]');
    const errorBox = $('[data-error-state]');
    const notFound = $('[data-not-found-state]');
    const unauthorized = $('[data-unauthorized-state]');
    const content = $('[data-booking-details-content]');
    const cancelButton = $('[data-cancel-booking]');

    const set = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value == null || value === '' ? '—' : String(value);
    };

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const result = await api[method](path, body);
        if (result?.success === false) {
            const error = new Error(result.message || 'Unable to retrieve this booking.');
            error.status = result.status;
            throw error;
        }
        return result?.data ?? result ?? {};
    };

    const formatDate = (value) => {
        if (!value) return '—';
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString();
    };

    function formatMinor(value, currency = 'UGX') {
        if (value === undefined || value === null || !Number.isFinite(Number(value))) return '—';
        const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value) / (10 ** digits));
    }

    function render(booking) {
        const vehicle = booking.vehicleSnapshot || booking.vehicle || {};
        set('[data-booking-reference]', booking.bookingReference || booking.reference || booking.bookingId || booking.id);
        set('[data-booking-status]', booking.status);
        set('[data-booking-vehicle-name]', vehicle.displayName || booking.vehicleName || vehicle.name || 'Vehicle');
        set('[data-booking-vehicle-category]', vehicle.category || booking.category);
        set('[data-booking-vehicle-specifications]', vehicle.transmission || vehicle.description);
        set('[data-booking-pickup-date]', formatDate(booking.pickupAt || booking.pickupDate));
        set('[data-booking-pickup-time]', booking.pickupAt ? new Date(booking.pickupAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : booking.pickupTime);
        set('[data-booking-return-date]', formatDate(booking.returnAt || booking.returnDate));
        set('[data-booking-return-time]', booking.returnAt ? new Date(booking.returnAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : booking.returnTime);
        set('[data-booking-pickup-location]', booking.pickupLocation);
        set('[data-booking-return-location]', booking.returnLocation);
        set('[data-booking-rental-amount]', booking.priceSnapshot?.subtotalMinor != null ? formatMinor(booking.priceSnapshot.subtotalMinor, booking.priceSnapshot.currency || booking.currency || 'UGX') : booking.rentalAmount);
        set('[data-booking-additional-fees]', booking.priceSnapshot?.feesMinor != null ? formatMinor(booking.priceSnapshot.feesMinor, booking.priceSnapshot.currency || booking.currency || 'UGX') : booking.additionalFees);
        set('[data-booking-discount]', booking.discount);
        set('[data-booking-total]', booking.priceSnapshot?.totalMinor != null ? formatMinor(booking.priceSnapshot.totalMinor, booking.priceSnapshot.currency || booking.currency || 'UGX') : booking.totalAmount ?? booking.total);
        set('[data-booking-payment-status]', booking.paymentStatus || 'Not available');
        set('[data-booking-action-guidance]', booking.customerMessage || '');

        const image = $('[data-booking-vehicle-image]');
        const imageUrl = vehicle.images?.[0] || vehicle.imageUrl || booking.vehicleImage;
        if (image && imageUrl) image.src = imageUrl;

        if (cancelButton) {
            const status = String(booking.status || '').toLowerCase();
            cancelButton.hidden = !['draft', 'pending', 'awaiting_payment'].includes(status);
            cancelButton.disabled = false;
        }
        if (loading) loading.hidden = true;
        if (content) content.hidden = false;
    }

    async function load() {
        if (!id) {
            if (loading) loading.hidden = true;
            if (notFound) notFound.hidden = false;
            return;
        }

        if (loading) loading.hidden = false;
        if (content) content.hidden = true;
        if (errorBox) errorBox.hidden = true;
        if (notFound) notFound.hidden = true;
        if (unauthorized) unauthorized.hidden = true;

        try {
            const booking = await request('get', `/bookings/${encodeURIComponent(id)}`);
            if (!booking || !(booking.bookingId || booking.id || booking.bookingReference || booking.reference)) {
                if (loading) loading.hidden = true;
                if (notFound) notFound.hidden = false;
                return;
            }
            render(booking);
        } catch (error) {
            if (loading) loading.hidden = true;
            if (error.status === 403 && unauthorized) unauthorized.hidden = false;
            else if (error.status === 404 && notFound) notFound.hidden = false;
            else if (errorBox) {
                errorBox.hidden = false;
                const message = errorBox.querySelector('p');
                if (message) message.textContent = error.message;
            }
        }
    }

    cancelButton?.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to request cancellation of this booking?')) return;
        try {
            cancelButton.disabled = true;
            await request('post', `/bookings/${encodeURIComponent(id)}/cancel`, { reason: 'Customer requested cancellation.' });
            await load();
        } catch (error) {
            cancelButton.disabled = false;
            alert(error.message);
        }
    });

    $('[data-retry-booking-details]')?.addEventListener('click', load);
    await load();

    return { refresh: load };
}
