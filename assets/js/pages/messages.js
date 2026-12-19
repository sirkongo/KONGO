
/* =========================================================
   SIR KONG RIDES — JS
   messages.js

   CUSTOMER MESSAGES + SUPPORT INBOX

   Direct messages:
   GET  /messages
   GET  /messages/:conversationId/messages
   POST /messages/:conversationId/messages

   Support tickets:
   GET  /support
   GET  /support/:ticketId
   POST /support/:ticketId/replies

   Both systems are displayed in one customer inbox.
   ========================================================= */

export default async function initMessages({ api, auth } = {}) {
    const $ = (selector, parent = document) =>
        parent.querySelector(selector);

    const conversationList = $('[data-conversation-list]');
    const messagesContainer = $('[data-conversation-messages]');
    const form = $('[data-message-form]');
    const search = $('[data-conversation-search]');
    const textarea = $('[data-message-content]');
    const attachment = $('[data-message-attachment]');
    const sendButton = $('[data-send-message]');

    const previousButton = $('[data-conversation-previous]');
    const nextButton = $('[data-conversation-next]');
    const pageStatus = $('[data-conversation-page-status]');
    const pagination = $('[data-conversation-pagination]');

    const PAGE_SIZE = 8;

    let conversations = [];
    let activeConversationId = null;
    let activeConversationType = null;
    let activeMessages = [];
    let activeConversation = null;

    let currentPage = 1;
    let isLoading = false;
    let requestVersion = 0;

    /* =====================================================
       1. API REQUEST HANDLER
       ===================================================== */

    const request = async (method, path, body) => {
        if (!api || typeof api[method] !== 'function') {
            throw new Error('The API client is unavailable.');
        }

        const response = await api[method](path, body);

        if (response?.success === false) {
            throw new Error(
                response.message || 'Messaging request failed.'
            );
        }

        return response?.data ?? response ?? {};
    };

    /* =====================================================
       2. GENERAL HELPERS
       ===================================================== */

    const currentUid =
        auth?.user?.uid ||
        auth?.user?.id ||
        auth?.uid ||
        '';

    function getId(item) {
        return (
            item?.conversationId ||
            item?.ticketId ||
            item?.id ||
            ''
        );
    }

    function formatDate(value) {
        if (!value) return '';

        let date;

        if (typeof value === 'number') {
            date = new Date(
                value < 1000000000000 ? value * 1000 : value
            );
        } else {
            date = new Date(value);
        }

        if (Number.isNaN(date.getTime())) return '';

        return date.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function normalizeArray(result, keys = []) {
        if (Array.isArray(result)) return result;

        for (const key of keys) {
            if (Array.isArray(result?.[key])) {
                return result[key];
            }
        }

        return [];
    }

    function normalizeObjectMessages(messages) {
        if (Array.isArray(messages)) return messages;

        if (messages && typeof messages === 'object') {
            return Object.entries(messages).map(([id, message]) => ({
                messageId: id,
                ...(message || {})
            }));
        }

        return [];
    }

    function showError(selector, message) {
        const box = $(selector);
        if (!box) return;

        box.hidden = false;

        const paragraph = box.querySelector('p');

        if (paragraph) {
            paragraph.textContent = message;
        }
    }

    function hideError(selector) {
        const box = $(selector);
        if (box) box.hidden = true;
    }

    function setText(selector, value) {
        const element = $(selector);

        if (element) {
            element.textContent = String(value ?? '');
        }
    }

    function getConversationType(item) {
        return item?.type === 'support' ? 'support' : 'message';
    }

    function getConversationKey(item) {
        const id = getId(item);

        return `${getConversationType(item)}:${id}`;
    }

    function getStatus(item) {
        return String(item?.status || 'open')
            .replace(/[_-]/g, ' ');
    }

    function sortByLatest(items) {
        return items.sort((a, b) => {
            const dateA = new Date(
                a.lastMessageAt ||
                a.updatedAt ||
                a.createdAt ||
                0
            ).getTime();

            const dateB = new Date(
                b.lastMessageAt ||
                b.updatedAt ||
                b.createdAt ||
                0
            ).getTime();

            return dateB - dateA;
        });
    }

    /* =====================================================
       3. LOAD DIRECT CUSTOMER CONVERSATIONS
       ===================================================== */

    async function loadDirectConversations() {
        const result = await request(
            'get',
            '/messages?limit=50'
        );

        return normalizeArray(result, [
            'items',
            'conversations'
        ]).map((item) => ({
            ...item,
            type: 'message'
        }));
    }

    /* =====================================================
       4. LOAD CUSTOMER SUPPORT TICKETS
       ===================================================== */

    async function loadSupportConversations() {
        const result = await request(
            'get',
            '/support?limit=50'
        );

        return normalizeArray(result, [
            'items',
            'tickets'
        ]).map((item) => ({
            ...item,
            type: 'support'
        }));
    }

    /* =====================================================
       5. LOAD BOTH INBOXES
       ===================================================== */

    async function loadConversations() {
        if (isLoading) return;

        isLoading = true;

        const loading = $('[data-conversation-loading]');

        if (loading) loading.hidden = false;

        hideError('[data-conversation-error]');

        const results = await Promise.allSettled([
            loadDirectConversations(),
            loadSupportConversations()
        ]);

        const directResult = results[0];
        const supportResult = results[1];

        const direct = directResult.status === 'fulfilled'
            ? directResult.value
            : [];

        const support = supportResult.status === 'fulfilled'
            ? supportResult.value
            : [];

        conversations = sortByLatest([
            ...direct,
            ...support
        ]);

        if (loading) loading.hidden = true;

        isLoading = false;

        if (
            directResult.status === 'rejected' &&
            supportResult.status === 'rejected'
        ) {
            showError(
                '[data-conversation-error]',
                'Your messages and support requests could not be loaded. Please try again.'
            );
        } else if (
            directResult.status === 'rejected' ||
            supportResult.status === 'rejected'
        ) {
            showError(
                '[data-conversation-error]',
                directResult.status === 'rejected'
                    ? 'Support requests loaded, but direct messages could not be retrieved.'
                    : 'Direct messages loaded, but support requests could not be retrieved.'
            );
        }

        renderConversations();

        // Refresh the currently selected conversation if it still exists.
        if (activeConversationId && activeConversationType) {
            const exists = conversations.some((item) =>
                String(getId(item)) === String(activeConversationId) &&
                getConversationType(item) === activeConversationType
            );

            if (exists) {
                await loadConversation(
                    activeConversationId,
                    activeConversationType,
                    false
                );
            } else {
                activeConversationId = null;
                activeConversationType = null;
                activeConversation = null;
                activeMessages = [];

                renderMessages();
            }
        }
    }

    /* =====================================================
       6. RENDER CONVERSATION LIST
       ===================================================== */

    function renderConversations() {
        if (!conversationList) return;

        conversationList
            .querySelectorAll('[data-generated-conversation]')
            .forEach((element) => element.remove());

        const query = (search?.value || '')
            .trim()
            .toLowerCase();

        const filtered = conversations.filter((item) => {
            const searchable = [
                item.subject,
                item.title,
                item.lastMessage,
                item.preview,
                item.category,
                item.status,
                item.type
            ].join(' ').toLowerCase();

            return searchable.includes(query);
        });

        const empty = $('[data-conversation-empty]');

        if (empty) {
            empty.hidden = filtered.length > 0;
        }

        const totalPages = Math.max(
            1,
            Math.ceil(filtered.length / PAGE_SIZE)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * PAGE_SIZE;

        const visible = filtered.slice(
            start,
            start + PAGE_SIZE
        );

        visible.forEach((conversation) => {
            const id = getId(conversation);

            if (!id) return;

            const type = getConversationType(conversation);
            const key = getConversationKey(conversation);

            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'conversation-item';
            button.dataset.generatedConversation = 'true';

            button.setAttribute(
                'aria-pressed',
                String(
                    String(id) === String(activeConversationId) &&
                    type === activeConversationType
                )
            );

            const title = document.createElement('strong');

            title.textContent =
                conversation.subject ||
                conversation.title ||
                'Support conversation';

            const preview = document.createElement('span');

            preview.textContent =
                conversation.lastMessage ||
                conversation.preview ||
                conversation.category ||
                'Open conversation to view messages';

            const meta = document.createElement('small');

            const typeLabel = document.createElement('span');

            typeLabel.className = 'conversation-type';
            typeLabel.textContent =
                type === 'support'
                    ? 'Support ticket'
                    : 'Direct message';

            const status = document.createElement('span');

            status.className = 'conversation-status';
            status.textContent = getStatus(conversation);

            meta.append(typeLabel, document.createTextNode(' · '), status);

            button.append(title, preview, meta);

            button.addEventListener('click', () => {
                loadConversation(id, type);
            });

            conversationList.append(button);
        });

        setText(
            '[data-conversation-count]',
            `${filtered.length} conversations`
        );

        if (pagination) {
            pagination.hidden = filtered.length <= PAGE_SIZE;
        }

        setText(
            '[data-conversation-page-status]',
            `Page ${currentPage} of ${totalPages}`
        );

        if (previousButton) {
            previousButton.disabled = currentPage <= 1;
        }

        if (nextButton) {
            nextButton.disabled = currentPage >= totalPages;
        }
    }

    /* =====================================================
       7. LOAD DIRECT MESSAGE CONVERSATION
       ===================================================== */

    async function loadDirectMessages(id) {
        const result = await request(
            'get',
            `/messages/${encodeURIComponent(id)}/messages?limit=100`
        );

        return normalizeArray(result, [
            'messages',
            'items'
        ]);
    }

    /* =====================================================
       8. LOAD SUPPORT TICKET CONVERSATION
       ===================================================== */

    async function loadSupportMessages(id) {
        const result = await request(
            'get',
            `/support/${encodeURIComponent(id)}`
        );

        const ticket =
            result?.ticket ||
            result?.item ||
            result;

        if (!ticket || !getId(ticket)) {
            throw new Error('Support ticket could not be found.');
        }

        return {
            ticket,
            messages: normalizeObjectMessages(ticket.messages)
        };
    }

    /* =====================================================
       9. LOAD SELECTED CONVERSATION
       ===================================================== */

    async function loadConversation(id, type = 'message', scroll = true) {
        if (!id) return;

        activeConversationId = id;
        activeConversationType = type;

        const version = ++requestVersion;

        const loading = $('[data-message-loading]');

        if (loading) loading.hidden = false;

        hideError('[data-message-error]');
        hideError('[data-message-send-error]');

        renderConversations();

        try {
            let messages = [];
            let conversation = null;

            if (type === 'support') {
                const result = await loadSupportMessages(id);

                messages = result.messages;
                conversation = result.ticket;
            } else {
                const [messageResult, conversationResult] =
                    await Promise.all([
                        loadDirectMessages(id),
                        request(
                            'get',
                            `/messages/${encodeURIComponent(id)}`
                        )
                    ]);

                messages = messageResult;

                conversation =
                    conversationResult?.conversation ||
                    conversationResult;
            }

            // Ignore stale responses if another conversation was selected.
            if (version !== requestVersion) return;

            activeMessages = messages;
            activeConversation = conversation;

            renderMessages();

            if (loading) loading.hidden = true;

            if (scroll && messagesContainer) {
                messagesContainer.scrollTop =
                    messagesContainer.scrollHeight;
            }

        } catch (error) {
            if (version !== requestVersion) return;

            if (loading) loading.hidden = true;

            showError(
                '[data-message-error]',
                error.message || 'Messages could not be loaded.'
            );

            activeMessages = [];
            renderMessages();
        }
    }

    /* =====================================================
       10. RENDER SELECTED MESSAGES
       ===================================================== */

    function renderMessages() {
        if (!messagesContainer) return;

        messagesContainer
            .querySelectorAll('[data-generated-message]')
            .forEach((element) => element.remove());

        const noSelection = $('[data-no-conversation-selected]');

        if (noSelection) {
            noSelection.hidden = Boolean(activeConversationId);
        }

        const title = $('[data-active-conversation-title]');
        const status = $('[data-active-conversation-status]');

        if (title) {
            title.textContent = activeConversation
                ? (
                    activeConversation.subject ||
                    activeConversation.title ||
                    'Support conversation'
                )
                : 'Select a conversation';
        }

        if (status) {
            if (!activeConversation) {
                status.textContent =
                    'Choose a conversation to view its messages.';
            } else {
                const typeLabel =
                    activeConversationType === 'support'
                        ? 'Support ticket'
                        : 'Direct message';

                status.textContent =
                    `${typeLabel} · ${getStatus(activeConversation)}`;
            }
        }

        activeMessages.forEach((message) => {
            // Do not render internal support notes.
            if (
                message.visibility === 'internal' ||
                message.type === 'note'
            ) {
                return;
            }

            const item = document.createElement('article');

            item.className = 'conversation-message';
            item.dataset.generatedMessage = 'true';

            const sender = document.createElement('strong');

            const senderUid =
                message.senderUid ||
                message.uid ||
                '';

            sender.textContent =
                message.senderName ||
                (
                    senderUid && currentUid &&
                    String(senderUid) === String(currentUid)
                        ? 'You'
                        : 'SIR KONG RIDES Support'
                );

            const body = document.createElement('p');

            body.textContent =
                message.body ||
                message.message ||
                '';

            const timestamp = document.createElement('small');

            timestamp.textContent = formatDate(
                message.createdAt ||
                message.timestamp
            );

            item.append(sender, body, timestamp);

            messagesContainer.append(item);
        });

        if (form) {
            form.hidden = !activeConversationId;
        }

        if (sendButton) {
            sendButton.disabled = !activeConversationId;
        }

        // Do not allow replies to closed conversations or tickets.
        const conversationStatus = String(
            activeConversation?.status || ''
        ).toLowerCase();

        const closed =
            conversationStatus === 'closed' ||
            conversationStatus === 'resolved';

        if (form && activeConversationId) {
            form.hidden = closed;
        }

        if (closed) {
            const notice = document.createElement('p');

            notice.className = 'conversation-closed-notice';
            notice.dataset.generatedMessage = 'true';
            notice.textContent =
                'This conversation is closed. Please contact support to open a new request.';

            messagesContainer.append(notice);
        }
    }

    /* =====================================================
       11. SEND MESSAGE OR SUPPORT REPLY
       ===================================================== */

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!activeConversationId || !activeConversationType) {
            return;
        }

        const message = textarea?.value.trim() || '';

        const fieldError = $('[data-error-for="message"]');

        if (fieldError) {
            fieldError.textContent = '';
        }

        hideError('[data-message-send-error]');

        const success = $('[data-message-send-success]');

        if (success) success.hidden = true;

        if (!message) {
            if (fieldError) {
                fieldError.textContent =
                    'Enter a message before sending.';
            }

            return;
        }

        if (message.length > 5000) {
            if (fieldError) {
                fieldError.textContent =
                    'Your message cannot exceed 5,000 characters.';
            }

            return;
        }

        if (attachment?.files?.length) {
            showError(
                '[data-message-send-error]',
                'Attachments are not supported by the current backend messaging endpoints. Please send your message without an attachment.'
            );

            return;
        }

        const conversationId = activeConversationId;
        const conversationType = activeConversationType;

        try {
            if (sendButton) {
                sendButton.disabled = true;
                sendButton.textContent = 'Sending...';
            }

            if (conversationType === 'support') {
                await request(
                    'post',
                    `/support/${encodeURIComponent(conversationId)}/replies`,
                    { message }
                );
            } else {
                await request(
                    'post',
                    `/messages/${encodeURIComponent(conversationId)}/messages`,
                    { message }
                );
            }

            if (textarea) {
                textarea.value = '';
            }

            if (success) success.hidden = false;

            setText(
                '[data-message-send-success-text]',
                'Your message was sent successfully.'
            );

            await loadConversation(
                conversationId,
                conversationType,
                true
            );

            // Update the latest-message ordering in the inbox.
            await loadConversations();

        } catch (error) {
            showError(
                '[data-message-send-error]',
                error.message || 'Your message could not be sent.'
            );

            setText(
                '[data-message-send-error-text]',
                error.message || 'Your message could not be sent.'
            );

        } finally {
            if (sendButton) {
                sendButton.disabled = false;
                sendButton.textContent = 'Send message';
            }
        }
    });

    /* =====================================================
       12. SEARCH
       ===================================================== */

    search?.addEventListener('input', () => {
        currentPage = 1;
        renderConversations();
    });

    /* =====================================================
       13. PAGINATION
       ===================================================== */

    previousButton?.addEventListener('click', () => {
        if (currentPage <= 1) return;

        currentPage -= 1;
        renderConversations();
    });

    nextButton?.addEventListener('click', () => {
        const query = (search?.value || '').trim().toLowerCase();

        const filtered = conversations.filter((item) =>
            [
                item.subject,
                item.title,
                item.lastMessage,
                item.preview,
                item.category,
                item.status,
                item.type
            ].join(' ').toLowerCase().includes(query)
        );

        const totalPages = Math.ceil(
            filtered.length / PAGE_SIZE
        );

        if (currentPage >= totalPages) return;

        currentPage += 1;
        renderConversations();
    });

    /* =====================================================
       14. RETRY BUTTONS
       ===================================================== */

    $('[data-retry-conversations]')?.addEventListener(
        'click',
        loadConversations
    );

    $('[data-retry-messages]')?.addEventListener('click', () => {
        if (activeConversationId && activeConversationType) {
            loadConversation(
                activeConversationId,
                activeConversationType
            );
        }
    });

    /* =====================================================
       15. INITIALIZE
       ===================================================== */

    await loadConversations();

    return {
        refresh: loadConversations,

        openConversation: (id, type = 'message') =>
            loadConversation(id, type),

        getConversations: () => [...conversations],

        getActiveConversation: () => activeConversation,

        getActiveMessages: () => [...activeMessages]
    };
}
