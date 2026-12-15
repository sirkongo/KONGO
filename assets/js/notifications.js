
/* =========================================================
   SIR KONG RIDES
   File: assets/js/notifications.js
   Purpose: Customer notification API integration
   ========================================================= */

import api from "./api.js";

const NOTIFICATIONS_PATH = "/notifications";

function getNotificationList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.notifications)) return response.notifications;
  if (Array.isArray(response?.items)) return response.items;
  return [];
}

function getUnreadCount(items) {
  return items.filter(item =>
    item.read !== true &&
    item.isRead !== true &&
    item.status !== "read"
  ).length;
}

function updateUnreadBadges(count) {
  document.querySelectorAll(
    "[data-notification-count], [data-unread-count]"
  ).forEach(element => {
    element.textContent = String(count);
    element.hidden = count === 0;
    element.setAttribute("aria-label", `${count} unread notifications`);
  });

  document.querySelectorAll("[data-notification-indicator]").forEach(element => {
    element.hidden = count === 0;
  });
}

function renderNotifications(items, container) {
  if (!container) return;

  container.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "You don't have any notifications yet.";
    container.appendChild(empty);
    return;
  }

  items.forEach(notification => {
    const item = document.createElement("article");
    item.className = "notification-item";
    item.dataset.notificationId = notification.id || notification.notificationId || "";

    const title = document.createElement("h3");
    title.textContent = notification.title || "Notification";

    const message = document.createElement("p");
    message.textContent = notification.message || notification.body || "";

    const date = document.createElement("time");
    const timestamp = notification.createdAt || notification.created_at;

    if (timestamp) {
      const parsedDate = new Date(timestamp);

      if (!Number.isNaN(parsedDate.getTime())) {
        date.dateTime = parsedDate.toISOString();
        date.textContent = parsedDate.toLocaleString();
      }
    }

    item.append(title, message, date);

    const isRead =
      notification.read === true ||
      notification.isRead === true ||
      notification.status === "read";

    item.classList.toggle("is-read", isRead);

    if (!isRead) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Mark as read";
      button.dataset.markNotificationRead = "true";
      button.dataset.notificationId =
        notification.id || notification.notificationId || "";

      item.appendChild(button);
    }

    container.appendChild(item);
  });
}

export const notifications = {
  async list(options = {}) {
    const params = new URLSearchParams();

    if (options.page) params.set("page", String(options.page));
    if (options.limit) params.set("limit", String(options.limit));
    if (options.cursor) params.set("cursor", String(options.cursor));

    const query = params.toString();
    const [list, unread] = await Promise.all([
      api.get(`${NOTIFICATIONS_PATH}${query ? `?${query}` : ""}`),
      api.get(`${NOTIFICATIONS_PATH}/unread-count`)
    ]);
    const data = list && typeof list === "object" ? list : { notifications: getNotificationList(list) };
    return { ...data, unreadCount: Number(unread?.count) || 0 };
  },

  async markRead(notificationId) {
    if (!notificationId) {
      throw new Error("A notification ID is required.");
    }

    return api.patch(
      `${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}/read`,
      {}
    );
  },

  async markAllRead() {
    return api.post(`${NOTIFICATIONS_PATH}/read-all`, {});
  },

  async remove(notificationId) {
    if (!notificationId) {
      throw new Error("A notification ID is required.");
    }

    return api.delete(
      `${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}`
    );
  },

  async initialize() {
    const container = document.querySelector(
      "[data-notifications-list]"
    );

    const response = await this.list();
    const items = getNotificationList(response);

    renderNotifications(items, container);
    updateUnreadBadges(getUnreadCount(items));

    if (container && container.dataset.actionsInitialized !== "true") {
      container.dataset.actionsInitialized = "true";

      container.addEventListener("click", async event => {
        const button = event.target.closest(
          "[data-mark-notification-read]"
        );

        if (!button) return;

        const id = button.dataset.notificationId;
        if (!id) return;

        button.disabled = true;

        try {
          await this.markRead(id);
          button.closest(".notification-item")?.classList.add("is-read");
          button.remove();
          updateUnreadBadges(
            Math.max(0, Number(
              document.querySelector("[data-notification-count]")?.textContent || 0
            ) - 1)
          );
        } catch (error) {
          button.disabled = false;
          console.error("Unable to mark notification as read:", error);
        }
      });
    }

    return items;
  }
};

export default notifications;
