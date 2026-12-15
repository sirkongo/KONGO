
/**
 * SIR KONG RIDES
 * Public website footer enhancements.
 *
 * Preserves the existing footer content and layout.
 */

import {
    qs,
    qsa
} from './helpers.js';

const FOOTER_SELECTOR = '[data-component="public-footer"]';

export function initializeFooter() {
    const footer = qs(FOOTER_SELECTOR);

    if (!footer) return null;

    // Update the existing year placeholder.
    const yearElements = qsa(
        '[data-content="current-year"]',
        footer
    );

    yearElements.forEach(element => {
        element.textContent = String(new Date().getFullYear());
    });

    // Prevent empty placeholder links from navigating.
    qsa('a[href="#"]', footer).forEach(link => {
        if (link.dataset.footerPlaceholderHandled === 'true') {
            return;
        }

        link.dataset.footerPlaceholderHandled = 'true';

        link.addEventListener('click', event => {
            event.preventDefault();
        });
    });

    footer.dataset.footerInitialized = 'true';

    return {
        destroy() {
            delete footer.dataset.footerInitialized;
        }
    };
}

export const initFooter = initializeFooter;
