
/* =========================================================
   SIR KONG RIDES — JS
   about.js
   Public about page controller
   ========================================================= */

export function initAboutPage() {
    const main = document.getElementById("main-content");

    if (!main) return;

    // Keep all company statements in the approved HTML content.
    // This controller only enhances in-page navigation and media.
    main.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", () => {
            const target = document.querySelector(
                link.getAttribute("href")
            );

            target?.setAttribute("tabindex", "-1");
            target?.focus({ preventScroll: true });
        });
    });

    main.querySelectorAll("img").forEach((image) => {
        if (!image.hasAttribute("loading")) {
            image.loading = "lazy";
        }

        image.addEventListener("error", () => {
            image.dataset.imageUnavailable = "true";
        }, { once: true });
    });

    return {};
}

export default initAboutPage;
