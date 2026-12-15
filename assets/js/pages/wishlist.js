
/* =========================================================
   SIR KONG RIDES — JS
   wishlist.js
   ========================================================= */

export default async function initWishlist({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const list = $('[data-wishlist-list]');
    const loading = $('[data-wishlist-loading]');
    const empty = $('[data-wishlist-empty]');
    const errorBox = $('[data-wishlist-error]');
    const successBox = $('[data-wishlist-success]');
    const successMessage = $('[data-wishlist-success-message]');
    const dialog = $('[data-wishlist-remove-dialog]');

    let items = [];
    let pendingRemoval = null;

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const response = await api[method](path, body);
        if (response?.success === false) throw new Error(response.message || 'Wishlist request failed.');
        return response?.data ?? response ?? {};
    };

    function render() {
        if (!list) return;
        list.querySelectorAll('[data-generated-wishlist-item]').forEach((el) => el.remove());

        if (loading) loading.hidden = true;
        if (empty) empty.hidden = items.length > 0;
        if (errorBox) errorBox.hidden = true;

        const count = $('[data-wishlist-count]');
        if (count) count.textContent = String(items.length);

        items.forEach((item) => {
            const vehicle = item.vehicle || item;
            const id = item.vehicleId || vehicle.id || item.id;
            if (!id) return;

            const card = document.createElement('article');
            card.className = 'wishlist-card';
            card.dataset.generatedWishlistItem = 'true';

            const imageUrl = vehicle.images?.[0] || vehicle.imageUrl || vehicle.image;
            if (imageUrl) {
                const image = document.createElement('img');
                image.src = imageUrl;
                image.alt = vehicle.name || 'Saved vehicle';
                image.loading = 'lazy';
                card.append(image);
            }

            const heading = document.createElement('h3');
            heading.textContent = vehicle.displayName || vehicle.name ||
                [vehicle.brand || vehicle.make, vehicle.model].filter(Boolean).join(' ') || 'Saved vehicle';

            const price = document.createElement('p');
            price.textContent = vehicle.rates?.dailyRateMinor != null
                ? `${new Intl.NumberFormat(undefined, { style: 'currency', currency: vehicle.currency || 'UGX' }).format(Number(vehicle.rates.dailyRateMinor) / (10 ** new Intl.NumberFormat('en', { style: 'currency', currency: vehicle.currency || 'UGX' }).resolvedOptions().maximumFractionDigits))} per day`
                : 'Price available on request';

            const view = document.createElement('a');
            view.href = `vehicle.html?id=${encodeURIComponent(id)}`;
            view.textContent = 'View vehicle';

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = 'Remove';
            remove.addEventListener('click', () => openRemoveDialog(id, heading.textContent));

            card.append(heading, price, view, remove);
            list.append(card);
        });
    }

    function openRemoveDialog(id, name) {
        pendingRemoval = id;
        const message = $('[data-wishlist-remove-message]');
        if (message) message.textContent = `Remove ${name} from your saved vehicles?`;

        if (dialog?.showModal) dialog.showModal();
        else if (dialog) dialog.hidden = false;
    }

    function closeDialog() {
        if (dialog?.close) dialog.close();
        else if (dialog) dialog.hidden = true;
        pendingRemoval = null;
    }

    async function load() {
        if (loading) loading.hidden = false;
        if (errorBox) errorBox.hidden = true;

        try {
            const result = await request('get', '/wishlist');
            const savedItems = Array.isArray(result) ? result : result.items || result.wishlist || [];
            items = await Promise.all(savedItems.map(async (item) => {
                const vehicleId = item.vehicleId || item.id;
                if (!vehicleId) return item;
                try {
                    const vehicle = await request('get', `/vehicles/${encodeURIComponent(vehicleId)}`);
                    return { ...item, vehicle: vehicle?.vehicle || vehicle };
                } catch {
                    return item;
                }
            }));
            render();
        } catch (error) {
            if (loading) loading.hidden = true;
            if (errorBox) {
                errorBox.hidden = false;
                const p = errorBox.querySelector('p');
                if (p) p.textContent = error.message;
            }
        }
    }

    $('[data-confirm-wishlist-remove]')?.addEventListener('click', async () => {
        if (!pendingRemoval) return;
        try {
            await request('delete', `/wishlist/${encodeURIComponent(pendingRemoval)}`);
            items = items.filter((item) =>
                String(item.vehicleId || item.id) !== String(pendingRemoval)
            );
            closeDialog();
            render();
            if (successBox) successBox.hidden = false;
            if (successMessage) successMessage.textContent = 'Vehicle removed from your wishlist.';
        } catch (error) {
            closeDialog();
            if (errorBox) errorBox.hidden = false;
            const p = errorBox?.querySelector('p');
            if (p) p.textContent = error.message;
        }
    });

    dialog?.querySelectorAll('[data-close-dialog], [data-cancel-wishlist-remove]').forEach((button) => {
        button.addEventListener('click', closeDialog);
    });

    $('[data-refresh-wishlist]')?.addEventListener('click', load);
    $('[data-retry-wishlist]')?.addEventListener('click', load);

    await load();
    return { refresh: load };
}
