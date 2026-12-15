
/* =========================================================
   SIR KONG RIDES — JS
   support.js
   ========================================================= */

export default async function initSupport({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const form = $('[data-support-ticket-form]');
    const list = $('[data-support-ticket-list]');
    const submit = $('[data-submit-support-ticket]');

    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        const response = await api[method](path, body);
        if (response?.success === false) throw new Error(response.message || 'Support request failed.');
        return response?.data ?? response ?? {};
    };

    function fieldError(name, message) {
        const el = form?.querySelector(`[data-error-for="${name}"]`);
        if (el) el.textContent = message;
    }

    function validate() {
        let valid = true;
        ['subject', 'category', 'message'].forEach((name) => fieldError(name, ''));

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

        if (values.subject.length > 150) {
            fieldError('subject', 'Subject must be 150 characters or fewer.');
            valid = false;
        }
        if (values.message.length < 10) {
            fieldError('message', 'Please provide at least 10 characters.');
            valid = false;
        }
        return valid;
    }

    async function loadContactOptions() {
        try {
            const data = await request('get', '/public/support-contact');
            const show = (selector, visible) => {
                const el = $(selector);
                if (el) el.hidden = !visible;
            };

            if (data.phone) {
                show('[data-support-phone-card]', true);
                $('[data-support-phone]').textContent = data.phone;
                $('[data-support-phone-link]').href = `tel:${data.phone}`;
            }
            if (data.email) {
                show('[data-support-email-card]', true);
                $('[data-support-email]').textContent = data.email;
                $('[data-support-email-link]').href = `mailto:${data.email}`;
            }
            if (data.whatsappUrl) {
                show('[data-support-whatsapp-card]', true);
                $('[data-support-whatsapp-link]').href = data.whatsappUrl;
            }
            if (data.hours) {
                show('[data-support-hours]', true);
                $('[data-support-hours-value]').textContent = data.hours;
            }
            show('[data-support-contact-unavailable]', !data.phone && !data.email && !data.whatsappUrl);
        } catch {
            const unavailable = $('[data-support-contact-unavailable]');
            if (unavailable) unavailable.hidden = false;
        }
    }

    async function loadTickets() {
        const loading = $('[data-support-tickets-loading]');
        const empty = $('[data-support-tickets-empty]');
        const error = $('[data-support-tickets-error]');

        if (loading) loading.hidden = false;
        if (error) error.hidden = true;

        try {
            const result = await request('get', '/customer/support/tickets');
            const tickets = Array.isArray(result) ? result : result.items || result.tickets || [];

            if (loading) loading.hidden = true;
            if (empty) empty.hidden = tickets.length > 0;
            if (!list) return;

            list.querySelectorAll('[data-generated-ticket]').forEach((el) => el.remove());

            tickets.forEach((ticket) => {
                const card = document.createElement('article');
                card.dataset.generatedTicket = 'true';
                card.className = 'support-ticket-card';

                const title = document.createElement('h3');
                title.textContent = ticket.subject || 'Support request';

                const details = document.createElement('p');
                details.textContent = [
                    ticket.reference || ticket.id || '',
                    ticket.status || 'Status unavailable',
                    ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : ''
                ].filter(Boolean).join(' · ');

                card.append(title, details);
                list.append(card);
            });
        } catch (err) {
            if (loading) loading.hidden = true;
            if (error) {
                error.hidden = false;
                const p = error.querySelector('p');
                if (p) p.textContent = err.message;
            }
        }
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!validate()) return;

        const payload = {
            subject: $('[data-support-subject]').value.trim(),
            category: $('[data-support-category]').value,
            bookingReference: $('[data-support-booking-reference]')?.value.trim() || '',
            message: $('[data-support-message]').value.trim()
        };

        const errorBox = $('[data-support-ticket-error]');
        const successBox = $('[data-support-ticket-success]');

        if (errorBox) errorBox.hidden = true;
        if (successBox) successBox.hidden = true;

        try {
            if (submit) submit.disabled = true;
            const result = await request('post', '/customer/support/tickets', payload);

            if (successBox) successBox.hidden = false;
            const message = $('[data-support-ticket-success-message]');
            if (message) message.textContent = result.message || 'Your support request was submitted.';
            const reference = $('[data-support-ticket-reference]');
            if (reference) reference.textContent = result.reference || result.ticketId || '';

            form.reset();
            await loadTickets();
        } catch (error) {
            if (errorBox) errorBox.hidden = false;
            const message = $('[data-support-ticket-error-message]');
            if (message) message.textContent = error.message;
        } finally {
            if (submit) submit.disabled = false;
        }
    });

    $('[data-retry-support-tickets]')?.addEventListener('click', loadTickets);
    $('[data-start-support-chat]')?.addEventListener('click', () => {
        location.href = 'messages.html';
    });

    await Promise.all([loadContactOptions(), loadTickets()]);
    return { refreshTickets: loadTickets };
}
