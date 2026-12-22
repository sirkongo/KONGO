/* =========================================================
   SIR KONG RIDES — JS
   File: assets/js/pages/notifications.js
   ========================================================= */

import notificationsApi, {
  getNotificationList,
  isNotificationRead
} from "../notifications.js";

export default async function initNotifications() {
  const $ = selector => document.querySelector(selector);
  const list = $("[data-notification-list]") || $("[data-notifications-list]");
  const loading = $("[data-notification-loading]");
  const empty = $("[data-notification-empty]");
  const errorBox = $("[data-notification-error]");
  const category = $("[data-notification-category-filter]");
  const readFilter = $("[data-notification-read-filter]");
  let items = [];
  let page = 1;
  const pageSize = 15;

  function showError(message) {
    if (!errorBox) return;
    errorBox.hidden = false;
    const p = errorBox.querySelector("p");
    if (p) p.textContent = message || "Notifications could not be loaded.";
  }

  function updateUnreadCount() {
    const unread = items.filter(item => !isNotificationRead(item)).length;
    const badge = $("[data-unread-count]");
    if (badge) badge.textContent = `${unread} unread`;
    document.querySelectorAll("[data-notification-count]").forEach(el => {
      el.textContent = String(unread);
      el.hidden = unread === 0;
    });
    const markAll = $("[data-mark-all-notifications-read]");
    if (markAll) markAll.disabled = unread === 0;
  }

  function render() {
    if (!list) return;
    list.querySelectorAll("[data-generated-notification]").forEach(el => el.remove());
    const selectedCategory = category?.value || "";
    const selectedRead = readFilter?.value || "";
    const filtered = items.filter(item => {
      const rawType = String(item.type || item.category || "general").toLowerCase();
      const relatedType = String(item.relatedEntity?.type || item.related_entity?.type || "").toLowerCase();
      const normalizedType = rawType === "verification"
        ? (relatedType === "driving_verification" ? "driving" : "identity")
        : rawType;
      const read = isNotificationRead(item);
      return (!selectedCategory || normalizedType === selectedCategory) &&
        (!selectedRead || (selectedRead === "read" ? read : !read));
    });
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(Math.max(1, page), pages);
    const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
    if (loading) loading.hidden = true;
    if (empty) empty.hidden = filtered.length > 0;
    if (errorBox) errorBox.hidden = true;

    visible.forEach(item => {
      const id = item.notificationId || item.notification_id || item.id || "";
      const card = document.createElement("article");
      card.className = "notification-item";
      card.dataset.generatedNotification = "true";
      card.dataset.notificationId = id;
      card.classList.toggle("is-read", isNotificationRead(item));
      const heading = document.createElement("h3");
      heading.textContent = item.title || "Account update";
      const message = document.createElement("p");
      message.textContent = item.message || item.body || item.description || "";
      const meta = document.createElement("small");
      const rawDate = item.createdAt || item.created_at || item.timestamp;
      let dateText = "";
      if (rawDate) {
        const date = typeof rawDate === "number" ? new Date(rawDate < 1e12 ? rawDate * 1000 : rawDate) : new Date(rawDate);
        if (!Number.isNaN(date.getTime())) dateText = date.toLocaleString();
      }
      meta.textContent = [item.type || item.category || "General", dateText,
        isNotificationRead(item) ? "Read" : "Unread"].filter(Boolean).join(" · ");
      card.append(heading, message, meta);
      if (!isNotificationRead(item) && id) {
        const mark = document.createElement("button");
        mark.type = "button";
        mark.textContent = "Mark as read";
        mark.dataset.markNotificationRead = "true";
        mark.addEventListener("click", async () => {
          mark.disabled = true;
          try {
            await notificationsApi.markRead(id);
            item.read = true;
            item.isRead = true;
            render();
            updateUnreadCount();
          } catch (error) {
            mark.disabled = false;
            showError(error.message);
          }
        });
        card.appendChild(mark);
      }
      list.appendChild(card);
    });

    const count = $("[data-notification-result-count]");
    if (count) count.textContent = `${filtered.length} notification${filtered.length === 1 ? "" : "s"}`;
    const pagination = $("[data-notification-pagination]");
    if (pagination) pagination.hidden = filtered.length <= pageSize;
    const previous = $("[data-notification-previous]");
    const next = $("[data-notification-next]");
    if (previous) previous.disabled = page <= 1;
    if (next) next.disabled = page >= pages;
    const status = $("[data-notification-page-status]");
    if (status) status.textContent = `Page ${page} of ${pages}`;
  }

  async function load() {
    if (loading) loading.hidden = false;
    if (errorBox) errorBox.hidden = true;
    try {
      const response = await notificationsApi.list({ limit: 100 });
      items = getNotificationList(response).map(item => ({
        ...item,
        notificationId: item.notificationId || item.notification_id || item.id
      }));
      page = 1;
      updateUnreadCount();
      render();
    } catch (error) {
      if (loading) loading.hidden = true;
      showError(error.message);
    }
  }

  $("[data-mark-all-notifications-read]")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await notificationsApi.markAllRead();
      items.forEach(item => { item.read = true; item.isRead = true; item.status = "read"; });
      updateUnreadCount();
      render();
    } catch (error) {
      showError(error.message);
      updateUnreadCount();
    }
  });
  $("[data-clear-notification-filters]")?.addEventListener("click", () => {
    if (category) category.value = "";
    if (readFilter) readFilter.value = "";
    page = 1;
    render();
  });
  category?.addEventListener("change", () => { page = 1; render(); });
  readFilter?.addEventListener("change", () => { page = 1; render(); });
  $("[data-notification-previous]")?.addEventListener("click", () => { page -= 1; render(); });
  $("[data-notification-next]")?.addEventListener("click", () => { page += 1; render(); });
  $("[data-retry-notifications]")?.addEventListener("click", load);

  await load();
  return { refresh: load };
}
