
/* =========================================================
   SIR KONG RIDES — JS
   privacy.js
   Public privacy policy controller
   ========================================================= */

export function initPrivacyPage() {
    const main = document.getElementById("main-content");

    if (!main) return;

    // Privacy policy wording remains in the approved HTML.
    // This script does not make unsupported legal or compliance claims.
    main.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", () => {
            const target = document.querySelector(
                link.getAttribute("href")
            );

            target?.setAttribute("tabindex", "-1");
            target?.focus({ preventScroll: true });
        });
    });

    main.querySelectorAll("a[href^='mailto:']").forEach((link) => {
        link.setAttribute("rel", "nofollow");
    });

    return {};
}

export default initPrivacyPage;
