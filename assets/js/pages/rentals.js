
/* =========================================================
   SIR KONG RIDES — JS
   rentals.js
   ========================================================= */

export default async function initRentals({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const currentList = $('[data-current-rentals]');
    const pastList = $('[data-past-rentals]');

    const request = async (path) => {
        if (!api?.get) throw new Error('The API client is unavailable.');
        const response = await api.get(path);
        if (response?.success === false) throw new Error(response.message || 'Unable to load rentals.');
        const data = response?.data ?? response ?? {};
        return Array.isArray(data) ? data : data.items || data.rentals || [];
    };

    const formatDate = (value) => {
        if (!value) return '—';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
    };

    function render(list, items, type) {
        if (!list) return;
        list.querySelectorAll('[data-generated-rental]').forEach((el) => el.remove());

        const empty = $(`[data-${type}-empty]`);
        const loading = $(`[data-${type}-loading]`);
        const error = $(`[data-${type}-error]`);

        if (loading) loading.hidden = true;
        if (error) error.hidden = true;
        if (empty) empty.hidden = items.length > 0;

        items.forEach((rental) => {
            const card = document.createElement('article');
            card.className = 'rental-card';
            card.dataset.generatedRental = 'true';

            const heading = document.createElement('h3');
            heading.textContent = rental.vehicleName || rental.vehicle?.name || 'Vehicle rental';

            const info = document.createElement('p');
            info.textContent = [
                rental.reference || rental.bookingReference || rental.id || '',
                `${formatDate(rental.pickupDate || rental.startDate)} – ${formatDate(rental.returnDate || rental.endDate)}`,
                rental.status || ''
            ].filter(Boolean).join(' · ');

            const link = document.createElement('a');
            link.href = `booking-details.html?id=${encodeURIComponent(
                rental.bookingId || rental.id || rental.reference || ''
            )}`;
            link.textContent = 'View rental details';

            card.append(heading, info, link);
            list.append(card);
        });
    }

    async function loadCurrent() {
        const loading = $('[data-current-loading]');
        const error = $('[data-current-error]');
        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const items = await request('/customer/rentals?type=current');
            render(currentList, items, 'current');
        } catch (err) {
            if (loading) loading.hidden = true;
            if (error) {
                error.hidden = false;
                const p = error.querySelector('p');
                if (p) p.textContent = err.message;
            }
        }
    }

    async function loadPast() {
        const loading = $('[data-past-loading]');
        const error = $('[data-past-error]');
        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const items = await request('/customer/rentals?type=past');
            render(pastList, items, 'past');
        } catch (err) {
            if (loading) loading.hidden = true;
            if (error) {
                error.hidden = false;
                const p = error.querySelector('p');
                if (p) p.textContent = err.message;
            }
        }
    }

    $('[data-retry-current-rentals]')?.addEventListener('click', loadCurrent);
    $('[data-retry-past-rentals]')?.addEventListener('click', loadPast);

    await Promise.all([loadCurrent(), loadPast()]);
    return { refresh: () => Promise.all([loadCurrent(), loadPast()]) };
}
