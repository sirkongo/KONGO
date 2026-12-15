
/* =========================================================
   SIR KONG RIDES — JS
   destinations.js
   Public destinations page controller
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

    let destinations = [];

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function getItems(response) {
        if (Array.isArray(response?.data?.destinations)) {
            return response.data.destinations;
        }
        if (Array.isArray(response?.data)) return response.data;
        return [];
    }

    function render() {
        if (!list) return;

        list.replaceChildren();

        const query = input?.value.trim().toLowerCase() || "";
        const selectedType = type?.value || "";

        const filtered = destinations.filter((item) => {
            const text = [
                item.name,
                item.description,
                item.location,
                item.type
            ].filter(Boolean).join(" ").toLowerCase();

            return (!query || text.includes(query)) &&
                (!selectedType || item.type === selectedType);
        });

        filtered.forEach((destination) => {
            if (!template?.content) return;

            const fragment = template.content.cloneNode(true);

            ["name", "description", "location"].forEach((field) => {
                const element = fragment.querySelector(
                    `[data-destination-field="${field}"]`
                );

                if (element) {
                    element.textContent = destination[field] || "";
                }
            });

            const image = fragment.querySelector(
                '[data-destination-field="image"]'
            );

            if (image && typeof destination.imageUrl === "string" &&
                /^(https?:\/\/|\/)/i.test(destination.imageUrl)) {
                image.src = destination.imageUrl;
                image.alt = destination.name || "Destination";
                image.loading = "lazy";
            }

            const link = fragment.querySelector(
                '[data-destination-field="link"]'
            );

            if (link) {
                link.href = destination.url &&
                    /^(https?:\/\/|\/)/i.test(destination.url)
                    ? destination.url
                    : "contact.html";
            }

            list.appendChild(fragment);
        });

        show(empty, filtered.length === 0);
    }

    async function load() {
        show(error, false);

        if (!api?.get) {
            show(error, true);
            return;
        }

        try {
            const response = await api.get("/public/destinations");

            if (response?.success === false) {
                throw new Error("Destinations request failed.");
            }

            destinations = getItems(response).filter(
                (item) => item &&
                    item.active !== false &&
                    item.published !== false
            );

            render();
        } catch (err) {
            show(error, true);
            console.error("Destinations are unavailable:", err?.message);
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
            input.value = "";
            if (type) type.value = "";
            render();
        }

        if (action === "retry-destinations") load();
    });

    load();

    return { refresh: load };
}

export default initDestinationsPage;
