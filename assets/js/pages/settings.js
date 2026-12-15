/* =========================================================
   SIR KONG RIDES — JS
   settings.js
   ========================================================= */

export default async function initSettings({ api, auth } = {}) {
    const $ = selector => document.querySelector(selector);
    const form = $('[data-settings-form]');
    const saveButton = $('[data-save-settings]');
    const loading = $('[data-settings-loading]');
    const loadError = $('[data-settings-load-error]');
    const saveError = $('[data-settings-save-error]');
    const saveSuccess = $('[data-settings-save-success]');
    const fields = {
        language: $('[data-setting-language]'), currency: $('[data-setting-currency]'),
        timezone: $('[data-setting-timezone]'), dateFormat: $('[data-setting-date-format]'),
        emailNotifications: $('[data-setting-email]'), smsNotifications: $('[data-setting-sms]'),
        promotions: $('[data-setting-promotions]'), bookingUpdates: $('[data-setting-booking-updates]'),
        twoFactor: $('[data-setting-two-factor]')
    };
    const request = async (method, path, body) => {
        if (!api?.[method]) throw new Error('The API client is unavailable.');
        return api[method](path, body);
    };
    function setField(field, value) {
        if (!field || value === undefined || value === null) return;
        if (field.type === 'checkbox') field.checked = Boolean(value);
        else field.value = String(value);
    }
    function preferencesPayload() {
        const notifications = {
            email: Boolean(fields.emailNotifications?.checked),
            sms: Boolean(fields.smsNotifications?.checked),
            promotions: Boolean(fields.promotions?.checked),
            bookingUpdates: Boolean(fields.bookingUpdates?.checked)
        };
        const payload = { notifications };
        ['language', 'currency', 'timezone'].forEach(key => {
            const value = fields[key]?.value?.trim();
            if (value) payload[key] = value;
        });
        return payload;
    }
    async function load() {
        if (loading) loading.hidden = false;
        if (loadError) loadError.hidden = true;
        try {
            const preferences = await request('get', '/settings');
            setField(fields.language, preferences.language);
            setField(fields.currency, preferences.currency);
            setField(fields.timezone, preferences.timezone);
            setField(fields.dateFormat, preferences.dateFormat);
            const dateFormatField = fields.dateFormat?.closest('.form-field');
            if (dateFormatField) dateFormatField.hidden = true;
            const notifications = preferences.notifications || {};
            setField(fields.emailNotifications, notifications.email);
            setField(fields.smsNotifications, notifications.sms);
            setField(fields.promotions, notifications.promotions);
            setField(fields.bookingUpdates, notifications.bookingUpdates);

            // These capabilities are not implemented by the current backend API.
            ['[data-setting-email-row]', '[data-setting-sms-row]', '[data-setting-promotions-row]', '[data-setting-booking-updates-row]'].forEach(selector => {
                const row = $(selector); if (row) row.hidden = false;
            });
            const twoFactorRow = $('[data-two-factor-setting]');
            if (twoFactorRow) twoFactorRow.hidden = true;
            const securityUnavailable = $('[data-security-unavailable]');
            if (securityUnavailable) securityUnavailable.hidden = false;
            if (loading) loading.hidden = true;
        } catch (error) {
            if (loading) loading.hidden = true;
            if (loadError) { loadError.hidden = false; const p = loadError.querySelector('p'); if (p) p.textContent = error.message; }
        }
    }
    form?.addEventListener('submit', async event => {
        event.preventDefault();
        if (saveError) saveError.hidden = true;
        if (saveSuccess) saveSuccess.hidden = true;
        try {
            if (saveButton) saveButton.disabled = true;
            await request('patch', '/settings', preferencesPayload());
            if (saveSuccess) saveSuccess.hidden = false;
            const message = $('[data-settings-save-success-message]');
            if (message) message.textContent = 'Your supported preferences have been saved.';
        } catch (error) {
            if (saveError) saveError.hidden = false;
            const message = $('[data-settings-save-error-message]'); if (message) message.textContent = error.message;
        } finally { if (saveButton) saveButton.disabled = false; }
    });
    $('[data-retry-settings]')?.addEventListener('click', load);
    $('[data-sign-out]')?.addEventListener('click', () => $('[data-signout-dialog]')?.showModal?.());
    $('[data-confirm-sign-out]')?.addEventListener('click', async () => {
        try {
            if (auth?.logout) await auth.logout();
            else throw new Error('The authentication sign-out method is unavailable.');
        } catch (error) {
            const box = $('[data-account-action-error]'); if (box) box.hidden = false;
            const message = $('[data-account-action-error-message]'); if (message) message.textContent = error.message;
        }
    });
    const accountDeletionButton = $('[data-open-account-deletion]');
    if (accountDeletionButton?.closest('.settings-action-row')) accountDeletionButton.closest('.settings-action-row').hidden = true;
    accountDeletionButton?.addEventListener('click', () => {
        const box = $('[data-account-action-error]'); if (box) box.hidden = false;
        const message = $('[data-account-action-error-message]');
        if (message) message.textContent = 'Account deletion requests are not currently exposed by the backend API.';
    });
    $('[data-confirm-account-deletion]')?.addEventListener('click', event => event.preventDefault());
    await load();
    return { refresh: load };
}
