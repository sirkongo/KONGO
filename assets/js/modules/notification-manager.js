
const NOTIFICATIONS_ENDPOINT = "/customer/notifications";

export async function getNotifications(api, options = {}) {
    if (!api?.get) throw new Error("API client is unavailable.");

    const response = await api.get(NOTIFICATIONS_ENDPOINT, options);
    const data = response?.data ?? response;

    return Array.isArray(data)
        ? data
        : Array.isArray(data?.notifications)
            ? data.notifications
            : [];
}

export function normalizeNotification(notification = {}) {
    return {
        id: notification.id || notification.notificationId || "",
        title: notification.title || "Notification",
        message: notification.message || "",
        category: notification.category || "general",
        createdAt: notification.createdAt || null,
        read: notification.read === true,
        relatedUrl: notification.relatedUrl || "",
        relatedId: notification.relatedId || ""
    };
}

export function getUnreadNotificationCount(notifications = []) {
    return notifications.filter(item => item?.read !== true).length;
}

export function filterNotifications(notifications = [], category = "all") {
    if (category === "all") return [...notifications];

    return notifications.filter(
        item => item.category === category
    );
}

export async function markNotificationRead(id, handlers = {}) {
    if (!id) throw new Error("A notification ID is required.");

    if (typeof handlers.markRead !== "function") {
        throw new Error("Mark-as-read is not configured by the backend.");
    }

    return handlers.markRead(id);
}

export async function markAllNotificationsRead(handlers = {}) {
    if (typeof handlers.markAllRead !== "function") {
        throw new Error("Mark-all-as-read is not configured by the backend.");
    }

    return handlers.markAllRead();
}

export async function deleteNotification(id, handlers = {}) {
    if (!id) throw new Error("A notification ID is required.");

    if (typeof handlers.delete !== "function") {
        throw new Error("Notification deletion is not configured by the backend.");
    }

    return handlers.delete(id);
}

export { NOTIFICATIONS_ENDPOINT };
