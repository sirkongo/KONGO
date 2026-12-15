const SUPPORT_ENDPOINT = "/support";

export async function getSupportTickets(api, options = {}) {
    if (!api?.get) throw new Error("The support API client is unavailable.");
    const query = new URLSearchParams();
    if (options.limit) query.set("limit", String(options.limit));
    const response = await api.get(`${SUPPORT_ENDPOINT}${query.size ? `?${query}` : ""}`);
    return Array.isArray(response) ? response : response?.tickets || response?.items || [];
}

export async function createSupportTicket(api, ticket, options = {}) {
    if (!api?.post) throw new Error("The support API client is unavailable.");
    const result = validateSupportTicket(ticket);
    if (!result.valid) {
        const error = new Error("Please correct the support ticket details.");
        error.validation = result;
        throw error;
    }
    return api.post(SUPPORT_ENDPOINT, result.data, options);
}

export async function replyToSupportTicket(api, ticketId, message, options = {}) {
    if (!api?.post) throw new Error("The support API client is unavailable.");
    const body = String(message || "").trim();
    if (!ticketId || !body || body.length > 5000) throw new Error("A ticket and a message of up to 5000 characters are required.");
    return api.post(`${SUPPORT_ENDPOINT}/${encodeURIComponent(ticketId)}/replies`, { message: body }, options);
}

export async function getSupportTicket(api, ticketId, options = {}) {
    if (!api?.get) throw new Error("The support API client is unavailable.");
    if (!ticketId) throw new Error("A ticket ID is required.");
    return api.get(`${SUPPORT_ENDPOINT}/${encodeURIComponent(ticketId)}`, options);
}

export function validateSupportTicket(ticket = {}) {
    const errors = {};
    const subject = String(ticket.subject || "").trim();
    const message = String(ticket.message || "").trim();
    const category = String(ticket.category || "general").trim();
    if (!subject || subject.length > 160) errors.subject = "Subject is required and must not exceed 160 characters.";
    if (!category || category.length > 80) errors.category = "Select a valid support category.";
    if (!message || message.length > 5000) errors.message = "Message is required and must not exceed 5000 characters.";
    return { valid: Object.keys(errors).length === 0, errors, data: { subject, category, message } };
}

export function normalizeSupportTicket(ticket = {}) {
    return {
        id: ticket.ticketId || ticket.id || "",
        subject: ticket.subject || "",
        message: ticket.message || "",
        category: ticket.category || "general",
        status: ticket.status || "unknown",
        createdAt: ticket.createdAt || null,
        updatedAt: ticket.updatedAt || null
    };
}

export function getSupportTicketStatus(ticket) {
    const status = String(ticket?.status || "unknown").trim().toLowerCase();
    const labels = { open: "Open", pending: "Pending", in_progress: "In progress", resolved: "Resolved", closed: "Closed" };
    return labels[status] || "Status unavailable";
}

export { SUPPORT_ENDPOINT };
