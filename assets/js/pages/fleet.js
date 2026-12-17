/* =========================================================
   SIR KONG RIDES — Public vehicle fleet controller
   Backend contract: GET /api/v1/vehicles
   Preserves existing fleet page IDs and data-action hooks.
========================================================= */

export function initFleetPage({ api } = {}) {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const form = $("#fleet-search-form");
    const filterForm = $("#fleet-filter-form");
    const results = $("#fleet-vehicle-results");
    const empty = $("#fleet-empty-state");
    const error = $("#fleet-error-state");
    const resultCount = $('[data-content="result-count"]');

    const state = { vehicles: [], filtered: [], page: 1, pageSize: 9, view: "grid", category: "", brand: "", transmission: "", fuel: "" };

    const value = (name) => form?.elements?.namedItem(name)?.value?.trim() || "";
    const number = (name) => {
        const raw = filterForm?.elements?.namedItem(name)?.value;
        return raw === "" || raw == null ? null : Number(raw);
    };
    const show = (element, visible) => { if (element) element.hidden = !visible; };

    function unwrap(response) {
        let current = response;

        // The shared API client normally unwraps { data }, but accept nested
        // envelopes too so the page works with direct API and proxy responses.
        for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
            if (Array.isArray(current)) return current;
            if (Array.isArray(current.vehicles)) return current.vehicles;
            if (Array.isArray(current.data)) return current.data;
            if (current.data && typeof current.data === "object") {
                current = current.data;
                continue;
            }
            if (current.result && typeof current.result === "object") {
                current = current.result;
                continue;
            }
            break;
        }

        return [];
    }

    function getName(vehicle) {
        return vehicle.displayName || vehicle.name || [vehicle.brand || vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Vehicle";
    }

    function getImage(vehicle) {
        const images = Array.isArray(vehicle.images) ? vehicle.images : [];
        const selected = images.find((item) => item && typeof item === "object" && item.isPrimary && item.url)
            || images.find((item) => item && typeof item === "object" && item.url)
            || images.find((item) => typeof item === "string" && item)
            || vehicle.imageUrl || vehicle.image || vehicle.coverImage;
        const url = typeof selected === "string" ? selected : selected?.url;
        return typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : "";
    }

    function amountMinor(vehicle) {
        const minor = vehicle.rates?.dailyRateMinor;
        if (minor !== undefined && minor !== null && Number.isFinite(Number(minor))) return Number(minor);
        const major = vehicle.dailyPrice ?? vehicle.dailyRate ?? vehicle.pricePerDay;
        if (major !== undefined && major !== null && Number.isFinite(Number(major))) {
            const currency = vehicle.currency || "UGX";
            const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
            return Number(major) * (10 ** digits);
        }
        return null;
    }

    function price(vehicle) {
        const minor = amountMinor(vehicle);
        if (minor === null) return "Price on request";
        const currency = vehicle.currency || "UGX";
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        return `${new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(minor / (10 ** digits))} / day`;
    }

    function categoryName(vehicle) {
        return vehicle.categoryName || vehicle.category?.name || vehicle.category || vehicle.categoryId || "";
    }

    function matches(vehicle) {
        const query = value("search").toLowerCase();
        const min = number("minPrice");
        const max = number("maxPrice");
        const minor = amountMinor(vehicle);
        const currency = vehicle.currency || "UGX";
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        const major = minor === null ? null : minor / (10 ** digits);
        const searchable = [getName(vehicle), vehicle.brand, vehicle.model, categoryName(vehicle), vehicle.transmission, vehicle.fuelType].filter(Boolean).join(" ").toLowerCase();
        if (query && !searchable.includes(query)) return false;
        if (min !== null && major !== null && major < min) return false;
        if (max !== null && major !== null && major > max) return false;
        if (state.category && String(vehicle.categoryId || categoryName(vehicle)).toLowerCase() !== state.category.toLowerCase()) return false;
        if (state.brand && String(vehicle.brand || vehicle.make || "").toLowerCase() !== state.brand.toLowerCase()) return false;
        if (state.transmission && String(vehicle.transmission || "").toLowerCase() !== state.transmission.toLowerCase()) return false;
        if (state.fuel && String(vehicle.fuelType || "").toLowerCase() !== state.fuel.toLowerCase()) return false;
        return true;
    }

    function renderFilterOptions() {
        const groups = [
            ["category", "[data-filter-options=\"category\"]", (v) => [v.categoryId || categoryName(v), categoryName(v)]],
            ["brand", "[data-filter-options=\"brand\"]", (v) => [v.brand || v.make, v.brand || v.make]],
            ["transmission", "[data-filter-options=\"transmission\"]", (v) => [v.transmission, v.transmission]],
            ["fuel", "[data-filter-options=\"fuel\"]", (v) => [v.fuelType, v.fuelType]]
        ];
        for (const [key, selector, getter] of groups) {
            const container = $(selector);
            if (!container) continue;
            const unique = new Map();
            state.vehicles.forEach((vehicle) => {
                const [id, label] = getter(vehicle);
                if (id && label && !unique.has(String(id))) unique.set(String(id), String(label));
            });
            container.replaceChildren();
            unique.forEach((label, id) => {
                const wrapper = document.createElement("label");
                const input = document.createElement("input");
                input.type = "radio";
                input.name = `fleet-${key}`;
                input.value = id;
                input.checked = state[key] === id;
                input.addEventListener("change", () => { state[key] = input.value; applyFilters(); });
                wrapper.append(input, document.createTextNode(` ${label}`));
                container.append(wrapper);
            });
        }

        const chips = $("#fleet-category-filters");
        if (chips) {
            const allButton = chips.querySelector('[data-filter-category=""]');
            chips.replaceChildren();
            if (allButton) chips.append(allButton);
            state.vehicles.reduce((map, vehicle) => {
                const id = vehicle.categoryId || categoryName(vehicle);
                if (id && !map.has(String(id))) map.set(String(id), categoryName(vehicle));
                return map;
            }, new Map()).forEach((label, id) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "category-chip";
                button.dataset.filterCategory = id;
                button.setAttribute("aria-pressed", String(state.category === id));
                button.textContent = label;
                chips.append(button);
            });
            if (allButton) allButton.setAttribute("aria-pressed", String(!state.category));
        }
    }

    function createCard(vehicle) {
        const id = vehicle.vehicleId || vehicle.id;
        if (!id) return null;
        const article = document.createElement("article");
        article.className = "fleet-vehicle-card";
        const link = document.createElement("a");
        link.className = "fleet-vehicle-card__link";
        link.href = `vehicle.html?id=${encodeURIComponent(id)}`;
        const image = document.createElement("img");
        image.className = "fleet-vehicle-card__image";
        image.loading = "lazy";
        image.alt = getName(vehicle);
        const src = getImage(vehicle);
        if (src) image.src = src;
        else image.classList.add("fleet-vehicle-card__image--placeholder");
        const title = document.createElement("h3");
        title.textContent = getName(vehicle);
        const details = document.createElement("p");
        details.textContent = [categoryName(vehicle), vehicle.transmission, vehicle.fuelType, vehicle.capacity?.passengers ? `${vehicle.capacity.passengers} seats` : ""].filter(Boolean).join(" · ");
        const amount = document.createElement("p");
        amount.className = "fleet-vehicle-card__price";
        amount.textContent = price(vehicle);
        link.append(image, title, details, amount);
        article.append(link);
        return article;
    }

    function render() {
        if (!results) return;
        results.replaceChildren();
        results.dataset.view = state.view;
        const start = (state.page - 1) * state.pageSize;
        state.filtered.slice(start, start + state.pageSize).forEach((vehicle) => {
            const card = createCard(vehicle);
            if (card) results.append(card);
        });
        show(empty, state.filtered.length === 0);
        show(error, false);
        if (resultCount) resultCount.textContent = `${state.filtered.length} vehicle${state.filtered.length === 1 ? "" : "s"} found`;
        const previous = $('[data-action="previous-page"]');
        const next = $('[data-action="next-page"]');
        if (previous) previous.disabled = state.page <= 1;
        if (next) next.disabled = start + state.pageSize >= state.filtered.length;
        $$('[data-action="set-grid-view"]').forEach((button) => button.setAttribute("aria-pressed", String(state.view === "grid")));
        $$('[data-action="set-list-view"]').forEach((button) => button.setAttribute("aria-pressed", String(state.view === "list")));
    }

    function applyFilters() {
        state.filtered = state.vehicles.filter(matches);
        const sort = $("#fleet-sort")?.value || "";
        const getPrice = (vehicle) => amountMinor(vehicle) ?? Number.POSITIVE_INFINITY;
        state.filtered.sort((a, b) => {
            if (["price-ascending", "price-low-high", "price_asc"].includes(sort)) return getPrice(a) - getPrice(b);
            if (["price-descending", "price-high-low", "price_desc"].includes(sort)) return getPrice(b) - getPrice(a);
            if (sort === "newest") return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
            return 0;
        });
        state.page = 1;
        render();
    }

    async function loadVehicles() {
        show(error, false);
        if (results) { results.setAttribute("aria-busy", "true"); results.replaceChildren(); }
        if (!api?.get) { show(error, true); return; }
        try {
            const response = await api.get("/vehicles?limit=50&sort=newest");
            if (response?.success === false) throw new Error("Vehicle request failed.");
            const vehicles = unwrap(response);

            // The public GET /vehicles endpoint already applies the backend's
            // publication rules. Trust that response instead of requiring the
            // publicationStatus property a second time in the browser; this
            // also supports older public records where that field is absent.
            state.vehicles = vehicles.filter((vehicle) =>
                vehicle && typeof vehicle === "object" &&
                vehicle.availabilityStatus !== "retired"
            );

            renderFilterOptions();
            applyFilters();

            if (resultCount && state.vehicles.length === 0) {
                resultCount.textContent = "No published vehicles are available right now.";
            }
            if (state.vehicles.length === 0) {
                console.info("SIR KONG RIDES: The public vehicles endpoint returned no vehicles.", {
                    response
                });
            }
        } catch (err) {
            show(error, true); show(empty, false);
            console.error("Fleet could not be loaded:", err?.message);
        } finally { results?.setAttribute("aria-busy", "false"); }
    }

    form?.addEventListener("submit", (event) => { event.preventDefault(); applyFilters(); });
    filterForm?.addEventListener("submit", (event) => { event.preventDefault(); applyFilters(); });
    document.addEventListener("click", (event) => {
        const control = event.target.closest("[data-action], [data-filter-category]");
        if (!control) return;
        const action = control.dataset.action;
        if (control.hasAttribute("data-filter-category")) {
            event.preventDefault();
            state.category = control.dataset.filterCategory || "";
            renderFilterOptions(); applyFilters(); return;
        }
        if (["apply-filters", "search-fleet"].includes(action)) { event.preventDefault(); applyFilters(); }
        if (action === "clear-filters") {
            event.preventDefault(); form?.reset(); filterForm?.reset();
            state.category = state.brand = state.transmission = state.fuel = "";
            const sort = $("#fleet-sort"); if (sort) sort.value = "";
            renderFilterOptions(); applyFilters();
        }
        if (action === "retry-fleet") loadVehicles();
        if (action === "previous-page" && state.page > 1) { state.page -= 1; render(); }
        if (action === "next-page" && state.page * state.pageSize < state.filtered.length) { state.page += 1; render(); }
        if (action === "set-grid-view") { state.view = "grid"; render(); }
        if (action === "set-list-view") { state.view = "list"; render(); }
        if (action === "toggle-filters") {
            const panel = $("#fleet-filters");
            if (panel) panel.classList.toggle("is-open");
            control.setAttribute("aria-expanded", String(panel?.classList.contains("is-open")));
        }
        if (action === "close-filters") $("#fleet-filters")?.classList.remove("is-open");
    });
    $("#fleet-sort")?.addEventListener("change", applyFilters);
    loadVehicles();
    return { refresh: loadVehicles, destroy() {} };
}

export default initFleetPage;
