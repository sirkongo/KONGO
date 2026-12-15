
/* =========================================================
   SIR KONG RIDES — JS
   dashboard.js
   ========================================================= */

export default async function initDashboard(context = {}) {
    const { api, auth } = context;
    const $ = (selector) => document.querySelector(selector);

    const bookingsEl = $('[data-dashboard-bookings]');
    const activityEl = $('[data-dashboard-activity]');
    const loadingEl = bookingsEl?.querySelector('[data-loading-state]');
    const emptyEl = bookingsEl?.querySelector('[data-empty-state]');
    const errorEl = bookingsEl?.querySelector('[data-error-state]');

    const text = (selector, value) => {
        const el = $(selector);
        if (el) el.textContent = value ?? '—';
    };

    const request = async (path) => {
        if (!api?.get) throw new Error('The API client is not available.');
        const result = await api.get(path);
        if (result?.success === false) {
            throw new Error(result.message || 'Unable to load dashboard data.');
        }
        return result?.data ?? result ?? {};
    };

    const money = (amount, currency = 'UGX') => {
        const value = Number(amount);
        if (!Number.isFinite(value)) return 'Price unavailable';
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency
        }).format(value);
    };

    const date = (value) => {
        if (!value) return 'Date not set';
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime())
            ? String(value)
            : parsed.toLocaleDateString();
    };

    const getItems = (data) => {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.items)) return data.items;
        if (Array.isArray(data?.bookings)) return data.bookings;
        return [];
    };

    function renderBookings(items) {
        if (!bookingsEl) return;

        bookingsEl.querySelectorAll('[data-generated-booking]').forEach((el) => el.remove());

        if (loadingEl) loadingEl.hidden = true;
        if (errorEl) errorEl.hidden = true;
        if (emptyEl) emptyEl.hidden = items.length > 0;

        items.slice(0, 5).forEach((booking) => {
            const card = document.createElement('article');
            card.dataset.generatedBooking = 'true';
            card.className = 'dashboard-booking-item';

            const heading = document.createElement('h3');
            heading.textContent = booking.vehicleSnapshot?.displayName || booking.vehicleName || booking.vehicle?.name ||
                booking.reference || 'Vehicle booking';

            const details = document.createElement('p');
            details.textContent = [
                (booking.bookingReference || booking.reference) ? `Reference: ${booking.bookingReference || booking.reference}` : '',
                date(booking.pickupAt || booking.pickupDate || booking.startDate),
                booking.status || 'Status unavailable'
            ].filter(Boolean).join(' · ');

            const link = document.createElement('a');
            link.href = `booking-details.html?id=${encodeURIComponent(
                booking.bookingId || booking.id || booking.bookingReference || booking.reference || ''
            )}`;
            link.textContent = 'View booking';

            card.append(heading, details, link);
            bookingsEl.append(card);
        });
    }

    async function load() {
        if (loadingEl) loadingEl.hidden = false;
        if (errorEl) errorEl.hidden = true;

        try {
            const [bookingData, profileData] = await Promise.all([
                request('/bookings'),
                request('/profile').catch(() => ({}))
            ]);

            const bookings = getItems(bookingData?.bookings || bookingData);
            const active = bookings.filter((item) =>
                ['active', 'in_progress', 'ongoing'].includes(
                    String(item.status || '').toLowerCase()
                )
            );
            const pending = bookings.filter((item) =>
                ['pending', 'awaiting_payment', 'processing'].includes(
                    String(item.status || '').toLowerCase()
                )
            );

            text('[data-dashboard-total-bookings]', bookings.length);
            text('[data-dashboard-active-rentals]', active.length);
            text('[data-dashboard-pending-bookings]', pending.length);

            const firstName = profileData?.profile?.firstName || profileData?.firstName || profileData?.personal?.firstName ||
                auth?.user?.firstName || auth?.user?.displayName?.split(' ')[0];

            if (firstName) text('[data-profile-first-name]', firstName);

            renderBookings(bookings);

            if (activityEl) {
                const activityLoading = activityEl.querySelector('[data-activity-loading]');
                const activityEmpty = activityEl.querySelector('[data-activity-empty]');
                if (activityLoading) activityLoading.hidden = true;
                if (activityEmpty) activityEmpty.hidden = false;
            }
        } catch (error) {
            if (loadingEl) loadingEl.hidden = true;
            if (errorEl) {
                errorEl.hidden = false;
                const message = errorEl.querySelector('p');
                if (message) message.textContent = error.message;
            }
        }
    }

    $('[data-retry-dashboard]')?.addEventListener('click', load);
    await load();

    return { refresh: load };
}
