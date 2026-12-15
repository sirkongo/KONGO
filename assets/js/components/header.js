
/**
 * SIR KONG RIDES
 * Shared public and customer header enhancements.
 *
 * Does not replace existing header HTML.
 */

import {
    qs,
    qsa,
    on,
    getCurrentFile
} from './helpers.js';

const PUBLIC_HEADER = '[data-component="public-header"]';
const CUSTOMER_HEADER = '.customer-header';

function initializePublicHeader() {
    const header = qs(PUBLIC_HEADER);

    if (!header) return null;

    const cleanups = [];

    const updateHeaderState = () => {
        header.classList.toggle(
            'is-scrolled',
            window.scrollY > 20
        );
    };

    updateHeaderState();

    cleanups.push(
        on(window, 'scroll', updateHeaderState, { passive: true })
    );

    return {
        destroy() {
            cleanups.forEach(cleanup => cleanup());
        }
    };
}

function initializeCustomerHeader() {
    const header = qs(CUSTOMER_HEADER);

    if (!header) return null;

    const currentFile = getCurrentFile();

    const notificationLinks = qsa(
        'a[href="notifications.html"]',
        header
    );

    notificationLinks.forEach(link => {
        link.setAttribute(
            'aria-label',
            link.getAttribute('aria-label') || 'Notifications'
        );
    });

    const avatar = qs('[data-user-avatar]', header);

    if (avatar) {
        avatar.addEventListener('error', () => {
            avatar.src = 'assets/images/profiles/default-avatar.png';
        }, { once: true });
    }

    header.dataset.headerInitialized = 'true';

    return {
        currentPage: currentFile,

        destroy() {
            delete header.dataset.headerInitialized;
        }
    };
}

export function initializeHeader() {
    const publicHeader = initializePublicHeader();
    const customerHeader = initializeCustomerHeader();

    return {
        publicHeader,
        customerHeader,

        destroy() {
            publicHeader?.destroy();
            customerHeader?.destroy();
        }
    };
}

export const initHeader = initializeHeader;
