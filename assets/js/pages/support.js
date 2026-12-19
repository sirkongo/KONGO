
/* =========================================================
   SIR KONG RIDES — SUPPORT SYSTEM
   support.js

   Features:
   - Create support tickets
   - Load customer support tickets
   - View individual ticket conversations
   - Send replies to existing tickets
   - Display ticket status and dates
   - Client-side ticket pagination
   - WhatsApp, phone and email link support
   - Safe rendering of customer and staff messages

   Backend endpoints:
   GET  /support
   POST /support
   GET  /support/:ticketId
   POST /support/:ticketId/replies
   ========================================================= */

export default async function initSupport({ api } = {}) {
    const $ = (selector, parent = document) =>
        parent.querySelector(selector);

    const $$ = (selector, parent = document) =>
        [...parent.querySelectorAll(selector)];

    const form = $('[data-support-ticket-form]');
    const list = $('[data-support-ticket-list]');
    const submit = $('[data-submit-support-ticket]');

    const previousButton = $('[data-support-ticket-previous]');
    const nextButton = $('[data-support-ticket-next]');
    const pageStatus = $('[data-support-ticket-page-status]');
    const pagination = $('[data-support-ticket-pagination]');

    const PAGE_SIZE = 5;

    let tickets = [];
    let currentPage = 1;
    let selectedTicketId = null;
    let isLoadingTickets = false;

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
                response.message || 'The support request could not be completed.'
            );
        }

        return response?.data ?? response ?? {};
    };

    /* =====================================================
       2. GENERAL HELPERS
       ===================================================== */

    const escapeText = (value) => {
        return String(value ?? '');
    };

    const formatDate = (value) => {
        if (!value) return 'Date unavailable';

        let date;

        if (typeof value === 'number') {
            // Support Unix timestamps in seconds or milliseconds.
            date = new Date(
                value < 1000000000000 ? value * 1000 : value
            );
        } else {
            date = new Date(value);
        }

        if (Number.isNaN(date.getTime())) {
            return 'Date unavailable';
        }

        return date.toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const normalizeTicketId = (ticket) =>
        ticket?.ticketId || ticket?.id || ticket?.key || '';

    const normalizeTickets = (result) => {
        if (Array.isArray(result)) return result;

        if (Array.isArray(result?.items)) return result.items;
        if (Array.isArray(result?.tickets)) return result.tickets;

        if (Array.isArray(result?.data)) return result.data;

        return [];
    };

    const normalizeMessages = (ticket) => {
        const messages = ticket?.messages;

        if (Array.isArray(messages)) {
            return messages;
        }

        if (messages && typeof messages === 'object') {
            return Object.entries(messages).map(([id, message]) => ({
                id,
                ...(message || {})
            }));
        }

        return [];
    };

    const getStatusClass = (status) => {
        const normalized = String(status || 'open').toLowerCase();

        if (
            normalized === 'resolved' ||
            normalized === 'closed' ||
            normalized === 'completed'
        ) {
            return 'is-resolved';
        }

        if (
            normalized === 'pending' ||
            normalized === 'waiting'
        ) {
            return 'is-pending';
        }

        if (
            normalized === 'in_progress' ||
            normalized === 'in-progress'
        ) {
            return 'is-progress';
        }

        return 'is-open';
    };

    const setText = (selector, value) => {
        const element = $(selector);
        if (element) element.textContent = escapeText(value);
    };

    const showElement = (selector, visible) => {
        const element = $(selector);
        if (element) element.hidden = !visible;
    };

    /* =====================================================
       3. FORM VALIDATION
       ===================================================== */

    function fieldError(name, message) {
        const element = form?.querySelector(
            `[data-error-for="${name}"]`
        );

        if (element) {
            element.textContent = message;
        }
    }

    function validate() {
        let valid = true;

        ['subject', 'category', 'message'].forEach((name) => {
            fieldError(name, '');
        });

        const values = {
            subject: $('[data-support-subject]')?.value.trim() || '',
            category: $('[data-support-category]')?.value || '',
            message: $('[data-support-message]')?.value.trim() || ''
        };

        Object.entries(values).forEach(([name, value]) => {
            if (!value) {
                fieldError(name, 'This field is required.');
                valid = false;
            }
        });

        if (values.subject.length > 160) {
            fieldError(
                'subject',
                'Subject must be 160 characters or fewer.'
            );
            valid = false;
        }

        if (values.message.length < 10) {
            fieldError(
                'message',
                'Please provide at least 10 characters.'
            );
            valid = false;
        }

        if (values.message.length > 5000) {
            fieldError(
                'message',
                'Your message must not exceed 5,000 characters.'
            );
            valid = false;
        }

        if (values.category.length > 80) {
            fieldError(
                'category',
                'Please select a valid support category.'
            );
            valid = false;
        }

        return valid;
    }

    /* =====================================================
       4. CONTACT OPTIONS
       ===================================================== */

    function loadContactOptions() {
        /*
         * The current backend does not expose a public support
         * contact-settings endpoint.
         *
         * Therefore, this function does not invent phone
         * numbers, email addresses or WhatsApp links.
         *
         * Contact cards can be enabled once the real company
         * contact details are configured in the HTML or a
         * public backend settings endpoint is added.
         */

        const phoneLink = $('[data-support-phone-link]');
        const emailLink = $('[data-support-email-link]');
        const whatsappLink = $('[data-support-whatsapp-link]');

        const phoneValue = $('[data-support-phone]')?.textContent.trim();
        const emailValue = $('[data-support-email]')?.textContent.trim();

        const phoneConfigured =
            phoneLink?.getAttribute('href')?.startsWith('tel:') &&
            phoneLink.getAttribute('href') !== 'tel:' &&
            phoneValue;

        const emailConfigured =
            emailLink?.getAttribute('href')?.startsWith('mailto:') &&
            emailLink.getAttribute('href') !== 'mailto:' &&
            emailValue;

        const whatsappConfigured =
            whatsappLink?.getAttribute('href') &&
            whatsappLink.getAttribute('href') !== '#';

        showElement('[data-support-phone-card]', Boolean(phoneConfigured));
        showElement('[data-support-email-card]', Boolean(emailConfigured));
        showElement(
            '[data-support-whatsapp-card]',
            Boolean(whatsappConfigured)
        );

        const unavailable = !phoneConfigured &&
            !emailConfigured &&
            !whatsappConfigured;

        showElement('[data-support-contact-unavailable]', unavailable);
    }

    /* =====================================================
       5. TICKET LIST RENDERING
       ===================================================== */

    function createTicketCard(ticket) {
        const ticketId = normalizeTicketId(ticket);

        const card = document.createElement('article');
        card.className = 'support-ticket-card';
        card.dataset.generatedTicket = 'true';

        const heading = document.createElement('div');
        heading.className = 'support-ticket-card__header';

        const title = document.createElement('h3');
        title.className = 'support-ticket-card__title';
        title.textContent = ticket.subject || 'Support request';

        const status = document.createElement('span');
        status.className =
            `support-ticket-status ${getStatusClass(ticket.status)}`;

        status.textContent = String(
            ticket.status || 'Open'
        ).replace(/[_-]/g, ' ');

        heading.append(title, status);

        const details = document.createElement('p');
        details.className = 'support-ticket-card__details';

        const detailParts = [
            ticketId ? `Reference: ${ticketId}` : '',
            ticket.category ? `Category: ${ticket.category}` : '',
            ticket.createdAt ? formatDate(ticket.createdAt) : ''
        ].filter(Boolean);

        details.textContent = detailParts.join(' · ');

        const actions = document.createElement('div');
        actions.className = 'support-ticket-card__actions';

        const viewButton = document.createElement('button');
        viewButton.type = 'button';
        viewButton.className = 'support-ticket-view-button';
        viewButton.textContent = 'View conversation';
        viewButton.disabled = !ticketId;

        viewButton.addEventListener('click', () => {
            openTicket(ticketId);
        });

        actions.append(viewButton);
        card.append(heading, details, actions);

        return card;
    }

    function renderTickets() {
        if (!list) return;

        list.querySelectorAll('[data-generated-ticket]').forEach(
            (element) => element.remove()
        );

        const totalPages = Math.max(
            1,
            Math.ceil(tickets.length / PAGE_SIZE)
        );

        currentPage = Math.min(currentPage, totalPages);

        const start = (currentPage - 1) * PAGE_SIZE;
        const visibleTickets = tickets.slice(
            start,
            start + PAGE_SIZE
        );

        visibleTickets.forEach((ticket) => {
            list.append(createTicketCard(ticket));
        });

        const hasTickets = tickets.length > 0;

        showElement('[data-support-tickets-empty]', !hasTickets);
        showElement('[data-support-ticket-pagination]', hasTickets);

        if (pageStatus) {
            pageStatus.textContent =
                `Page ${currentPage} of ${totalPages}`;
        }

        if (previousButton) {
            previousButton.disabled = currentPage <= 1;
        }

        if (nextButton) {
            nextButton.disabled = currentPage >= totalPages;
        }
    }

    /* =====================================================
       6. LOAD CUSTOMER TICKETS
       ===================================================== */

    async function loadTickets() {
        if (isLoadingTickets) return;

        isLoadingTickets = true;

        const loading = $('[data-support-tickets-loading]');
        const error = $('[data-support-tickets-error]');

        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const result = await request('get', '/support');

            tickets = normalizeTickets(result);

            // Most recently updated tickets appear first.
            tickets.sort((a, b) => {
                const dateA = new Date(
                    a.updatedAt || a.createdAt || 0
                ).getTime();

                const dateB = new Date(
                    b.updatedAt || b.createdAt || 0
                ).getTime();

                return dateB - dateA;
            });

            currentPage = 1;
            renderTickets();

        } catch (err) {
            if (error) {
                error.hidden = false;

                const message = error.querySelector('p');
                if (message) {
                    message.textContent =
                        err.message || 'Unable to load your support requests.';
                }
            }

            showElement('[data-support-tickets-empty]', false);

        } finally {
            if (loading) loading.hidden = true;
            isLoadingTickets = false;
        }
    }

    /* =====================================================
       7. TICKET CONVERSATION VIEW
       ===================================================== */

    function createMessageElement(message) {
        const wrapper = document.createElement('article');
        wrapper.className = 'support-message';

        const sender = document.createElement('strong');
        sender.className = 'support-message__sender';

        const senderType = String(
            message.senderType ||
            message.senderRole ||
            message.visibility ||
            ''
        ).toLowerCase();

        const isCustomer =
            senderType === 'customer' ||
            senderType === 'private' ||
            sender.visibility === 'customer';

        sender.textContent = isCustomer
            ? 'You'
            : 'SIR KONG RIDES Support';

        const body = document.createElement('p');
        body.className = 'support-message__body';
        body.textContent = message.body || message.message || '';

        const date = document.createElement('time');
        date.className = 'support-message__date';
        date.textContent = formatDate(
            message.createdAt || message.timestamp
        );

        wrapper.append(sender, body, date);

        return wrapper;
    }

    function renderConversation(ticket) {
        const container = $('[data-support-ticket-conversation]');
        if (!container) return;

        container.replaceChildren();

        const heading = document.createElement('h3');
        heading.textContent = ticket.subject || 'Support conversation';

        const status = document.createElement('p');
        status.className = 'support-conversation-status';
        status.textContent =
            `Status: ${String(ticket.status || 'open').replace(/[_-]/g, ' ')}`;

        const messagesContainer = document.createElement('div');
        messagesContainer.className = 'support-conversation-messages';

        const messages = normalizeMessages(ticket);

        if (!messages.length) {
            const empty = document.createElement('p');
            empty.textContent = 'No messages are available yet.';
            messagesContainer.append(empty);
        } else {
            messages.sort((a, b) => {
                const dateA = new Date(a.createdAt || 0).getTime();
                const dateB = new Date(b.createdAt || 0).getTime();
                return dateA - dateB;
            });

            messages.forEach((message) => {
                // Internal staff notes must never be shown to customers.
                if (
                    message.visibility === 'internal' ||
                    message.type === 'note'
                ) {
                    return;
                }

                messagesContainer.append(
                    createMessageElement(message)
                );
            });
        }

        container.append(heading, status, messagesContainer);

        const replyForm = createReplyForm(
            normalizeTicketId(ticket),
            ticket.status
        );

        container.append(replyForm);

        showElement('[data-support-ticket-conversation]', true);
    }

    /* =====================================================
       8. REPLY FORM
       ===================================================== */

    function createReplyForm(ticketId, status) {
        const wrapper = document.createElement('form');
        wrapper.className = 'support-ticket-reply-form';

        const normalizedStatus = String(status || '').toLowerCase();

        const closed =
            normalizedStatus === 'closed' ||
            normalizedStatus === 'resolved';

        if (closed) {
            const notice = document.createElement('p');
            notice.textContent =
                'This support request has been closed. Please create a new request if you need further assistance.';

            wrapper.append(notice);
            return wrapper;
        }

        const label = document.createElement('label');
        label.textContent = 'Your reply';

        const textarea = document.createElement('textarea');
        textarea.name = 'message';
        textarea.required = true;
        textarea.minLength = 2;
        textarea.maxLength = 5000;
        textarea.rows = 4;
        textarea.placeholder = 'Write your reply here...';

        label.append(textarea);

        const error = document.createElement('p');
        error.className = 'support-reply-error';
        error.hidden = true;

        const button = document.createElement('button');
        button.type = 'submit';
        button.className = 'support-reply-submit';
        button.textContent = 'Send reply';

        wrapper.append(label, error, button);

        wrapper.addEventListener('submit', async (event) => {
            event.preventDefault();

            const message = textarea.value.trim();

            error.hidden = true;
            error.textContent = '';

            if (message.length < 2) {
                error.textContent = 'Please enter a message.';
                error.hidden = false;
                return;
            }

            if (message.length > 5000) {
                error.textContent =
                    'Your reply must not exceed 5,000 characters.';
                error.hidden = false;
                return;
            }

            button.disabled = true;
            button.textContent = 'Sending...';

            try {
                await request(
                    'post',
                    `/support/${encodeURIComponent(ticketId)}/replies`,
                    { message }
                );

                await openTicket(ticketId);

                await loadTickets();

            } catch (err) {
                error.textContent =
                    err.message || 'Unable to send your reply.';
                error.hidden = false;

            } finally {
                button.disabled = false;
                button.textContent = 'Send reply';
            }
        });

        return wrapper;
    }

    /* =====================================================
       9. LOAD INDIVIDUAL TICKET
       ===================================================== */

    async function openTicket(ticketId) {
        if (!ticketId) return;

        const container = $('[data-support-ticket-conversation]');

        if (container) {
            container.hidden = false;
            container.replaceChildren();

            const loading = document.createElement('p');
            loading.textContent = 'Loading conversation...';
            container.append(loading);
        }

        try {
            const result = await request(
                'get',
                `/support/${encodeURIComponent(ticketId)}`
            );

            const ticket =
                result?.ticket ||
                result?.item ||
                result;

            if (!ticket || !normalizeTicketId(ticket)) {
                throw new Error('The support request could not be found.');
            }

            selectedTicketId = ticketId;
            renderConversation(ticket);

            if (container) {
                container.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }

        } catch (err) {
            if (container) {
                container.replaceChildren();

                const message = document.createElement('p');
                message.textContent =
                    err.message || 'Unable to load this conversation.';

                container.append(message);
                container.hidden = false;
            }
        }
    }

    /* =====================================================
       10. CREATE NEW SUPPORT TICKET
       ===================================================== */

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!validate()) return;

        const payload = {
            subject: $('[data-support-subject]')?.value.trim() || '',
            category: $('[data-support-category]')?.value || '',
            message: $('[data-support-message]')?.value.trim() || ''
        };

        /*
         * The booking reference field is retained in the HTML.
         * The current backend service does not yet persist
         * bookingReference. It must be added to the backend
         * controller and service before this field is saved.
         */

        const bookingReference =
            $('[data-support-booking-reference]')?.value.trim() || '';

        if (bookingReference) {
            payload.bookingReference = bookingReference;
        }

        const errorBox = $('[data-support-ticket-error]');
        const successBox = $('[data-support-ticket-success]');

        if (errorBox) errorBox.hidden = true;
        if (successBox) successBox.hidden = true;

        try {
            if (submit) {
                submit.disabled = true;
                submit.textContent = 'Submitting...';
            }

            const result = await request(
                'post',
                '/support',
                payload
            );

            if (successBox) successBox.hidden = false;

            setText(
                '[data-support-ticket-success-message]',
                'Your support request was submitted successfully. Our team will review it.'
            );

            setText(
                '[data-support-ticket-reference]',
                result.ticketId || result.id || ''
            );

            form.reset();

            await loadTickets();

        } catch (err) {
            if (errorBox) errorBox.hidden = false;

            setText(
                '[data-support-ticket-error-message]',
                err.message || 'Unable to submit your support request.'
            );

        } finally {
            if (submit) {
                submit.disabled = false;
                submit.textContent = 'Submit request';
            }
        }
    });

    /* =====================================================
       11. PAGINATION
       ===================================================== */

    previousButton?.addEventListener('click', () => {
        if (currentPage <= 1) return;

        currentPage -= 1;
        renderTickets();
    });

    nextButton?.addEventListener('click', () => {
        const totalPages = Math.ceil(tickets.length / PAGE_SIZE);

        if (currentPage >= totalPages) return;

        currentPage += 1;
        renderTickets();
    });

    /* =====================================================
       12. RETRY AND MESSAGE NAVIGATION
       ===================================================== */

    $('[data-retry-support-tickets]')?.addEventListener(
        'click',
        loadTickets
    );

    $('[data-start-support-chat]')?.addEventListener('click', () => {
        window.location.href = 'messages.html';
    });

    /* =====================================================
       13. INITIALIZE SUPPORT PAGE
       ===================================================== */

    loadContactOptions();

    await loadTickets();

    return {
        refreshTickets: loadTickets,
        openTicket,
        getTickets: () => [...tickets],
        getSelectedTicketId: () => selectedTicketId
    };
}
