
/**
 * SIR KONG RIDES
 * Accessible modal manager.
 *
 * Supports:
 *   data-modal="modal-name"
 *   data-modal-open="modal-name"
 *   data-modal-close
 *
 * Also supports native HTML dialog elements.
 */

import {
    qs,
    qsa,
    on,
    getFocusableElements,
    lockBodyScroll
} from './helpers.js';

let activeModal = null;
let previousFocus = null;
let documentCleanup = null;

function resolveModal(name) {
    if (!name) return null;

    return qs(
        `[data-modal="${CSS.escape(name)}"]`
    ) || qs(`#${CSS.escape(name)}`);
}

function getModalPanel(modal) {
    return modal.querySelector(
        '[data-modal-panel], .modal__dialog, .modal-dialog'
    ) || modal;
}

function focusFirstElement(modal) {
    const focusable = getFocusableElements(getModalPanel(modal));

    if (focusable.length) {
        focusable[0].focus();
    } else {
        modal.setAttribute('tabindex', '-1');
        modal.focus();
    }
}

export function openModal(target) {
    const modal = typeof target === 'string'
        ? resolveModal(target)
        : target;

    if (!modal) return false;

    if (activeModal && activeModal !== modal) {
        closeModal(activeModal);
    }

    previousFocus = document.activeElement;
    activeModal = modal;

    if (modal instanceof HTMLDialogElement) {
        if (!modal.open) modal.showModal();
    } else {
        modal.hidden = false;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        lockBodyScroll(true);
    }

    focusFirstElement(modal);

    documentCleanup?.();

    const keyHandler = event => {
        if (!activeModal) return;

        if (event.key === 'Escape') {
            event.preventDefault();
            closeModal(activeModal);
            return;
        }

        if (event.key !== 'Tab') return;

        const focusable = getFocusableElements(
            getModalPanel(activeModal)
        );

        if (!focusable.length) {
            event.preventDefault();
            activeModal.focus();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {
            event.preventDefault();
            first.focus();
        }
    };

    document.addEventListener('keydown', keyHandler);

    documentCleanup = () => {
        document.removeEventListener('keydown', keyHandler);
        documentCleanup = null;
    };

    return true;
}

export function closeModal(target = activeModal) {
    const modal = typeof target === 'string'
        ? resolveModal(target)
        : target;

    if (!modal) return false;

    if (modal instanceof HTMLDialogElement) {
        if (modal.open) modal.close();
    } else {
        modal.classList.remove('is-open');
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        lockBodyScroll(false);
    }

    if (activeModal === modal) {
        activeModal = null;
        documentCleanup?.();

        if (previousFocus?.isConnected) {
            previousFocus.focus();
        }

        previousFocus = null;
    }

    return true;
}

export function initializeModals(root = document) {
    const cleanups = [];

    cleanups.push(
        on(root, 'click', event => {
            const openTrigger = event.target.closest('[data-modal-open]');

            if (openTrigger) {
                event.preventDefault();
                openModal(openTrigger.dataset.modalOpen);
                return;
            }

            const closeTrigger = event.target.closest('[data-modal-close]');

            if (closeTrigger) {
                event.preventDefault();
                closeModal(closeTrigger.closest('[data-modal]') || activeModal);
                return;
            }

            if (
                activeModal &&
                event.target === activeModal &&
                activeModal.dataset.modalBackdropClose !== 'false'
            ) {
                closeModal(activeModal);
            }
        })
    );

    qsa('dialog', root).forEach(dialog => {
        cleanups.push(
            on(dialog, 'click', event => {
                if (
                    event.target === dialog &&
                    dialog.dataset.modalBackdropClose !== 'false'
                ) {
                    closeModal(dialog);
                }
            })
        );
    });

    return {
        open: openModal,
        close: closeModal,

        destroy() {
            cleanups.forEach(cleanup => cleanup());

            if (activeModal) {
                closeModal(activeModal);
            }
        }
    };
}

export const initModals = initializeModals;
