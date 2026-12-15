/* =========================================================
   SIR KONG RIDES — JS
   booking-success.js
   ========================================================= */

export default async function initBookingSuccess({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const params = new URLSearchParams(location.search);
    const bookingId = params.get('bookingId') || params.get('id');
    const paymentId = params.get('paymentId');
    const loading = $('[data-result-loading]');
    const confirmed = $('[data-result-confirmed]');
    const pending = $('[data-result-pending]');
    const failed = $('[data-result-failed]');
    const details = $('[data-result-details]');
    const errorBox = $('[data-result-error]');
    const set = (selector, value) => { const el = $(selector); if (el) el.textContent = value == null || value === '' ? '—' : String(value); };

    async function verify() {
        if (!bookingId) {
            if (loading) loading.hidden = true;
            if (errorBox) { errorBox.hidden = false; const p = errorBox.querySelector('p'); if (p) p.textContent = 'A booking ID was not supplied.'; }
            return;
        }
        [confirmed, pending, failed, details, errorBox].forEach(el => { if (el) el.hidden = true; });
        if (loading) loading.hidden = false;
        try {
            const booking = await api.get(`/bookings/${encodeURIComponent(bookingId)}`);
            let paymentStatus = String(booking.paymentStatus || 'unpaid').toLowerCase();
            if (paymentId) {
                const payment = await api.get(`/payments/${encodeURIComponent(paymentId)}/status`);
                paymentStatus = String(payment.status || paymentStatus).toLowerCase();
            }
            const vehicle = booking.vehicleSnapshot || {};
            set('[data-result-reference]', booking.bookingReference || bookingId);
            set('[data-result-booking-status]', booking.status || 'Unknown');
            set('[data-result-payment-status]', paymentStatus);
            const price = booking.priceSnapshot || {};
            const digits = new Intl.NumberFormat('en', { style: 'currency', currency: price.currency || booking.currency || 'UGX' }).resolvedOptions().maximumFractionDigits;
            const amount = Number(price.totalMinor || 0) / (10 ** digits);
            set('[data-result-payment-amount]', new Intl.NumberFormat(undefined, { style: 'currency', currency: price.currency || booking.currency || 'UGX' }).format(amount));
            set('[data-result-vehicle-name]', vehicle.displayName || '—');
            set('[data-result-vehicle-category]', vehicle.category || '—');
            set('[data-result-pickup]', booking.pickupAt ? new Date(booking.pickupAt).toLocaleString() : '—');
            set('[data-result-return]', booking.returnAt ? new Date(booking.returnAt).toLocaleString() : '—');
            set('[data-result-pickup-location]', booking.pickupLocation);
            set('[data-result-return-location]', booking.returnLocation);
            const image = $('[data-result-vehicle-image]');
            if (image && vehicle.images?.[0]) image.src = vehicle.images[0];

            if (loading) loading.hidden = true;
            if (details) details.hidden = false;
            const isPaid = ['paid', 'successful', 'succeeded'].includes(paymentStatus);
            const isFailed = ['failed', 'cancelled', 'rejected'].includes(paymentStatus) || String(booking.status).toLowerCase() === 'cancelled';
            if (String(booking.status).toLowerCase() === 'confirmed' && isPaid) {
                if (confirmed) confirmed.hidden = false;
            } else if (isFailed) {
                if (failed) failed.hidden = false;
                set('[data-result-failure-message]', 'The booking or payment was not confirmed. Contact support if you need assistance.');
            } else {
                if (pending) pending.hidden = false;
            }
            const viewLink = $('[data-result-view-booking]');
            if (viewLink) viewLink.href = `booking-details.html?id=${encodeURIComponent(booking.bookingId || bookingId)}`;
        } catch (error) {
            if (loading) loading.hidden = true;
            if (errorBox) { errorBox.hidden = false; const p = errorBox.querySelector('p'); if (p) p.textContent = error.message; }
        }
    }
    document.querySelectorAll('[data-refresh-booking-result]').forEach(button => button.addEventListener('click', verify));
    $('[data-result-download-confirmation]')?.addEventListener('click', () => window.print());
    await verify();
    return { refresh: verify };
}
