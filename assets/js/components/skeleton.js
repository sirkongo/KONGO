
/**
 * SIR KONG RIDES
 * Loading skeleton utilities.
 *
 * Skeletons are visual loading indicators only.
 * They must never be treated as proof that data exists.
 */

import { qs, qsa } from './helpers.js';

const SKELETON_CLASS = 'is-loading';
const DEFAULT_SELECTOR = '[data-skeleton]';

export function showSkeleton(target, options = {}) {
    const element = typeof target === 'string'
        ? qs(target)
        : target;

    if (!element) return false;

    const {
        busy = true,
        preserveContent = true
    } = options;

    element.classList.add(SKELETON_CLASS);
    element.setAttribute('aria-busy', String(busy));

    if (!preserveContent) {
        element.setAttribute('data-skeleton-content-hidden', 'true');
    }

    return true;
}

export function hideSkeleton(target) {
    const element = typeof target === 'string'
        ? qs(target)
        : target;

    if (!element) return false;

    element.classList.remove(SKELETON_CLASS);
    element.setAttribute('aria-busy', 'false');
    element.removeAttribute('data-skeleton-content-hidden');

    return true;
}

export function showSkeletons(selector = DEFAULT_SELECTOR) {
    qsa(selector).forEach(element => showSkeleton(element));
}

export function hideSkeletons(selector = DEFAULT_SELECTOR) {
    qsa(selector).forEach(element => hideSkeleton(element));
}

export function withSkeleton(target, task) {
    if (typeof task !== 'function') {
        throw new TypeError('withSkeleton requires a function.');
    }

    showSkeleton(target);

    return Promise.resolve()
        .then(task)
        .finally(() => {
            hideSkeleton(target);
        });
}

export function createSkeleton(options = {}) {
    const {
        type = 'text',
        lines = 1,
        className = ''
    } = options;

    const element = document.createElement('div');

    element.className = [
        'skeleton',
        `skeleton--${type}`,
        className
    ].filter(Boolean).join(' ');

    element.setAttribute('aria-hidden', 'true');

    const count = Math.max(1, Math.min(12, Number(lines) || 1));

    if (type === 'text' && count > 1) {
        for (let index = 0; index < count; index += 1) {
            const line = document.createElement('span');

            line.className = 'skeleton__line';

            if (index === count - 1) {
                line.classList.add('skeleton__line--short');
            }

            element.appendChild(line);
        }
    }

    return element;
}

export function initializeSkeletons(root = document) {
    qsa(DEFAULT_SELECTOR, root).forEach(element => {
        if (element.dataset.skeletonState === 'ready') return;

        element.dataset.skeletonState = 'ready';

        if (element.dataset.skeletonInitiallyVisible === 'true') {
            showSkeleton(element);
        }
    });
}

export function clearSkeletonState(root = document) {
    qsa(`[${SKELETON_CLASS}]`, root).forEach(hideSkeleton);
}

/**
 * SIR KONG RIDES
 * Loading skeleton utilities.
 *
 * Skeletons are visual loading indicators only.
 * They must never be treated as proof that data exists.
 */

import { qs, qsa } from './helpers.js';

const SKELETON_CLASS = 'is-loading';
const DEFAULT_SELECTOR = '[data-skeleton]';

export function showSkeleton(target, options = {}) {
    const element = typeof target === 'string'
        ? qs(target)
        : target;

    if (!element) return false;

    const {
        busy = true,
        preserveContent = true
    } = options;

    element.classList.add(SKELETON_CLASS);
    element.setAttribute('aria-busy', String(busy));

    if (!preserveContent) {
        element.setAttribute('data-skeleton-content-hidden', 'true');
    }

    return true;
}

export function hideSkeleton(target) {
    const element = typeof target === 'string'
        ? qs(target)
        : target;

    if (!element) return false;

    element.classList.remove(SKELETON_CLASS);
    element.setAttribute('aria-busy', 'false');
    element.removeAttribute('data-skeleton-content-hidden');

    return true;
}

export function showSkeletons(selector = DEFAULT_SELECTOR) {
    qsa(selector).forEach(element => showSkeleton(element));
}

export function hideSkeletons(selector = DEFAULT_SELECTOR) {
    qsa(selector).forEach(element => hideSkeleton(element));
}

export function withSkeleton(target, task) {
    if (typeof task !== 'function') {
        throw new TypeError('withSkeleton requires a function.');
    }

    showSkeleton(target);

    return Promise.resolve()
        .then(task)
        .finally(() => {
            hideSkeleton(target);
        });
}

export function createSkeleton(options = {}) {
    const {
        type = 'text',
        lines = 1,
        className = ''
    } = options;

    const element = document.createElement('div');

    element.className = [
        'skeleton',
        `skeleton--${type}`,
        className
    ].filter(Boolean).join(' ');

    element.setAttribute('aria-hidden', 'true');

    const count = Math.max(1, Math.min(12, Number(lines) || 1));

    if (type === 'text' && count > 1) {
        for (let index = 0; index < count; index += 1) {
            const line = document.createElement('span');

            line.className = 'skeleton__line';

            if (index === count - 1) {
                line.classList.add('skeleton__line--short');
            }

            element.appendChild(line);
        }
    }

    return element;
}

export function initializeSkeletons(root = document) {
    qsa(DEFAULT_SELECTOR, root).forEach(element => {
        if (element.dataset.skeletonState === 'ready') return;

        element.dataset.skeletonState = 'ready';

        if (element.dataset.skeletonInitiallyVisible === 'true') {
            showSkeleton(element);
        }
    });
}

export function clearSkeletonState(root = document) {
    qsa(`[${SKELETON_CLASS}]`, root).forEach(hideSkeleton);
}
