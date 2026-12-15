
/**
 * SIR KONG RIDES
 * Public website navigation.
 *
 * Works with the existing .primary-navigation markup.
 * Does not generate or replace navigation links.
 */

import {
    qs,
    qsa,
    getCurrentFile,
    on
} from './helpers.js';

const MENU_BUTTON = '[data-action="toggle-navigation"]';
const NAVIGATION = '#primary-navigation';

export function initializeNavbar() {
    const navigation = qs(NAVIGATION);
    const menuButton = qs(MENU_BUTTON);

    if (!navigation) return null;

    const closeMenu = () => {
        navigation.classList.remove('is-open');

        if (menuButton) {
            menuButton.setAttribute('aria-expanded', 'false');
            menuButton.setAttribute('aria-label', 'Open navigation menu');
        }
    };

    const openMenu = () => {
        navigation.classList.add('is-open');

        if (menuButton) {
            menuButton.setAttribute('aria-expanded', 'true');
            menuButton.setAttribute('aria-label', 'Close navigation menu');
        }
    };

    const toggleMenu = () => {
        const isOpen = navigation.classList.contains('is-open');

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    };

    const cleanups = [];

    if (menuButton) {
        cleanups.push(
            on(menuButton, 'click', toggleMenu)
        );
    }

    cleanups.push(
        on(navigation, 'click', event => {
            const link = event.target.closest('a[href]');

            if (link) closeMenu();
        })
    );

    cleanups.push(
        on(document, 'keydown', event => {
            if (event.key === 'Escape') {
                closeMenu();
            }
        })
    );

    cleanups.push(
        on(document, 'click', event => {
            if (
                navigation.classList.contains('is-open') &&
                !navigation.contains(event.target) &&
                !menuButton?.contains(event.target)
            ) {
                closeMenu();
            }
        })
    );

    const mobileQuery = window.matchMedia('(min-width: 769px)');

    const handleBreakpoint = event => {
        if (event.matches) closeMenu();
    };

    mobileQuery.addEventListener?.('change', handleBreakpoint);

    const currentFile = getCurrentFile();

    qsa(`${NAVIGATION} a[href]`).forEach(link => {
        const linkFile = link.getAttribute('href')?.split('/').pop();

        if (linkFile === currentFile) {
            link.setAttribute('aria-current', 'page');
        } else if (link.getAttribute('aria-current') === 'page') {
            link.removeAttribute('aria-current');
        }
    });

    return {
        open: openMenu,
        close: closeMenu,
        toggle: toggleMenu,

        destroy() {
            cleanups.forEach(cleanup => cleanup());
            mobileQuery.removeEventListener?.('change', handleBreakpoint);
            closeMenu();
        }
    };
}

export const initNavbar = initializeNavbar;
