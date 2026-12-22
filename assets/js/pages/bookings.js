
/* =========================================================
   SIR KONG RIDES — JS
   bookings.js
   ========================================================= */

export default async function initBookings({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const list = $('[data-booking-list]');
    const loading = list?.querySelector('[data-loading-state]');
    const empty = list?.querySelector('[data-empty-state]');
    const errorBox = list?.querySelector('[data-error-state]');
    const search = $('[data-booking-search]');
    const status = $('[data-booking-status-filter]');
    const previous = $('[data-booking-previous]');
    const next = $('[data-booking-next]');
    const pagination = $('[data-booking-pagination]');

    let allBookings = [];
    let page = 1;
    const pageSize = 10;

    const request = async () => {
        if (!api?.get) throw new Error('The API client is unavailable.');
        const result = await api.get('/bookings?limit=50');
        if (result?.success === false) throw new Error(result.message || 'Unable to load bookings.');
        const data = result?.data ?? result;
        return Array.isArray(data) ? data : data.bookings || data.items || [];
    };

    function render() {
        if (!list) return;

        list.querySelectorAll('[data-generated-booking]').forEach((el) => el.remove());

        const query = (search?.value || '').trim().toLowerCase();
        const selectedStatus = (status?.value || '').toLowerCase();

        const filtered = allBookings.filter((item) => {
            const reference = String(item.bookingReference || item.reference || '').toLowerCase();
            const vehicle = String(item.vehicleSnapshot?.displayName || item.vehicleName || item.vehicle?.name || '').toLowerCase();
            const matchesSearch = !query || reference.includes(query) || vehicle.includes(query);
            const matchesStatus = !selectedStatus ||
                String(item.status || '').toLowerCase() === selectedStatus;
            return matchesSearch && matchesStatus;
        });

        const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
        page = Math.min(page, pages);
        const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

        if (loading) loading.hidden = true;
        if (empty) empty.hidden = filtered.length > 0;
        if (errorBox) errorBox.hidden = true;

        const count = $('[data-booking-result-count]');
        if (count) count.textContent = `${filtered.length} booking${filtered.length === 1 ? '' : 's'} found`;

        visible.forEach((booking) => {
            const card = document.createElement('article');
            card.className = 'booking-card';
            card.dataset.generatedBooking = 'true';

            const title = document.createElement('h3');
            title.textContent = booking.vehicleSnapshot?.displayName || booking.vehicleName || booking.vehicle?.name || 'Vehicle booking';

            const details = document.createElement('p');
            details.textContent = [
                booking.reference || booking.bookingReference || booking.id || '',
                booking.pickupAt || booking.pickupDate || booking.startDate || '',
                String(booking.status || 'Status unavailable').replaceAll('_', ' ').replace(/^\\w/, c => c.toUpperCase()),
                booking.status === 'expired' ? 'Expired' : (booking.holdExpiresAt ? `Expires ${new Date(Number(booking.holdExpiresAt) || booking.holdExpiresAt).toLocaleString()}` : '')
            ].filter(Boolean).join(' · ');

            const link = document.createElement('a');
            link.href = `booking-details.html?id=${encodeURIComponent(
                booking.bookingId || booking.id || booking.bookingReference || booking.reference || ''
            )}`;
            link.textContent = 'View details';

            card.append(title, details, link);
            list.append(card);
        });

        if (pagination) pagination.hidden = filtered.length <= pageSize;
        if (previous) previous.disabled = page <= 1;
        if (next) next.disabled = page >= pages;
        const pageStatus = $('[data-booking-page-status]');
        if (pageStatus) pageStatus.textContent = `Page ${page} of ${pages}`;
    }

    async function load() {
        if (loading) loading.hidden = false;
        if (errorBox) errorBox.hidden = true;

        try {
            allBookings = await request();
            page = 1;
            render();
        } catch (error) {
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.hidden = false;
                const message = errorBox.querySelector('p');
                if (message) message.textContent = error.message;
            }
        }
    }

    search?.addEventListener('input', () => { page = 1; render(); });
    status?.addEventListener('change', () => { page = 1; render(); });
    $('[data-clear-booking-filters]')?.addEventListener('click', () => {
        if (search) search.value = '';
        if (status) status.value = '';
        page = 1;
        render();
    });
    previous?.addEventListener('click', () => { page = Math.max(1, page - 1); render(); });
    next?.addEventListener('click', () => { page += 1; render(); });
    $('[data-retry-bookings]')?.addEventListener('click', load);

    await load();
    return { refresh: load };
}
