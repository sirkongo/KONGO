
/* =========================================================
   SIR KONG RIDES — JS
   services.js
   Public services page controller
   ========================================================= */

export function initServicesPage({ api } = {}) {
    const list = document.getElementById("configured-services");
    const empty = document.getElementById("services-empty-state");
    const error = document.getElementById("services-error-state");
    const template = document.getElementById("service-card-template");
    const retry = document.querySelector(
        '[data-action="retry-services"]'
    );

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function getItems(response) {
        if (Array.isArray(response?.data?.services)) {
            return response.data.services;
        }
        if (Array.isArray(response?.services)) return response.services;
        if (Array.isArray(response?.data)) return response.data;
        return [];
    }

    function render(items) {
        if (!list) return;

        list.replaceChildren();

        const active = items.filter((item) =>
            item &&
            item.active !== false &&
            item.enabled !== false &&
            item.published !== false
        );

        active.forEach((service) => {
            if (!template?.content) return;

            const fragment = template.content.cloneNode(true);

            const fields = {
                name: service.name,
                description: service.description,
                conditions: service.conditions
            };

            Object.entries(fields).forEach(([key, value]) => {
                const element = fragment.querySelector(
                    `[data-service-field="${key}"]`
                );

                if (element) {
                    element.textContent = value || "";
                }
            });

            const image = fragment.querySelector(
                '[data-service-field="image"]'
            );

            if (image && typeof service.imageUrl === "string" &&
                /^(https?:\/\/|\/)/i.test(service.imageUrl)) {
                image.src = service.imageUrl;
                image.alt = service.name || "Service";
            }

            list.appendChild(fragment);
        });

        show(empty, !list.children.length);
    }

    async function load() {
        show(error, false);
        show(empty, false);

        if (!api?.get) {
            show(error, true);
            return;
        }

        try {
            // This route must be implemented by the backend before
            // configured services can be loaded dynamically.
            const response = await api.get("/public/services");

            if (response?.success === false) {
                throw new Error("Services request failed.");
            }

            render(getItems(response));
        } catch (err) {
            show(error, true);
            console.error("Services are unavailable:", err?.message);
        }
    }

    retry?.addEventListener("click", load);
    load();

    return { refresh: load };
}

export default initServicesPage;
