const MESSAGES_ENDPOINT = "/messages";

export async function getMessages(api, conversationId, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    if (!conversationId) return api.get(MESSAGES_ENDPOINT);
    const query = new URLSearchParams();
    if (options.limit) query.set("limit", String(options.limit));
    if (options.cursor) query.set("cursor", String(options.cursor));
    return api.get(`${MESSAGES_ENDPOINT}/${encodeURIComponent(conversationId)}/messages${query.size ? `?${query}` : ""}`);
}

export async function createConversation(api, payload, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    const normalized = normalizeOutgoingMessage(payload);
    const subject = String(payload?.subject || "").trim();
    if (!subject) throw new Error("A conversation subject is required.");
    return api.post(MESSAGES_ENDPOINT, { subject, message: normalized.message }, options);
}

export async function sendMessage(api, conversationId, message, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");
    if (!conversationId) throw new Error("A conversation is required.");
    const payload = normalizeOutgoingMessage(message);
    if (!payload.message) throw new Error("Enter a message before sending.");
    return api.post(`${MESSAGES_ENDPOINT}/${encodeURIComponent(conversationId)}/messages`, { message: payload.message }, options);
}

export function normalizeOutgoingMessage(message = {}) {
    return { message: String(message.message || message.body || "").trim() };
}

export function normalizeMessage(record = {}) {
    return {
        id: record.messageId || record.id || "",
        conversationId: record.conversationId || "",
        message: record.body || record.message || "",
        senderType: record.senderType || (record.senderUid ? "customer" : "unknown"),
        senderUid: record.senderUid || "",
        createdAt: record.createdAt || null,
        read: Boolean(record.read || record.readAt || record.readBy),
        attachments: Array.isArray(record.attachments) ? record.attachments : []
    };
}

export function renderMessageText(element, message) {
    if (element) element.textContent = String(message || "");
}

export function sortMessagesChronologically(messages = []) {
    return [...messages].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
}

export { MESSAGES_ENDPOINT };
