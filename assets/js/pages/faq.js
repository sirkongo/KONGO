
/* =========================================================
   SIR KONG RIDES — JS
   faq.js
   Public FAQ search and accordion controller
   ========================================================= */

export function initFaqPage({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const search = $("#faq-search");
    const form = $("#faq-search-form");
    const noResults = $("#faq-no-results");
    const error = $("#faq-load-error");
    const template = $("#faq-item-template");

    let questions = [];

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function render(items) {
        const groups = [
            "general", "availability", "booking", "payment",
            "deposits", "driving", "verification", "self-drive",
            "chauffeur", "cancellation", "refunds", "collection",
            "returns", "account"
        ];

        groups.forEach((group) => {
            const container = document.getElementById(`faq-${group}`);
            if (!container) return;

            container.replaceChildren();

            items.filter((item) =>
                String(item.category || "").toLowerCase() === group
            ).forEach((item) => {
                if (!template?.content) return;

                const fragment = template.content.cloneNode(true);
                const question = fragment.querySelector(
                    '[data-faq-field="question"]'
                );
                const answer = fragment.querySelector(
                    '[data-faq-field="answer"]'
                );

                if (question) question.textContent = item.question || "";
                if (answer) answer.textContent = item.answer || "";

                container.appendChild(fragment);
            });

            const heading = document.getElementById(`faq-${group}-heading`);
            const section = heading?.closest("section");

            if (section) {
                section.hidden = !container.children.length;
            }
        });

        show(noResults, items.length === 0);
    }

    function filter() {
        const query = search?.value.trim().toLowerCase() || "";

        const filtered = questions.filter((item) => {
            const searchable =
                `${item.question || ""} ${item.answer || ""}`.toLowerCase();

            return searchable.includes(query);
        });

        render(filtered);
    }

    async function load() {
        show(error, false);

        if (!api?.get) {
            show(error, true);
            return;
        }

        try {
            const response = await api.get("/public/faqs");

            if (response?.success === false) {
                throw new Error("FAQ request failed.");
            }

            questions = Array.isArray(response?.data?.faqs)
                ? response.data.faqs
                : Array.isArray(response?.data)
                    ? response.data
                    : [];

            render(questions);
        } catch (err) {
            show(error, true);
            console.error("FAQs could not be loaded:", err?.message);
        }
    }

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        filter();
    });

    search?.addEventListener("input", filter);

    document.addEventListener("click", (event) => {
        const control = event.target.closest("[data-action]");
        if (!control) return;

        if (control.dataset.action === "clear-faq-search") {
            if (search) search.value = "";
            filter();
        }

        if (control.dataset.action === "retry-faq") {
            load();
        }

        if (control.dataset.action === "toggle-faq-answer") {
            const item = control.closest("[data-faq-item]") ||
                control.parentElement;

            const answer = item?.querySelector(
                '[data-faq-field="answer"]'
            );

            if (!answer) return;

            const opening = answer.hidden;
            answer.hidden = !opening;
            control.setAttribute("aria-expanded", String(opening));
        }
    });

    load();

    return { refresh: load };
}

export default initFaqPage;
