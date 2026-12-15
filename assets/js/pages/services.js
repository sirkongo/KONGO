/* =========================================================
   SIR KONG RIDES — Public services page controller
   Uses the public GET /services backend route.
   ========================================================= */

export function initServicesPage({ api } = {}) {
    const list = document.getElementById("configured-services");
    const empty = document.getElementById("services-empty-state");
    const error = document.getElementById("services-error-state");
    const template = document.getElementById("service-card-template");
    const retry = document.querySelector('[data-action="retry-services"]');
    const loading = document.querySelector('[data-state="loading"]');
    const conditionsSection = document.querySelector('[data-section="service-conditions"]');
    const conditionsContainer = document.querySelector('[data-content="service-conditions"]');

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function valueText(value) {
        if (typeof value === "string" || typeof value === "number") return String(value);
        if (value && typeof value === "object") return String(value.label || value.name || value.text || "");
        return "";
    }

    function getItems(response) {
        return Array.isArray(response?.items) ? response.items : [];
    }

    function appendList(container, values) {
        if (!container) return;
        container.replaceChildren();
        const entries = Array.isArray(values) ? values : (typeof values === "string" && values.trim() ? [values] : []);
        entries.forEach((value) => {
            const text = valueText(value);
            if (!text) return;
            const item = document.createElement("p");
            item.textContent = text;
            container.appendChild(item);
        });
        container.hidden = container.children.length === 0;
    }

    function render(items) {
        if (!list) return;
        list.replaceChildren();

        const published = items.filter((item) => item && item.status === "published");
        const allConditions = [];

        published.forEach((service) => {
            if (!template?.content) return;
            const fragment = template.content.cloneNode(true);
            const setText = (field, value) => {
                const element = fragment.querySelector(`[data-field="${field}"]`);
                if (element) element.textContent = valueText(value);
            };

            setText("service-name", service.name);
            setText("service-description", service.description);

            const image = fragment.querySelector('[data-field="service-image"]');
            const imageUrl = typeof service.image === "string" ? service.image : service.image?.url;
            if (image && typeof imageUrl === "string" && /^(https?:\/\/|\/)/i.test(imageUrl)) {
                image.src = imageUrl;
                image.alt = valueText(service.name) || "Service";
            } else if (image) {
                image.closest(".service-card-image")?.setAttribute("hidden", "");
            }

            appendList(fragment.querySelector('[data-content="service-benefits"]'), service.metadata?.benefits);
            appendList(fragment.querySelector('[data-content="service-conditions"]'), service.metadata?.conditions);
            const action = fragment.querySelector('[data-field="service-action-link"]');
            if (action) action.href = "contact.html";

            const conditions = service.metadata?.conditions;
            if (Array.isArray(conditions)) allConditions.push(...conditions);
            else if (typeof conditions === "string" && conditions.trim()) allConditions.push(conditions);

            list.appendChild(fragment);
        });

        show(empty, list.children.length === 0);
        appendList(conditionsContainer, allConditions);
        show(conditionsSection, Boolean(conditionsContainer?.children.length));
    }

    async function load() {
        show(error, false);
        show(empty, false);
        show(loading, true);
        if (list) list.setAttribute("aria-busy", "true");

        if (!api?.get) {
            show(error, true);
            show(loading, false);
            return;
        }

        try {
            const response = await api.get("/services?limit=100");
            render(getItems(response));
        } catch (err) {
            show(error, true);
            console.error("Services are unavailable:", err?.message);
        } finally {
            show(loading, false);
            if (list) list.setAttribute("aria-busy", "false");
        }
    }

    retry?.addEventListener("click", load);
    load();
    return { refresh: load };
}

export default initServicesPage;
