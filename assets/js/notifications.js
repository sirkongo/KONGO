/* =========================================================
   SIR KONG RIDES
   File: assets/js/notifications.js
   Purpose: Customer notification API integration
   ========================================================= */

import api from "./api.js";

const NOTIFICATIONS_PATH = "/notifications";

// api.js already removes the outer { data } envelope. This helper also
// accepts older/direct response shapes without assuming one fixed wrapper.
function unwrap(value) {
  let current = value;
  for (let i = 0; i < 4; i += 1) {
    if (!current || typeof current !== "object" || Array.isArray(current)) break;
    if (Object.prototype.hasOwnProperty.call(current, "data")) {
      current = current.data;
      continue;
    }
    break;
  }
  return current;
}

export function getNotificationList(response) {
  const value = unwrap(response);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.notifications)) return value.notifications;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.records)) return value.records;
  return [];
}

export function isNotificationRead(item) {
  return item?.read === true || item?.isRead === true ||
    item?.status === "read" || item?.readAt != null || item?.read_at != null;
}

export function getUnreadCount(items) {
  return items.filter(item => !isNotificationRead(item)).length;
}

function countFromResponse(response) {
  const value = unwrap(response);
  const candidates = [value?.count, value?.unreadCount, value?.unread_count,
    value?.totalUnread, value?.total_unread];
  for (const candidate of candidates) {
    const count = Number(candidate);
    if (Number.isFinite(count) && count >= 0) return count;
  }
  return null;
}

function updateUnreadBadges(count) {
  document.querySelectorAll("[data-notification-count], [data-unread-count]")
    .forEach(element => {
      element.textContent = String(count);
      element.hidden = count === 0;
      element.setAttribute("aria-label", `${count} unread notifications`);
    });
  document.querySelectorAll("[data-notification-indicator]")
    .forEach(element => { element.hidden = count === 0; });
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
    const id = notification.id || notification.notificationId || notification.notification_id || "";
    const item = document.createElement("article");
    item.className = "notification-item";
    item.dataset.notificationId = id;
    const title = document.createElement("h3");
    title.textContent = notification.title || "Notification";
    const message = document.createElement("p");
    message.textContent = notification.message || notification.body || notification.description || "";
    const date = document.createElement("time");
    const timestamp = notification.createdAt || notification.created_at || notification.timestamp;
    if (timestamp) {
      const parsed = typeof timestamp === "number" ? new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp) : new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) {
        date.dateTime = parsed.toISOString();
        date.textContent = parsed.toLocaleString();
      }
    }
    item.append(title, message, date);
    const read = isNotificationRead(notification);
    item.classList.toggle("is-read", read);
    if (!read && id) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Mark as read";
      button.dataset.markNotificationRead = "true";
      button.dataset.notificationId = id;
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

    const listResponse = await api.get(`${NOTIFICATIONS_PATH}${query ? `?${query}` : ""}`);
    const items = getNotificationList(listResponse);
    let unreadCount = countFromResponse(listResponse);

    // The count endpoint is supplementary: its failure must never prevent
    // the actual notification list from being displayed.
    try {
      const unreadResponse = await api.get(`${NOTIFICATIONS_PATH}/unread-count`);
      const endpointCount = countFromResponse(unreadResponse);
      if (endpointCount !== null) unreadCount = endpointCount;
    } catch {
      // Fall back to the records returned by the list endpoint.
    }
    if (unreadCount === null) unreadCount = getUnreadCount(items);

    const raw = unwrap(listResponse);
    return {
      ...(raw && !Array.isArray(raw) && typeof raw === "object" ? raw : {}),
      notifications: items,
      unreadCount
    };
  },

  async markRead(notificationId) {
    if (!notificationId) throw new Error("A notification ID is required.");
    return api.patch(`${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}/read`, {});
  },

  async markAllRead() {
    return api.post(`${NOTIFICATIONS_PATH}/read-all`, {});
  },

  async remove(notificationId) {
    if (!notificationId) throw new Error("A notification ID is required.");
    return api.delete(`${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}`);
  },

  async initialize() {
    const container = document.querySelector("[data-notifications-list], [data-notification-list]");
    const response = await this.list();
    const items = getNotificationList(response);
    renderNotifications(items, container);
    updateUnreadBadges(Number(response.unreadCount) || getUnreadCount(items));

    if (container && container.dataset.actionsInitialized !== "true") {
      container.dataset.actionsInitialized = "true";
      container.addEventListener("click", async event => {
        const button = event.target.closest("[data-mark-notification-read]");
        if (!button) return;
        const id = button.dataset.notificationId;
        if (!id) return;
        button.disabled = true;
        try {
          await this.markRead(id);
          button.closest(".notification-item")?.classList.add("is-read");
          button.remove();
          const badge = document.querySelector("[data-notification-count], [data-unread-count]");
          const next = Math.max(0, Number(badge?.textContent || 0) - 1);
          updateUnreadBadges(next);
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
