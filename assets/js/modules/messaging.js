
const MESSAGES_ENDPOINT = "/customer/messages";

export async function getMessages(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(MESSAGES_ENDPOINT, options);
    return response?.data ?? response;
}

export async function sendMessage(api, message, options = {}) {
    if (!api?.post) throw new Error("API client is unavailable.");

    const payload = normalizeOutgoingMessage(message);

    if (!payload.message) {
        throw new Error("Enter a message before sending.");
    }

    return api.post(MESSAGES_ENDPOINT, payload, options);
}

export function normalizeOutgoingMessage(message = {}) {
    return {
        conversationId: message.conversationId || undefined,
        bookingReference: message.bookingReference || undefined,
        message: String(message.message || "").trim(),
        attachmentIds: Array.isArray(message.attachmentIds)
            ? message.attachmentIds.filter(
                value => typeof value === "string" && value.length <= 200
            )
            : []
    };
}

export function normalizeMessage(record = {}) {
    return {
        id: record.id || record.messageId || "",
        conversationId: record.conversationId || "",
        message: typeof record.message === "string"
            ? record.message
            : "",
        senderType: record.senderType || "unknown",
        createdAt: record.createdAt || null,
        read: record.read === true,
        attachments: Array.isArray(record.attachments)
            ? record.attachments
            : []
    };
}

export function renderMessageText(element, message) {
    if (!element) return;

    // Use textContent to prevent message content being interpreted as HTML.
    element.textContent = String(message || "");
}

export function sortMessagesChronologically(messages = []) {
    return [...messages].sort((a, b) => {
        const first = new Date(a.createdAt || 0).getTime();
        const second = new Date(b.createdAt || 0).getTime();

        return first - second;
    });
}
