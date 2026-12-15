
/* =========================================================
   SIR KONG RIDES — JS
   fleet.js
   Public vehicle fleet controller
   ========================================================= */

export function initFleetPage({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const form = $("#fleet-search-form");
    const filterForm = $("#fleet-filter-form");
    const results = $("#fleet-vehicle-results");
    const empty = $("#fleet-empty-state");
    const error = $("#fleet-error-state");

    const state = {
        vehicles: [],
        filtered: [],
        page: 1,
        pageSize: 9,
        view: "grid"
    };

    const value = (name) =>
        form?.elements?.namedItem(name)?.value?.trim() || "";

    const number = (name) => {
        const raw = filterForm?.elements?.namedItem(name)?.value;
        return raw === "" || raw == null ? null : Number(raw);
    };

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function unwrap(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.vehicles)) return response.vehicles;
        if (Array.isArray(response?.data?.vehicles)) return response.data.vehicles;
        return [];
    }

    function price(vehicle) {
        const amount = Number(
            vehicle.dailyPrice ?? vehicle.dailyRate ?? vehicle.pricePerDay ?? (vehicle.rates?.dailyRateMinor != null ? Number(vehicle.rates.dailyRateMinor) / (10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: vehicle.currency || 'UGX' }).resolvedOptions().maximumFractionDigits)) : NaN)
        );

        if (!Number.isFinite(amount)) return "Price on request";

        const currency = vehicle.currency || "";

        try {
            return new Intl.NumberFormat(undefined, {
                style: currency ? "currency" : "decimal",
                currency: currency || undefined,
                maximumFractionDigits: 2
            }).format(amount) + " / day";
        } catch {
            return `${amount} ${currency} / day`.trim();
        }
    }

    function imageUrl(vehicle) {
        const candidate =
            vehicle.images?.[0] || vehicle.imageUrl ||
            vehicle.image ||
            vehicle.coverImage ||
            vehicle.images?.[0];

        if (typeof candidate !== "string") return "";

        return /^(https?:\/\/|\/)/i.test(candidate)
            ? candidate
            : "";
    }

    function matches(vehicle) {
        const query = value("search").toLowerCase();
        const min = number("minPrice");
        const max = number("maxPrice");
        const sort = $("#fleet-sort")?.value || "";

        const searchable = [
            vehicle.name || vehicle.displayName,
            vehicle.brand || vehicle.make,
            vehicle.model,
            vehicle.category,
            vehicle.type
        ].filter(Boolean).join(" ").toLowerCase();

        if (query && !searchable.includes(query)) return false;

        const amount = Number(
            vehicle.dailyPrice ?? vehicle.dailyRate ?? vehicle.pricePerDay ?? (vehicle.rates?.dailyRateMinor != null ? Number(vehicle.rates.dailyRateMinor) / (10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: vehicle.currency || 'UGX' }).resolvedOptions().maximumFractionDigits)) : NaN)
        );

        if (min !== null && Number.isFinite(amount) && amount < min) {
            return false;
        }

        if (max !== null && Number.isFinite(amount) && amount > max) {
            return false;
        }

        const category = $("#fleet-category-filters input:checked")?.value;
        if (category && String(vehicle.category || vehicle.categoryId || vehicle.type || "")
            .toLowerCase() !== category.toLowerCase()) {
            return false;
        }

        const transmission = filterForm?.elements?.namedItem("transmission");
        if (transmission?.value &&
            String(vehicle.transmission || "").toLowerCase() !==
            transmission.value.toLowerCase()) {
            return false;
        }

        return true;
    }

    function applyFilters() {
        state.filtered = state.vehicles.filter(matches);

        const sort = $("#fleet-sort")?.value || "";
        const getPrice = (vehicle) => {
            if (vehicle.rates?.dailyRateMinor != null) {
                const digits = new Intl.NumberFormat('en', { style: 'currency', currency: vehicle.currency || 'UGX' }).resolvedOptions().maximumFractionDigits;
                return Number(vehicle.rates.dailyRateMinor) / (10 ** digits);
            }
            return Number(vehicle.dailyPrice ?? vehicle.dailyRate ?? vehicle.pricePerDay);
        };
        state.filtered.sort((a, b) => {
            const aPrice = getPrice(a);
            const bPrice = getPrice(b);

            if (sort === "price-low-high" || sort === "price_asc") return aPrice - bPrice;
            if (sort === "price-high-low" || sort === "price_desc") return bPrice - aPrice;

            if (sort === "newest") {
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            }

            return 0;
        });

        state.page = 1;
        render();
    }

    function createCard(vehicle) {
        const article = document.createElement("article");
        article.className = "fleet-vehicle-card";

        const link = document.createElement("a");
        link.className = "fleet-vehicle-card__link";
        link.href = `vehicle.html?id=${encodeURIComponent(
            vehicle.vehicleId || vehicle.id || ""
        )}`;

        const image = document.createElement("img");
        image.className = "fleet-vehicle-card__image";
        image.loading = "lazy";
        image.alt = vehicle.displayName || vehicle.name || "Rental vehicle";

        const src = imageUrl(vehicle);
        if (src) image.src = src;

        const title = document.createElement("h3");
        title.textContent = vehicle.displayName || vehicle.name ||
            [vehicle.brand || vehicle.make, vehicle.model].filter(Boolean).join(" ") ||
            "Vehicle";

        const details = document.createElement("p");
        details.textContent = [
            vehicle.category || vehicle.type,
            vehicle.transmission,
            vehicle.fuelType || vehicle.fuel,
            (vehicle.passengerCapacity || vehicle.capacity?.passengers)
                ? `${vehicle.passengerCapacity || vehicle.capacity?.passengers} seats`
                : ""
        ].filter(Boolean).join(" · ");

        const amount = document.createElement("p");
        amount.className = "fleet-vehicle-card__price";
        amount.textContent = price(vehicle);

        link.append(image, title, details, amount);
        article.appendChild(link);
        return article;
    }

    function render() {
        if (!results) return;

        results.replaceChildren();
        results.dataset.view = state.view;

        const start = (state.page - 1) * state.pageSize;
        const pageItems = state.filtered.slice(
            start,
            start + state.pageSize
        );

        pageItems.forEach((vehicle) => {
            results.appendChild(createCard(vehicle));
        });

        show(empty, state.filtered.length === 0);
        show(error, false);

        const previous = $('[data-action="previous-page"]');
        const next = $('[data-action="next-page"]');

        if (previous) previous.disabled = state.page <= 1;
        if (next) {
            next.disabled = start + state.pageSize >= state.filtered.length;
        }
    }

    async function loadVehicles() {
        show(error, false);
        if (results) {
            results.setAttribute("aria-busy", "true");
            results.replaceChildren();
        }

        if (!api?.get) {
            show(error, true);
            return;
        }

        try {
            const response = await api.get("/vehicles");

            if (response?.success === false) {
                throw new Error("Vehicle request failed.");
            }

            state.vehicles = unwrap(response).filter(
                (vehicle) => vehicle && vehicle.published !== false
            );

            applyFilters();
        } catch (err) {
            show(error, true);
            show(empty, false);
            console.error("Fleet could not be loaded:", err?.message);
        } finally {
            results?.setAttribute("aria-busy", "false");
        }
    }

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        applyFilters();
    });

    filterForm?.addEventListener("submit", (event) => {
        event.preventDefault();
        applyFilters();
    });

    document.addEventListener("click", (event) => {
        const action = event.target.closest("[data-action]")?.dataset.action;

        if (action === "apply-filters" || action === "search-fleet") {
            event.preventDefault();
            applyFilters();
        }

        if (action === "clear-filters") {
            event.preventDefault();
            form?.reset();
            filterForm?.reset();
            const sort = $("#fleet-sort");
            if (sort) sort.value = "";
            applyFilters();
        }

        if (action === "retry-fleet") loadVehicles();

        if (action === "previous-page" && state.page > 1) {
            state.page -= 1;
            render();
        }

        if (action === "next-page" &&
            state.page * state.pageSize < state.filtered.length) {
            state.page += 1;
            render();
        }

        if (action === "set-grid-view") {
            state.view = "grid";
            render();
        }

        if (action === "set-list-view") {
            state.view = "list";
            render();
        }
    });

    $("#fleet-sort")?.addEventListener("change", applyFilters);

    loadVehicles();

    return {
        refresh: loadVehicles,
        destroy() {
            // Page-level listeners are removed when the document is unloaded.
        }
    };
}

export default initFleetPage;
