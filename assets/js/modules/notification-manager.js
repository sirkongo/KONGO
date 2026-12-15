const NOTIFICATIONS_ENDPOINT = "/notifications";

export async function getNotifications(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");
    const query = new URLSearchParams();
    if (options.unreadOnly) query.set("unreadOnly", "true");
    if (options.limit) query.set("limit", String(options.limit));
    if (options.cursor) query.set("cursor", String(options.cursor));
    const response = await api.get(`${NOTIFICATIONS_ENDPOINT}${query.size ? `?${query}` : ""}`);
    return Array.isArray(response) ? response : response?.notifications || response?.items || [];
}

export function normalizeNotification(notification = {}) {
    return {
        id: notification.notificationId || notification.id || "",
        title: notification.title || "Notification",
        message: notification.message || "",
        category: notification.type || notification.category || "general",
        createdAt: notification.createdAt || null,
        read: notification.read === true,
        relatedEntity: notification.relatedEntity || null
    };
}

export function getUnreadNotificationCount(notifications = []) {
    return notifications.filter(item => item?.read !== true).length;
}

export function filterNotifications(notifications = [], category = "all") {
    if (category === "all") return [...notifications];
    return notifications.filter(item => (item.type || item.category) === category);
}

export async function markNotificationRead(api, notificationId, handlers = {}) {
    if (!notificationId) throw new Error("A notification ID is required.");
    if (api?.patch) return api.patch(`${NOTIFICATIONS_ENDPOINT}/${encodeURIComponent(notificationId)}/read`, {});
    if (typeof handlers.markRead === "function") return handlers.markRead(notificationId);
    throw new Error("The notification API client is unavailable.");
}

export async function markAllNotificationsRead(api, handlers = {}) {
    if (api?.post) return api.post(`${NOTIFICATIONS_ENDPOINT}/read-all`, {});
    if (typeof handlers.markAllRead === "function") return handlers.markAllRead();
    throw new Error("The notification API client is unavailable.");
}

export async function deleteNotification(api, notificationId, handlers = {}) {
    if (!notificationId) throw new Error("A notification ID is required.");
    if (api?.delete) return api.delete(`${NOTIFICATIONS_ENDPOINT}/${encodeURIComponent(notificationId)}`);
    if (typeof handlers.delete === "function") return handlers.delete(notificationId);
    throw new Error("The notification API client is unavailable.");
}

export { NOTIFICATIONS_ENDPOINT };
