/* =========================================================
   SIR KONG RIDES — JS
   rentals.js
   ========================================================= */

export default async function initRentals({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const currentList = $('[data-current-rentals]');
    const pastList = $('[data-past-rentals]');
    const formatDate = value => {
        if (!value) return '—';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
    };
    function render(list, items, type) {
        if (!list) return;
        list.querySelectorAll('[data-generated-rental]').forEach(el => el.remove());
        const empty = $(`[data-${type}-empty]`);
        const loading = $(`[data-${type}-loading]`);
        const error = $(`[data-${type}-error]`);
        if (loading) loading.hidden = true;
        if (error) error.hidden = true;
        if (empty) empty.hidden = items.length > 0;
        items.forEach(rental => {
            const card = document.createElement('article');
            card.className = 'rental-card'; card.dataset.generatedRental = 'true';
            const heading = document.createElement('h3');
            heading.textContent = rental.vehicleSnapshot?.displayName || rental.vehicleName || rental.vehicle?.name || 'Vehicle rental';
            const info = document.createElement('p');
            info.textContent = [rental.bookingReference || rental.rentalId || rental.id || '', `${formatDate(rental.pickupAt || rental.pickupDate || rental.startAt)} – ${formatDate(rental.returnAt || rental.returnDate || rental.endAt)}`, rental.status || ''].filter(Boolean).join(' · ');
            const link = document.createElement('a');
            link.href = `booking-details.html?id=${encodeURIComponent(rental.bookingId || rental.id || rental.rentalId || '')}`;
            link.textContent = 'View rental details';
            card.append(heading, info, link); list.append(card);
        });
    }
    async function load() {
        const currentLoading = $('[data-current-loading]');
        const pastLoading = $('[data-past-loading]');
        const currentError = $('[data-current-error]');
        const pastError = $('[data-past-error]');
        if (currentLoading) currentLoading.hidden = false;
        if (pastLoading) pastLoading.hidden = false;
        if (currentError) currentError.hidden = true;
        if (pastError) pastError.hidden = true;
        try {
            if (!api?.get) throw new Error('The API client is unavailable.');
            const response = await api.get('/rentals?limit=50');
            const rentals = Array.isArray(response) ? response : response?.rentals || response?.items || [];
            const activeStatuses = new Set(['scheduled', 'active', 'in_progress', 'ongoing']);
            const current = rentals.filter(item => activeStatuses.has(String(item.status || '').toLowerCase()));
            const past = rentals.filter(item => !activeStatuses.has(String(item.status || '').toLowerCase()));
            render(currentList, current, 'current');
            render(pastList, past, 'past');
        } catch (error) {
            [currentLoading, pastLoading].forEach(el => { if (el) el.hidden = true; });
            [currentError, pastError].forEach(el => { if (el) { el.hidden = false; const p = el.querySelector('p'); if (p) p.textContent = error.message; } });
        }
    }
    $('[data-retry-current-rentals]')?.addEventListener('click', load);
    $('[data-retry-past-rentals]')?.addEventListener('click', load);
    await load();
    return { refresh: load };
}
