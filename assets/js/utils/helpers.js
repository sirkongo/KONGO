/* =========================================================
   SIR KONG RIDES
   File: assets/js/utils/helpers.js
   Purpose: Shared browser, DOM, storage and general helpers.
   ========================================================= */

export function $(selector, parent = document) {
    if (typeof selector !== "string" || !parent?.querySelector) {
        return null;
    }

    return parent.querySelector(selector);
}

export function $$(selector, parent = document) {
    if (typeof selector !== "string" || !parent?.querySelectorAll) {
        return [];
    }

    return Array.from(parent.querySelectorAll(selector));
}

export function getElementById(id) {
    if (!id || typeof document === "undefined") {
        return null;
    }

    return document.getElementById(String(id));
}

export function setText(element, value) {
    if (!element) {
        return;
    }

    element.textContent = value === null || value === undefined
        ? ""
        : String(value);
}

export function setHTML(element, html) {
    if (!element) {
        return;
    }

    /*
     * Only use this for trusted, application-authored HTML.
     * Never pass customer input or untrusted API content here.
     */
    element.innerHTML = String(html ?? "");
}

export function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

export function showElement(element) {
    if (!element) return;

    element.hidden = false;
    element.removeAttribute("aria-hidden");
}

export function hideElement(element) {
    if (!element) return;

    element.hidden = true;
    element.setAttribute("aria-hidden", "true");
}

export function toggleElement(element, shouldShow) {
    if (shouldShow) {
        showElement(element);
    } else {
        hideElement(element);
    }
}

export function setLoading(element, isLoading, options = {}) {
    if (!element) return;

    const {
        loadingText = "Loading…",
        originalText
    } = options;

    if (isLoading) {
        if (!element.dataset.originalText) {
            element.dataset.originalText =
                originalText ?? element.textContent.trim();
        }

        element.disabled = true;
        element.setAttribute("aria-busy", "true");

        if ("textContent" in element && loadingText) {
            element.textContent = loadingText;
        }

        return;
    }

    element.disabled = false;
    element.removeAttribute("aria-busy");

    if (element.dataset.originalText !== undefined) {
        element.textContent = element.dataset.originalText;
        delete element.dataset.originalText;
    }
}

export function createElement(tagName, options = {}) {
    const element = document.createElement(tagName);

    const {
        className,
        text,
        attributes = {},
        dataset = {}
    } = options;

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = String(text);
    }

    for (const [name, value] of Object.entries(attributes)) {
        if (value === null || value === undefined || value === false) {
            continue;
        }

        if (value === true) {
            element.setAttribute(name, "");
        } else {
            element.setAttribute(name, String(value));
        }
    }

    for (const [name, value] of Object.entries(dataset)) {
        element.dataset[name] = String(value);
    }

    return element;
}

export function clearElement(element) {
    if (element) {
        element.replaceChildren();
    }
}

export function on(element, eventName, handler, options) {
    if (!element?.addEventListener || typeof handler !== "function") {
        return () => {};
    }

    element.addEventListener(eventName, handler, options);

    return () => {
        element.removeEventListener(eventName, handler, options);
    };
}

export function delegate(parent, eventName, selector, handler) {
    if (!parent?.addEventListener || typeof handler !== "function") {
        return () => {};
    }

    const listener = event => {
        const target = event.target?.closest?.(selector);

        if (!target || !parent.contains(target)) {
            return;
        }

        handler(event, target);
    };

    parent.addEventListener(eventName, listener);

    return () => {
        parent.removeEventListener(eventName, listener);
    };
}

export function debounce(callback, delay = 300) {
    let timeoutId;

    return function (...args) {
        clearTimeout(timeoutId);

        timeoutId = setTimeout(() => {
            callback.apply(this, args);
        }, delay);
    };
}

export function throttle(callback, delay = 300) {
    let lastExecution = 0;
    let timeoutId = null;

    return function (...args) {
        const now = Date.now();
        const remaining = delay - (now - lastExecution);

        if (remaining <= 0) {
            clearTimeout(timeoutId);
            timeoutId = null;
            lastExecution = now;

            callback.apply(this, args);
            return;
        }

        if (!timeoutId) {
            timeoutId = setTimeout(() => {
                lastExecution = Date.now();
                timeoutId = null;

                callback.apply(this, args);
            }, remaining);
        }
    };
}

export function getQueryParam(name, url = window.location.href) {
    try {
        return new URL(url).searchParams.get(name);
    } catch {
        return null;
    }
}

export function getQueryParams(url = window.location.href) {
    try {
        return Object.fromEntries(new URL(url).searchParams.entries());
    } catch {
        return {};
    }
}

export function updateQueryParam(name, value, options = {}) {
    const {
        replace = false
    } = options;

    try {
        const url = new URL(window.location.href);

        if (value === null || value === undefined || value === "") {
            url.searchParams.delete(name);
        } else {
            url.searchParams.set(name, String(value));
        }

        const method = replace ? "replaceState" : "pushState";

        window.history[method]({}, "", url);

        return true;
    } catch {
        return false;
    }
}

