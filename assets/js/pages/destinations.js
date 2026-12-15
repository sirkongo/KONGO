/* =========================================================
   SIR KONG RIDES — Public destinations page controller
   Uses the public GET /destinations backend route.
   ========================================================= */

export function initDestinationsPage({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const form = $("#destination-search-form");
    const input = $("#destination-search");
    const type = $("#destination-type");
    const list = $("#destination-results");
    const empty = $("#destinations-empty-state");
    const error = $("#destinations-error-state");
    const template = $("#destination-card-template");
    const loading = document.querySelector('[data-state="loading"]');
    const count = document.querySelector('[data-content="destination-count"]');

    let destinations = [];

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function textValue(value) {
        if (typeof value === "string" || typeof value === "number") {
            return String(value);
        }
        if (value && typeof value === "object") {
            return String(value.name || value.label || value.address || value.city || "");
        }
        return "";
    }

    function getItems(response) {
        return Array.isArray(response?.items) ? response.items : [];
    }

    function safeLocalUrl(value, fallback = "contact.html") {
        if (typeof value !== "string" || !value.trim()) return fallback;
        const candidate = value.trim();
        if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(candidate)) return candidate;
        return fallback;
    }

    function populateTypes() {
        if (!type) return;
        const selected = type.value;
        const categories = [...new Set(
            destinations.map((item) => textValue(item.category)).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));

        type.replaceChildren(new Option("All supported types", ""));
        categories.forEach((category) => {
            type.add(new Option(category, category));
        });
        if (categories.includes(selected)) type.value = selected;
    }

    function render() {
        if (!list) return;

        list.replaceChildren();
        const query = input?.value.trim().toLowerCase() || "";
        const selectedType = type?.value || "";

        const filtered = destinations.filter((item) => {
            const searchable = [
                item.name,
                item.description,
                textValue(item.location),
                item.category
            ].map(textValue).join(" ").toLowerCase();

            return (!query || searchable.includes(query)) &&
                (!selectedType || textValue(item.category) === selectedType);
        });

        filtered.forEach((destination) => {
            if (!template?.content) return;
            const fragment = template.content.cloneNode(true);
            const setText = (field, value) => {
                const element = fragment.querySelector(`[data-field="${field}"]`);
                if (element) element.textContent = textValue(value);
            };

            setText("destination-type", destination.category);
            setText("destination-name", destination.name);
            setText("destination-location", destination.location);
            setText("destination-description", destination.description);

            const image = fragment.querySelector('[data-field="destination-image"]');
            const imageUrl = typeof destination.image === "string"
                ? destination.image
                : destination.image?.url;
            if (image && typeof imageUrl === "string" && /^(https?:\/\/|\/)/i.test(imageUrl)) {
                image.src = imageUrl;
                image.alt = textValue(destination.name) || "Destination";
            } else if (image) {
                image.closest(".destination-image-link")?.setAttribute("hidden", "");
            }

            const detailsUrl = safeLocalUrl(destination.url);
            fragment.querySelectorAll('[data-field="destination-details-link"]').forEach((link) => {
                link.href = detailsUrl;
            });
            const bookingLink = fragment.querySelector('[data-field="destination-booking-link"]');
            if (bookingLink) bookingLink.href = "booking.html";

            const options = fragment.querySelector('[data-content="destination-rental-options"]');
            const rentalOptions = destination.metadata?.rentalOptions;
            if (options && Array.isArray(rentalOptions) && rentalOptions.length) {
                options.replaceChildren();
                rentalOptions.forEach((option) => {
                    const item = document.createElement("p");
                    item.textContent = textValue(option);
                    if (item.textContent) options.appendChild(item);
                });
                options.hidden = options.children.length === 0;
            } else if (options) {
                options.hidden = true;
            }

            list.appendChild(fragment);
        });

        show(empty, filtered.length === 0);
        if (count) count.textContent = `${filtered.length} destination${filtered.length === 1 ? "" : "s"} found`;
    }

    async function load() {
        show(error, false);
        show(loading, true);
        if (list) list.setAttribute("aria-busy", "true");

        if (!api?.get) {
            show(error, true);
            show(loading, false);
            return;
        }

        try {
            const response = await api.get("/destinations?limit=100");
            destinations = getItems(response).filter((item) =>
                item && item.status === "published"
            );
            populateTypes();
            render();
        } catch (err) {
            show(error, true);
            console.error("Destinations are unavailable:", err?.message);
        } finally {
            show(loading, false);
            if (list) list.setAttribute("aria-busy", "false");
        }
    }

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        render();
    });
    input?.addEventListener("input", render);
    type?.addEventListener("change", render);

    document.addEventListener("click", (event) => {
        const action = event.target.closest("[data-action]")?.dataset.action;
        if (action === "clear-destination-search") {
            if (input) input.value = "";
            if (type) type.value = "";
            render();
        }
        if (action === "retry-destinations") load();
    });

    load();
    return { refresh: load };
}

export default initDestinationsPage;
