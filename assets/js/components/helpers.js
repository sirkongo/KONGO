
/**
 * SIR KONG RIDES
 * Shared DOM and browser helpers.
 */

export const SELECTORS = Object.freeze({
    publicHeader: '[data-component="public-header"]',
    publicNavigation: '[data-component="public-navigation"]',
    customerHeader: '.customer-header',
    customerSidebar: '[data-customer-sidebar]',
    customerBottomNav: '.customer-bottom-nav',
    modal: '[data-modal]',
    toastContainer: '[data-toast-container]'
});

export function qs(selector, parent = document) {
    return parent.querySelector(selector);
}

export function qsa(selector, parent = document) {
    return Array.from(parent.querySelectorAll(selector));
}

export function createElement(tag, attributes = {}, children = []) {
    const element = document.createElement(tag);

    Object.entries(attributes).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === 'className') {
            element.className = value;
        } else if (key === 'textContent') {
            element.textContent = value;
        } else if (key === 'dataset' && typeof value === 'object') {
            Object.assign(element.dataset, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            element.addEventListener(key.slice(2).toLowerCase(), value);
        } else {
            element.setAttribute(key, String(value));
        }
    });

    children.forEach(child => {
        if (child instanceof Node) {
            element.appendChild(child);
        } else if (child !== null && child !== undefined) {
            element.appendChild(document.createTextNode(String(child)));
        }
    });

    return element;
}

export function on(target, eventName, handler, options) {
    if (!target || typeof handler !== 'function') {
        return () => {};
    }

    target.addEventListener(eventName, handler, options);

    return () => {
        target.removeEventListener(eventName, handler, options);
    };
}

export function delegate(parent, eventName, selector, handler) {
    if (!parent) return () => {};

    const listener = event => {
        const matchingElement = event.target.closest(selector);

        if (!matchingElement || !parent.contains(matchingElement)) {
            return;
        }

        handler(event, matchingElement);
    };

    parent.addEventListener(eventName, listener);

    return () => parent.removeEventListener(eventName, listener);
}

export function escapeHTML(value = '') {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

export function getCurrentPage() {
    return document.body?.dataset.page || '';
}

export function getCurrentFile() {
    return window.location.pathname.split('/').pop() || 'index.html';
}

export function getPageUrl(page) {
    return `${String(page).replace(/^\/+/, '')}.html`;
}

export function isExternalUrl(url) {
    try {
        return new URL(url, window.location.origin).origin !== window.location.origin;
    } catch {
        return false;
    }
}

export function setAttributes(element, attributes = {}) {
    if (!element) return;

    Object.entries(attributes).forEach(([name, value]) => {
        if (value === null || value === undefined) {
            element.removeAttribute(name);
        } else {
            element.setAttribute(name, String(value));
        }
    });
}

export function setVisible(element, visible) {
    if (!element) return;

    element.hidden = !visible;
    element.setAttribute('aria-hidden', String(!visible));
}

export function debounce(callback, delay = 250) {
    let timeoutId;

    return (...args) => {
        window.clearTimeout(timeoutId);

        timeoutId = window.setTimeout(() => {
            callback(...args);
        }, delay);
    };
}

export function throttle(callback, delay = 200) {
    let lastCall = 0;

    return (...args) => {
        const now = Date.now();

        if (now - lastCall < delay) return;

        lastCall = now;
        callback(...args);
    };
}

export function getFocusableElements(container) {
    if (!container) return [];

    return qsa(
        'a[href], button:not([disabled]), input:not([disabled]), ' +
        'select:not([disabled]), textarea:not([disabled]), ' +
        '[tabindex]:not([tabindex="-1"])',
        container
    ).filter(element => {
        return !element.hidden &&
            element.getAttribute('aria-hidden') !== 'true' &&
            element.getClientRects().length > 0;
    });
}

export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

export function isValidPhone(phone) {
    return /^[+]?[\d\s().-]{7,20}$/.test(String(phone).trim());
}

export function formatDate(value, options = {}) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    return new Intl.DateTimeFormat(
        options.locale || undefined,
        options.format || {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }
    ).format(date);
}

export function formatCurrency(amount, currency = 'UGX', locale = 'en-UG') {
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) return '';

    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2
    }).format(numericAmount);
}

export function getInitials(name = '') {
    return String(name)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('');
}

export function safeJsonParse(value, fallback = null) {
    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

export function dispatchAppEvent(name, detail = {}) {
    document.dispatchEvent(
        new CustomEvent(`sirkong:${name}`, { detail })
    );
}

export function prefersReducedMotion() {
    return window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
    ).matches ?? false;
}

export function lockBodyScroll(locked = true) {
    document.documentElement.classList.toggle(
        'is-scroll-locked',
        Boolean(locked)
    );

    document.body.classList.toggle(
        'is-scroll-locked',
        Boolean(locked)
    );
}
