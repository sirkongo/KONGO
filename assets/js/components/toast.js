
/**
 * SIR KONG RIDES
 * Global toast notification component.
 *
 * Toasts communicate UI messages only.
 * They do not confirm backend operations.
 */

import {
    qs,
    createElement
} from './helpers.js';

let toastContainer = null;

const DEFAULT_DURATION = 4500;

function getContainer() {
    if (toastContainer?.isConnected) {
        return toastContainer;
    }

    toastContainer = qs('[data-toast-container]');

    if (!toastContainer) {
        toastContainer = createElement('div', {
            className: 'toast-container',
            dataset: {
                toastContainer: ''
            },
            role: 'region',
            'aria-label': 'Notifications',
            'aria-live': 'polite',
            'aria-relevant': 'additions'
        });

        document.body.appendChild(toastContainer);
    }

    return toastContainer;
}

function normalizeType(type) {
    const allowedTypes = [
        'info',
        'success',
        'warning',
        'error'
    ];

    return allowedTypes.includes(type) ? type : 'info';
}

export function showToast(message, options = {}) {
    const {
        type = 'info',
        duration = DEFAULT_DURATION,
        title = '',
        dismissible = true
    } = options;

    if (!String(message ?? '').trim()) {
        return null;
    }

    const container = getContainer();
    const safeType = normalizeType(type);

    const toast = createElement('div', {
        className: `toast toast--${safeType}`,
        role: safeType === 'error' ? 'alert' : 'status',
        dataset: {
            toastType: safeType
        }
    });

    const content = createElement('div', {
        className: 'toast__content'
    });

    if (title) {
        content.appendChild(
            createElement('strong', {
                className: 'toast__title',
                textContent: title
            })
        );
    }

    content.appendChild(
        createElement('p', {
            className: 'toast__message',
            textContent: String(message)
        })
    );

    toast.appendChild(content);

    let timeoutId = null;

    const remove = () => {
        if (timeoutId) {
            window.clearTimeout(timeoutId);
        }

        toast.classList.add('is-removing');

        const finish = () => toast.remove();

        toast.addEventListener('transitionend', finish, { once: true });

        window.setTimeout(finish, 350);
    };

    if (dismissible) {
        const closeButton = createElement('button', {
            type: 'button',
            className: 'toast__close',
            'aria-label': 'Dismiss notification',
            textContent: '×'
        });

        closeButton.addEventListener('click', remove);

        toast.appendChild(closeButton);
    }

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('is-visible');
    });

    const numericDuration = Number(duration);

    if (Number.isFinite(numericDuration) && numericDuration > 0) {
        timeoutId = window.setTimeout(remove, numericDuration);
    }

    return {
        element: toast,
        dismiss: remove
    };
}

export function dismissAllToasts() {
    const container = getContainer();

    container.querySelectorAll('.toast').forEach(toast => {
        toast.remove();
    });
}

export function initializeToasts() {
    getContainer();

    return {
        show: showToast,
        dismissAll: dismissAllToasts
    };
}

export const toast = showToast;
export const initToasts = initializeToasts;
