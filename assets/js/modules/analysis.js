
const ANALYTICS_ENDPOINT = "/api/v1/analytics/events";
const MAX_QUEUE_SIZE = 50;

let eventQueue = [];
let consentGranted = false;
let apiClient = null;
let flushInProgress = false;

function createSessionId() {
    if (globalThis.crypto?.randomUUID) {
        return globalThis.crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);
    globalThis.crypto?.getRandomValues?.(bytes);

    return Array.from(bytes, byte =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

let sessionId = createSessionId();

function safeEventName(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, "_")
        .slice(0, 80);
}

function createEvent(name, metadata = {}) {
    const safeMetadata = {};

    const allowedKeys = [
        "interaction",
        "category",
        "destinationHost",
        "deviceCategory"
    ];

    for (const key of allowedKeys) {
        const value = metadata[key];

        if (
            typeof value === "string" &&
            value.length <= 100
        ) {
            safeMetadata[key] = value;
        }
    }

    return {
        event: safeEventName(name),
        sessionId,
        timestamp: new Date().toISOString(),
        path: location.pathname,
        title: document.title.slice(0, 150),
        viewport: {
            width: Math.max(0, Math.min(innerWidth, 10000)),
            height: Math.max(0, Math.min(innerHeight, 10000))
        },
        metadata: safeMetadata
    };
}

export function configureAnalytics({
    api,
    consent = false
} = {}) {
    apiClient = api || null;
    consentGranted = consent === true;

    if (!consentGranted) eventQueue = [];

    return {
        enabled: consentGranted,
        configured: Boolean(apiClient?.post)
    };
}

export function setAnalyticsConsent(granted) {
    consentGranted = granted === true;

    if (!consentGranted) {
        eventQueue = [];
    }

    return consentGranted;
}

export function trackEvent(name, metadata = {}) {
    if (!consentGranted) return false;

    const eventName = safeEventName(name);
    if (!eventName) return false;

    if (eventQueue.length >= MAX_QUEUE_SIZE) {
        eventQueue.shift();
    }

    eventQueue.push(createEvent(eventName, metadata));
    return true;
}

export async function flushAnalytics() {
    if (!consentGranted || !apiClient?.post || flushInProgress) {
        return false;
    }

    if (!eventQueue.length) return true;

    flushInProgress = true;
    const batch = eventQueue.slice();

    try {
        await apiClient.post(ANALYTICS_ENDPOINT, {
            events: batch
        });

        eventQueue.splice(0, batch.length);
        return true;
    } finally {
        flushInProgress = false;
    }
}

export function getAnalyticsQueueSize() {
    return eventQueue.length;
}

export function clearAnalyticsQueue() {
    eventQueue = [];
}

export { ANALYTICS_ENDPOINT };
