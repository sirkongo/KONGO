
/* =========================================================
   SIR KONG RIDES — JS
   notifications.js
   ========================================================= */

export default async function initNotifications({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const list = $('[data-notification-list]');
    const loading = $('[data-notification-loading]');
    const empty = $('[data-notification-empty]');
    const errorBox = $('[data-notification-error]');
    const category = $('[data-notification-category-filter]');
    const readFilter = $('[data-notification-read-filter]');

    let notifications = [];
    let page = 1;
    const pageSize = 15;

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const response = await api[method](path, body);
        if (response?.success === false) throw new Error(response.message || 'Notification request failed.');
        return response?.data ?? response ?? {};
    };

    function render() {
        if (!list) return;
        list.querySelectorAll('[data-generated-notification]').forEach((el) => el.remove());

        const selectedCategory = category?.value || '';
        const selectedRead = readFilter?.value || '';

        const filtered = notifications.filter((item) => {
            const rawType = String(item.type || item.category || 'general').toLowerCase();
            const normalizedType = rawType === 'verification'
                ? (item.relatedEntity?.type === 'driving_verification' ? 'driving' : 'identity')
                : rawType;
            const categoryMatch = !selectedCategory || normalizedType === selectedCategory;
            const isRead = Boolean(item.read === true);
            const readMatch = !selectedRead ||
                (selectedRead === 'read' && isRead) ||
                (selectedRead === 'unread' && !isRead);
            return categoryMatch && readMatch;
        });

        const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
        page = Math.min(page, pages);
        const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

        if (loading) loading.hidden = true;
        if (empty) empty.hidden = filtered.length > 0;
        if (errorBox) errorBox.hidden = true;

        visible.forEach((item) => {
            const card = document.createElement('article');
            card.className = 'notification-item';
            card.dataset.generatedNotification = 'true';

            const heading = document.createElement('h3');
            heading.textContent = item.title || 'Account update';

            const message = document.createElement('p');
            message.textContent = item.message || item.body || '';

            const meta = document.createElement('small');
            meta.textContent = [
                item.type || item.category || 'General',
                item.createdAt ? new Date(item.createdAt).toLocaleString() : '',
                item.read === true ? 'Read' : 'Unread'
            ].filter(Boolean).join(' · ');

            card.append(heading, message, meta);

            if (!(item.read === true)) {
                const mark = document.createElement('button');
                mark.type = 'button';
                mark.textContent = 'Mark as read';
                mark.addEventListener('click', async () => {
                    try {
                        const notificationId = item.notificationId || item.id;
                        if (!notificationId) throw new Error("Notification ID is missing.");
                        await request('patch', `/notifications/${encodeURIComponent(notificationId)}/read`, {});
                        item.read = true;
                        render();
                        updateUnreadCount();
                    } catch (err) {
                        showError(err.message);
                    }
                });
                card.append(mark);
            }

            list.append(card);
        });

        const count = $('[data-notification-result-count]');
        if (count) count.textContent = `${filtered.length} notification${filtered.length === 1 ? '' : 's'}`;

        const pagination = $('[data-notification-pagination]');
        if (pagination) pagination.hidden = filtered.length <= pageSize;
        const previous = $('[data-notification-previous]');
        const next = $('[data-notification-next]');
        if (previous) previous.disabled = page <= 1;
        if (next) next.disabled = page >= pages;
        const pageStatus = $('[data-notification-page-status]');
        if (pageStatus) pageStatus.textContent = `Page ${page} of ${pages}`;
    }

    function updateUnreadCount() {
        const unread = notifications.filter((item) =>
            !(item.read === true)
        ).length;
        const badge = $('[data-unread-count]');
        if (badge) badge.textContent = `${unread} unread`;
        const markAll = $('[data-mark-all-notifications-read]');
        if (markAll) markAll.disabled = unread === 0;
    }

    function showError(message) {
        if (errorBox) {
            errorBox.hidden = false;
            const p = errorBox.querySelector('p');
            if (p) p.textContent = message;
        }
    }

    async function load() {
        if (loading) loading.hidden = false;
        if (errorBox) errorBox.hidden = true;

        try {
            const result = await request('get', '/notifications?limit=100');
            const payload = result?.data ?? result;
            notifications = Array.isArray(payload)
                ? payload
                : Array.isArray(payload?.notifications)
                    ? payload.notifications
                    : Array.isArray(payload?.items)
                        ? payload.items
                        : [];
            notifications = notifications.map(item => ({
                ...item,
                notificationId: item.notificationId || item.id,
                read: item.read === true || item.isRead === true || item.status === "read"
            }));
            page = 1;
            updateUnreadCount();
            render();
        } catch (error) {
            if (loading) loading.hidden = true;
            showError(error.message);
        }
    }

    $('[data-mark-all-notifications-read]')?.addEventListener('click', async () => {
        try {
            await request('post', '/notifications/read-all', {});
            notifications.forEach((item) => { item.read = true; });
            updateUnreadCount();
            render();
        } catch (error) {
            showError(error.message);
        }
    });

    $('[data-clear-notification-filters]')?.addEventListener('click', () => {
        if (category) category.value = '';
        if (readFilter) readFilter.value = '';
        page = 1;
        render();
    });

    category?.addEventListener('change', () => { page = 1; render(); });
    readFilter?.addEventListener('change', () => { page = 1; render(); });
    $('[data-notification-previous]')?.addEventListener('click', () => { page--; render(); });
    $('[data-notification-next]')?.addEventListener('click', () => { page++; render(); });
    $('[data-retry-notifications]')?.addEventListener('click', load);

    await load();
    return { refresh: load };
}
