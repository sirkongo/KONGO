
/* =========================================================
   SIR KONG RIDES — JS
   messages.js
   ========================================================= */

export default async function initMessages({ api, auth } = {}) {
    const $ = (selector) => document.querySelector(selector);

    const conversationList = $('[data-conversation-list]');
    const messagesContainer = $('[data-conversation-messages]');
    const form = $('[data-message-form]');
    const search = $('[data-conversation-search]');
    const textarea = $('[data-message-content]');
    const attachment = $('[data-message-attachment]');
    const sendButton = $('[data-send-message]');

    let conversations = [];
    let activeConversationId = null;
    let activeMessages = [];

    const request = async (method, path, body) => {
        if (!api?.[method]) {
            throw new Error('The API client is unavailable.');
        }

        const response = await api[method](path, body);

        if (response?.success === false) {
            throw new Error(response.message || 'Messaging request failed.');
        }

        return response?.data ?? response ?? {};
    };

    function showError(selector, message) {
        const box = $(selector);
        if (!box) return;

        box.hidden = false;

        const paragraph = box.querySelector('p');
        if (paragraph) paragraph.textContent = message;
    }

    function renderConversations() {
        if (!conversationList) return;

        conversationList
            .querySelectorAll('[data-generated-conversation]')
            .forEach((element) => element.remove());

        const query = (search?.value || '').trim().toLowerCase();

        const filtered = conversations.filter((item) =>
            String(
                item.subject ||
                item.title ||
                item.lastMessage ||
                ''
            ).toLowerCase().includes(query)
        );

        const empty = $('[data-conversation-empty]');
        if (empty) empty.hidden = filtered.length > 0;

        filtered.forEach((conversation) => {
            const id = conversation.conversationId || conversation.id;
            if (!id) return;

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'conversation-item';
            button.dataset.generatedConversation = 'true';

            button.setAttribute(
                'aria-pressed',
                String(id === activeConversationId)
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
                '';

            button.append(title, preview);

            button.addEventListener('click', () => {
                loadConversation(id);
            });

            conversationList.append(button);
        });

        const count = $('[data-conversation-count]');
        if (count) {
            count.textContent = `${filtered.length} conversations`;
        }
    }

    function renderMessages() {
        if (!messagesContainer) return;

        messagesContainer
            .querySelectorAll('[data-generated-message]')
            .forEach((element) => element.remove());

        activeMessages.forEach((message) => {
            const item = document.createElement('article');
            item.className = 'conversation-message';
            item.dataset.generatedMessage = 'true';

            const sender = document.createElement('strong');
            const currentUid = auth?.user?.uid || auth?.user?.id || '';
            sender.textContent = message.senderName ||
                (message.senderUid && currentUid && message.senderUid === currentUid ? 'You' : 'Support');

            const body = document.createElement('p');
            body.textContent =
                message.body ||
                message.message ||
                '';

            const timestamp = document.createElement('small');
            timestamp.textContent = message.createdAt
                ? new Date(message.createdAt).toLocaleString()
                : '';

            item.append(sender, body, timestamp);
            messagesContainer.append(item);
        });

        const noSelection = $('[data-no-conversation-selected]');
        if (noSelection) {
            noSelection.hidden = Boolean(activeConversationId);
        }

        if (form) {
            form.hidden = !activeConversationId;
        }
    }

    async function loadConversations() {
        const loading = $('[data-conversation-loading]');
        const error = $('[data-conversation-error]');

        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const result = await request(
                'get',
                '/messages?limit=50'
            );

            conversations = Array.isArray(result)
                ? result
                : result.items || result.conversations || [];

            if (loading) loading.hidden = true;

            renderConversations();
        } catch (error) {
            if (loading) loading.hidden = true;

            showError(
                '[data-conversation-error]',
                error.message
            );
        }
    }

    async function loadConversation(id) {
        activeConversationId = id;

        const loading = $('[data-message-loading]');
        const error = $('[data-message-error]');

        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const result = await request(
                'get',
                `/messages/${encodeURIComponent(id)}/messages`
            );

            activeMessages = Array.isArray(result)
                ? result
                : result.messages || result.items || [];

            const conversation = conversations.find((item) =>
                String(item.conversationId || item.id) === String(id)
            );

            const title = $('[data-active-conversation-title]');
            const status = $('[data-active-conversation-status]');

            if (title) {
                title.textContent =
                    conversation?.subject ||
                    conversation?.title ||
                    'Support conversation';
            }

            if (status) {
                status.textContent = conversation?.status || '';
            }

            if (loading) loading.hidden = true;

            renderMessages();
            renderConversations();
        } catch (error) {
            if (loading) loading.hidden = true;

            showError(
                '[data-message-error]',
                error.message
            );
        }
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!activeConversationId) return;

        const message = textarea?.value.trim() || '';
        const fieldError = $('[data-error-for="message"]');

        if (fieldError) fieldError.textContent = '';

        if (!message) {
            if (fieldError) {
                fieldError.textContent =
                    'Enter a message before sending.';
            }
            return;
        }

        try {
            if (sendButton) sendButton.disabled = true;

            if (attachment?.files?.length) {
                throw new Error(
                    'Secure attachments are not available until the backend upload endpoint is implemented. Please send your message without an attachment.'
                );
            }

            await request(
                'post',
                `/messages/${encodeURIComponent(activeConversationId)}/messages`,
                { message }
            );

            textarea.value = '';

            const success = $('[data-message-send-success]');
            if (success) success.hidden = false;

            const successText = $('[data-message-send-success-text]');
            if (successText) {
                successText.textContent = 'Your message was sent.';
            }

            await loadConversation(activeConversationId);
        } catch (error) {
            showError(
                '[data-message-send-error]',
                error.message
            );

            const errorText = $('[data-message-send-error-text]');
            if (errorText) {
                errorText.textContent = error.message;
            }
        } finally {
            if (sendButton) sendButton.disabled = false;
        }
    });

    search?.addEventListener('input', renderConversations);

    $('[data-retry-conversations]')?.addEventListener(
        'click',
        loadConversations
    );

    $('[data-retry-messages]')?.addEventListener('click', () => {
        if (activeConversationId) {
            loadConversation(activeConversationId);
        }
    });

    await loadConversations();

    return {
        refresh: loadConversations,
        openConversation: loadConversation
    };
}
