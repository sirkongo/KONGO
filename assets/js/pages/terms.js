
/* =========================================================
   SIR KONG RIDES — JS
   terms.js
   Public terms and conditions controller
   ========================================================= */

export function initTermsPage() {
    const main = document.getElementById("main-content");

    if (!main) return;

    // Terms text is maintained in the approved HTML content.
    // Do not dynamically replace it with unapproved policy wording.
    main.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", () => {
            const target = document.querySelector(
                link.getAttribute("href")
            );

            target?.setAttribute("tabindex", "-1");
            target?.focus({ preventScroll: true });
        });
    });

    const updated = main.querySelector("[data-terms-last-updated]");
    if (updated && !updated.textContent.trim()) {
        updated.hidden = true;
    }

    return {};
}

export default initTermsPage;
