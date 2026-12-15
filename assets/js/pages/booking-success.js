
/* =========================================================
   SIR KONG RIDES — JS
   booking-success.js
   ========================================================= */

export default async function initBookingSuccess({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const params = new URLSearchParams(location.search);
    const bookingId = params.get('bookingId') || params.get('id') || params.get('reference');

    const loading = $('[data-result-loading]');
    const confirmed = $('[data-result-confirmed]');
    const pending = $('[data-result-pending]');
    const failed = $('[data-result-failed]');
    const details = $('[data-result-details]');
    const errorBox = $('[data-result-error]');

    const set = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value == null || value === '' ? '—' : String(value);
    };

    async function verify() {
        if (!bookingId) {
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.hidden = false;
                const p = errorBox.querySelector('p');
                if (p) p.textContent = 'A booking reference was not supplied.';
            }
            return;
        }

        if (!api?.get) {
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.hidden = false;
                const p = errorBox.querySelector('p');
                if (p) p.textContent = 'The API client is unavailable.';
            }
            return;
        }

        [confirmed, pending, failed, details, errorBox].forEach((el) => {
            if (el) el.hidden = true;
        });
        if (loading) loading.hidden = false;

        try {
            const response = await api.get(
                `/customer/bookings/${encodeURIComponent(bookingId)}/status`
            );
            if (response?.success === false) {
                throw new Error(response.message || 'Booking status could not be verified.');
            }

            const booking = response?.data ?? response ?? {};
            const status = String(booking.status || booking.bookingStatus || '').toLowerCase();

            set('[data-result-reference]', booking.reference || booking.bookingReference || booking.id || bookingId);
            set('[data-result-booking-status]', booking.status || 'Unknown');
            set('[data-result-payment-status]', booking.paymentStatus || 'Not available');
            set('[data-result-payment-amount]', booking.totalAmount || booking.total || '—');
            set('[data-result-vehicle-name]', booking.vehicleName || booking.vehicle?.name || '—');
            set('[data-result-vehicle-category]', booking.vehicle?.category || booking.category || '—');
            set('[data-result-pickup]', booking.pickupDate || '—');
            set('[data-result-return]', booking.returnDate || '—');
            set('[data-result-pickup-location]', booking.pickupLocation || '—');
            set('[data-result-return-location]', booking.returnLocation || '—');

            const image = $('[data-result-vehicle-image]');
            const imageUrl = booking.vehicle?.imageUrl || booking.vehicleImage;
            if (image && imageUrl) image.src = imageUrl;

            if (loading) loading.hidden = true;
            if (details) details.hidden = false;

            if (['confirmed', 'paid', 'success', 'completed'].includes(status)) {
                if (confirmed) confirmed.hidden = false;
            } else if (['failed', 'cancelled', 'rejected'].includes(status)) {
                if (failed) failed.hidden = false;
                set('[data-result-failure-message]', booking.message || 'The booking or payment was not successful.');
            } else {
                if (pending) pending.hidden = false;
            }

            const viewLink = $('[data-result-view-booking]');
            if (viewLink) viewLink.href = `booking-details.html?id=${encodeURIComponent(booking.id || bookingId)}`;
        } catch (error) {
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.hidden = false;
                const p = errorBox.querySelector('p');
                if (p) p.textContent = error.message;
            }
        }
    }

    document.querySelectorAll('[data-refresh-booking-result]').forEach((button) => {
        button.addEventListener('click', verify);
    });

    const download = $('[data-result-download-confirmation]');
    download?.addEventListener('click', () => window.print());

    await verify();
    return { refresh: verify };
}
