/* =========================================================
   SIR KONG RIDES — Wishlist page controller
   Supports public vehicle image objects: { url, alt, isPrimary }.
   Existing wishlist controls and API routes are preserved.
========================================================= */

export default async function initWishlist({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const list = $("[data-wishlist-list]");
    const loading = $("[data-wishlist-loading]");
    const empty = $("[data-wishlist-empty]");
    const errorBox = $("[data-wishlist-error]");
    const successBox = $("[data-wishlist-success]");
    const successMessage = $("[data-wishlist-success-message]");
    const dialog = $("[data-wishlist-remove-dialog]");
    let items = [];
    let pendingRemoval = null;

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error("The API client is unavailable.");
        const response = method === "get" || method === "delete" ? await api[method](path) : await api[method](path, body);
        if (response?.success === false) throw new Error(response.message || "Wishlist request failed.");
        return response?.data ?? response ?? {};
    };
    const vehicleName = (vehicle) => vehicle.displayName || vehicle.name || [vehicle.brand || vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Saved vehicle";
    const imageFor = (vehicle) => {
        const images = Array.isArray(vehicle.images) ? vehicle.images : [];
        const selected = images.find((image) => image && typeof image === "object" && image.isPrimary && image.url)
            || images.find((image) => image && typeof image === "object" && image.url)
            || images.find((image) => typeof image === "string" && image)
            || vehicle.imageUrl || vehicle.image;
        const url = typeof selected === "string" ? selected : selected?.url;
        return typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : "";
    };
    const priceFor = (vehicle) => {
        const minor = vehicle.rates?.dailyRateMinor;
        if (minor == null || !Number.isFinite(Number(minor))) return "Price available on request";
        const currency = vehicle.currency || "UGX";
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        return `${new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(minor) / (10 ** digits))} per day`;
    };

    function render() {
        if (!list) return;
        list.querySelectorAll("[data-generated-wishlist-item]").forEach((element) => element.remove());
        if (loading) loading.hidden = true;
        if (empty) empty.hidden = items.length > 0;
        if (errorBox) errorBox.hidden = true;
        const count = $("[data-wishlist-count]"); if (count) count.textContent = String(items.length);
        items.forEach((item) => {
            const vehicle = item.vehicle || item;
            const id = item.vehicleId || vehicle.vehicleId || vehicle.id || item.id;
            if (!id) return;
            const card = document.createElement("article");
            card.className = "wishlist-card";
            card.dataset.generatedWishlistItem = "true";
            const imageUrl = imageFor(vehicle);
            if (imageUrl) {
                const image = document.createElement("img");
                image.src = imageUrl; image.alt = vehicleName(vehicle); image.loading = "lazy";
                card.append(image);
            }
            const heading = document.createElement("h3"); heading.textContent = vehicleName(vehicle);
            const price = document.createElement("p"); price.textContent = priceFor(vehicle);
            const view = document.createElement("a"); view.href = `vehicle.html?id=${encodeURIComponent(id)}`; view.textContent = "View vehicle";
            const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Remove";
            remove.addEventListener("click", () => openRemoveDialog(id, heading.textContent));
            card.append(heading, price, view, remove); list.append(card);
        });
    }

    function openRemoveDialog(id, name) {
        pendingRemoval = id;
        const message = $("[data-wishlist-remove-message]");
        if (message) message.textContent = `Remove ${name} from your saved vehicles?`;
        if (dialog?.showModal) dialog.showModal(); else if (dialog) dialog.hidden = false;
    }
    function closeDialog() { if (dialog?.close) dialog.close(); else if (dialog) dialog.hidden = true; pendingRemoval = null; }

    async function load() {
        if (loading) loading.hidden = false;
        if (errorBox) errorBox.hidden = true;
        try {
            const result = await request("get", "/wishlist");
            const savedItems = Array.isArray(result) ? result : result.items || result.wishlist || [];
            items = await Promise.all(savedItems.map(async (item) => {
                const id = item.vehicleId || item.vehicle?.vehicleId || item.id;
                if (!id) return item;
                try {
                    const response = await request("get", `/vehicles/${encodeURIComponent(id)}`);
                    const vehicle = response?.vehicle || response;
                    return { ...item, vehicle };
                } catch { return item; }
            }));
            render();
        } catch (error) {
            if (loading) loading.hidden = true;
            if (errorBox) { errorBox.hidden = false; const paragraph = errorBox.querySelector("p"); if (paragraph) paragraph.textContent = error.message; }
        }
    }

    $("[data-confirm-wishlist-remove]")?.addEventListener("click", async () => {
        if (!pendingRemoval) return;
        try {
            await request("delete", `/wishlist/${encodeURIComponent(pendingRemoval)}`);
            items = items.filter((item) => String(item.vehicleId || item.vehicle?.vehicleId || item.id) !== String(pendingRemoval));
            closeDialog(); render();
            if (successBox) successBox.hidden = false;
            if (successMessage) successMessage.textContent = "Vehicle removed from your wishlist.";
        } catch (error) {
            closeDialog(); if (errorBox) errorBox.hidden = false;
            const paragraph = errorBox?.querySelector("p"); if (paragraph) paragraph.textContent = error.message;
        }
    });
    dialog?.querySelectorAll("[data-close-dialog], [data-cancel-wishlist-remove]").forEach((button) => button.addEventListener("click", closeDialog));
    $("[data-refresh-wishlist]")?.addEventListener("click", load);
    $("[data-retry-wishlist]")?.addEventListener("click", load);
    await load();
    return { refresh: load };
}
