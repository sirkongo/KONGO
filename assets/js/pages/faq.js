/* =========================================================
   SIR KONG RIDES — Public FAQ page controller

   The current backend route registry has no public FAQ endpoint.
   Keep search and accordion behavior available for any FAQ entries
   supplied in the HTML; do not call a nonexistent API route.
   ========================================================= */

export function initFaqPage() {
    const search = document.getElementById("faq-search");
    const form = document.getElementById("faq-search-form");
    const noResults = document.getElementById("faq-no-results");
    const error = document.getElementById("faq-load-error");

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function getEntries() {
        return [...document.querySelectorAll("[data-faq-entry]")];
    }

    function filter() {
        const query = search?.value.trim().toLowerCase() || "";
        const entries = getEntries();
        let visibleCount = 0;

        entries.forEach((entry) => {
            const text = entry.textContent.toLowerCase();
            const visible = !query || text.includes(query);
            entry.hidden = !visible;
            if (visible) visibleCount += 1;
        });

        show(noResults, entries.length > 0 && visibleCount === 0);
    }

    // No FAQ endpoint or FAQ records are present in the supplied backend.
    // Keep the page honest instead of requesting /public/faqs (404).
    if (error) {
        const paragraph = error.querySelector("p");
        if (paragraph) {
            paragraph.textContent = "FAQ entries are not currently available from the website service.";
        }
        const retry = error.querySelector('[data-action="retry-faq"]');
        if (retry) retry.hidden = true;
        show(error, getEntries().length === 0);
    }

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        filter();
    });
    search?.addEventListener("input", filter);

    document.addEventListener("click", (event) => {
        const control = event.target.closest('[data-action="toggle-faq-answer"]');
        if (!control) return;
        const item = control.closest("[data-faq-item]") || control.closest(".faq-item") || control.parentElement;
        const answer = item?.querySelector('[data-content="faq-answer"]');
        if (!answer) return;
        const opening = answer.hidden;
        answer.hidden = !opening;
        control.setAttribute("aria-expanded", String(opening));
    });

    document.addEventListener("click", (event) => {
        const clear = event.target.closest('[data-action="clear-faq-search"]');
        if (!clear) return;
        if (search) search.value = "";
        filter();
    });

    return { refresh: filter };
}

export default initFaqPage;