export function getFormData(form, options = {}) {
    if (!form || !(form instanceof HTMLFormElement)) {
        return {};
    }

    const {
        includeEmpty = true
    } = options;

    const formData = new FormData(form);
    const result = {};

    for (const [key, value] of formData.entries()) {
        if (!includeEmpty && value === "") {
            continue;
        }

        if (Object.prototype.hasOwnProperty.call(result, key)) {
            if (!Array.isArray(result[key])) {
                result[key] = [result[key]];
            }

            result[key].push(value);
        } else {
            result[key] = value;
        }
    }

    for (const field of form.querySelectorAll('input[type="checkbox"][name]')) {
        if (field.checked) continue;

        if (!(field.name in result)) {
            result[field.name] = false;
        }
    }

    return result;
}

export function safeJSONParse(value, fallback = null) {
    if (typeof value !== "string" || !value.trim()) {
        return fallback;
    }

    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

export function safeLocalStorageGet(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);

        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}

export function safeLocalStorageSet(key, value) {
    try {
        localStorage.setItem(key, String(value));
        return true;
    } catch {
        return false;
    }
}

export function safeLocalStorageRemove(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch {
        return false;
    }
}

export function safeSessionStorageGet(key, fallback = null) {
    try {
        const value = sessionStorage.getItem(key);

        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}

export function safeSessionStorageSet(key, value) {
    try {
        sessionStorage.setItem(key, String(value));
        return true;
    } catch {
        return false;
    }
}

export function safeSessionStorageRemove(key) {
    try {
        sessionStorage.removeItem(key);
        return true;
    } catch {
        return false;
    }
}

export function readJSONStorage(storage, key, fallback = null) {
    try {
        const rawValue = storage.getItem(key);

        if (rawValue === null) {
            return fallback;
        }

        return JSON.parse(rawValue);
    } catch {
        return fallback;
    }
}

export function writeJSONStorage(storage, key, value) {
    try {
        storage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

export function dispatchAppEvent(name, detail = {}) {
    if (typeof window === "undefined" || typeof CustomEvent === "undefined") {
        return false;
    }

    window.dispatchEvent(new CustomEvent(name, {
        detail
    }));

    return true;
}

export function generateId(prefix = "id") {
    let id;

    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        id = crypto.randomUUID();
    } else {
        id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    return `${prefix}-${id}`;
}

export function copyToClipboard(value) {
    const text = String(value ?? "");

    if (!text) {
        return Promise.resolve(false);
    }

    if (navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text)
            .then(() => true)
            .catch(() => false);
    }

    return Promise.resolve(false);
}

export function redirectTo(url, options = {}) {
    const {
        replace = false
    } = options;

    try {
        const destination = new URL(url, window.location.origin);

        if (
            destination.origin !== window.location.origin &&
            !["https:", "http:"].includes(destination.protocol)
        ) {
            return false;
        }

        if (replace) {
            window.location.replace(destination.href);
        } else {
            window.location.assign(destination.href);
        }

        return true;
    } catch {
        return false;
    }
}

export function getInitials(name, fallback = "SK") {
    const words = String(name ?? "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (!words.length) {
        return fallback;
    }

    return words
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();
}

export function sleep(milliseconds = 0) {
    const duration = Math.max(0, Number(milliseconds) || 0);

    return new Promise(resolve => {
        setTimeout(resolve, duration);
    });
}

export function isPlainObject(value) {
    if (value === null || typeof value !== "object") {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
}

export function omitKeys(object, keys = []) {
    if (!isPlainObject(object)) {
        return {};
    }

    const excluded = new Set(keys);

    return Object.fromEntries(
        Object.entries(object).filter(([key]) => !excluded.has(key))
    );
}

export function pickKeys(object, keys = []) {
    if (!isPlainObject(object)) {
        return {};
    }

    return Object.fromEntries(
        keys
            .filter(key => Object.prototype.hasOwnProperty.call(object, key))
            .map(key => [key, object[key]])
    );
}

export function isOnline() {
    return typeof navigator !== "undefined"
        ? navigator.onLine
        : true;
}

export function scrollToElement(element, options = {}) {
    if (!element?.scrollIntoView) {
        return false;
    }

    element.scrollIntoView({
        behavior: "smooth",
        block: "start",
        ...options
    });

    return true;
}

export default {
    $,
    $$,
    getElementById,
    setText,
    setHTML,
    escapeHTML,
    showElement,
    hideElement,
    toggleElement,
    setLoading,
    createElement,
    clearElement,
    on,
    delegate,
    debounce,
    throttle,
    getQueryParam,
    getQueryParams,
    updateQueryParam,
    getFormData,
    safeJSONParse,
    safeLocalStorageGet,
    safeLocalStorageSet,
    safeLocalStorageRemove,
    safeSessionStorageGet,
    safeSessionStorageSet,
    safeSessionStorageRemove,
    readJSONStorage,
    writeJSONStorage,
    dispatchAppEvent,
    generateId,
    copyToClipboard,
    redirectTo,
    getInitials,
    sleep,
    isPlainObject,
    omitKeys,
    pickKeys,
    isOnline,
    scrollToElement
};