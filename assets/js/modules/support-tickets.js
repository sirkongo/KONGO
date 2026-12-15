
/* =========================================================
   SIR KONG RIDES — JS
   support-tickets.js
   ========================================================= */

const SUPPORT_ENDPOINT = "/customer/support/tickets";

export async function getSupportTickets(api, options = {}) {
    if (!api?.get) {
        throw new Error("The support API client is unavailable.");
    }

    const response = await api.get(SUPPORT_ENDPOINT, options);
    const data = response?.data ?? response;

    return Array.isArray(data)
        ? data
        : Array.isArray(data?.tickets)
            ? data.tickets
            : [];
}

export async function createSupportTicket(
    api,
    ticket,
    options = {}
) {
    if (!api?.post) {
        throw new Error("The support API client is unavailable.");
    }

    const payload = validateSupportTicket(ticket);

    if (!payload.valid) {
        const error = new Error("Please correct the support ticket details.");
        error.validation = payload;
        throw error;
    }

    return api.post(
        SUPPORT_ENDPOINT,
        payload.data,
        options
    );
}

export function validateSupportTicket(ticket = {}) {
    const errors = {};

    const subject = String(ticket.subject || "").trim();
    const message = String(ticket.message || "").trim();

    if (!subject) {
        errors.subject = "Enter a subject.";
    } else if (subject.length > 150) {
        errors.subject = "Subject must not exceed 150 characters.";
    }

    if (!message) {
        errors.message = "Describe the issue.";
    } else if (message.length < 10) {
        errors.message = "Please provide more detail.";
    } else if (message.length > 5000) {
        errors.message = "Message must not exceed 5,000 characters.";
    }

    const allowedPriorities = ["low", "normal", "high"];

    const priority = allowedPriorities.includes(ticket.priority)
        ? ticket.priority
        : "normal";

    const data = {
        subject,
        message,
        category: String(ticket.category || "general").slice(0, 80),
        priority,
        bookingReference: ticket.bookingReference
            ? String(ticket.bookingReference).slice(0, 120)
            : undefined
    };

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        data
    };
}

export function normalizeSupportTicket(ticket = {}) {
    return {
        id: ticket.id || ticket.ticketId || "",
        subject: ticket.subject || "",
        message: ticket.message || "",
        category: ticket.category || "general",
        priority: ticket.priority || "normal",
        status: ticket.status || "unknown",
        createdAt: ticket.createdAt || null,
        updatedAt: ticket.updatedAt || null,
        bookingReference: ticket.bookingReference || ""
    };
}

export function getSupportTicketStatus(ticket) {
    const status = String(ticket?.status || "unknown")
        .trim()
        .toLowerCase();

    const labels = {
        open: "Open",
        pending: "Pending",
        in_progress: "In progress",
        resolved: "Resolved",
        closed: "Closed"
    };

    return labels[status] || "Status unavailable";
}

export { SUPPORT_ENDPOINT };
