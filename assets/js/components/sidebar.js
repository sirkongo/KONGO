
/**
 * SIR KONG RIDES
 * Customer sidebar and account-menu behaviour.
 *
 * Preserves existing sidebar and navigation markup.
 */

import {
    qs,
    qsa,
    getCurrentFile,
    on,
    lockBodyScroll
} from './helpers.js';

const SIDEBAR = '[data-customer-sidebar]';
const PROFILE_TRIGGER = '[data-profile-menu-trigger]';

export function initializeSidebar() {
    const sidebar = qs(SIDEBAR);
    const profileTrigger = qs(PROFILE_TRIGGER);

    const cleanups = [];

    const currentFile = getCurrentFile();

    if (sidebar) {
        qsa('a[href]', sidebar).forEach(link => {
            const linkFile = link.getAttribute('href')?.split('/').pop();

            if (linkFile === currentFile) {
                link.classList.add('is-active');
                link.setAttribute('aria-current', 'page');
            } else {
                link.classList.remove('is-active');

                if (link.getAttribute('aria-current') === 'page') {
                    link.removeAttribute('aria-current');
                }
            }
        });
    }

    const closeSidebar = () => {
        if (!sidebar) return;

        sidebar.classList.remove('is-open');
        sidebar.setAttribute('aria-hidden', 'true');
        lockBodyScroll(false);
    };

    const openSidebar = () => {
        if (!sidebar) return;

        sidebar.classList.add('is-open');
        sidebar.setAttribute('aria-hidden', 'false');
        lockBodyScroll(true);
    };

    const closeProfileMenu = () => {
        if (!profileTrigger) return;

        profileTrigger.setAttribute('aria-expanded', 'false');

        const menu = qs('[data-profile-menu]', profileTrigger.parentElement);

        if (menu) {
            menu.hidden = true;
        }
    };

    const toggleProfileMenu = () => {
        if (!profileTrigger) return;

        const expanded =
            profileTrigger.getAttribute('aria-expanded') === 'true';

        profileTrigger.setAttribute(
            'aria-expanded',
            String(!expanded)
        );

        const parent = profileTrigger.parentElement;
        const menu = parent?.querySelector('[data-profile-menu]');

        if (menu) {
            menu.hidden = expanded;
        }
    };

    if (profileTrigger) {
        cleanups.push(
            on(profileTrigger, 'click', toggleProfileMenu)
        );
    }

    cleanups.push(
        on(document, 'click', event => {
            if (
                profileTrigger &&
                !profileTrigger.contains(event.target) &&
                !event.target.closest('[data-profile-menu]')
            ) {
                closeProfileMenu();
            }
        })
    );

    cleanups.push(
        on(document, 'keydown', event => {
            if (event.key === 'Escape') {
                closeSidebar();
                closeProfileMenu();
            }
        })
    );

    cleanups.push(
        on(window, 'resize', () => {
            if (window.innerWidth > 1024) {
                closeSidebar();
            }
        })
    );

    cleanups.push(
        on(document, 'click', event => {
            const link = event.target.closest(
                `${SIDEBAR} a[href]`
            );

            if (link) closeSidebar();
        })
    );

    return {
        open: openSidebar,
        close: closeSidebar,
        toggleProfileMenu: toggleProfileMenu,

        destroy() {
            cleanups.forEach(cleanup => cleanup());
            closeSidebar();
            closeProfileMenu();
        }
    };
}

export const initSidebar = initializeSidebar;
