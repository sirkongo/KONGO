
/* =========================================================
   SIR KONG RIDES — JS
   File: assets/js/pages/settings.js
   ========================================================= */

export default async function initSettings({ api, auth } = {}) {
    const $ = (selector) => document.querySelector(selector);

    const form = $('[data-settings-form]');
    const saveButton = $('[data-save-settings]');

    const loading = $('[data-settings-loading]');
    const loadError = $('[data-settings-load-error]');
    const saveError = $('[data-settings-save-error]');
    const saveSuccess = $('[data-settings-save-success]');

    const fields = {
        language: $('[data-setting-language]'),
        currency: $('[data-setting-currency]'),
        timezone: $('[data-setting-timezone]'),
        dateFormat: $('[data-setting-date-format]'),

        emailNotifications: $('[data-setting-email]'),
        smsNotifications: $('[data-setting-sms]'),
        promotions: $('[data-setting-promotions]'),
        bookingUpdates: $('[data-setting-booking-updates]'),

        twoFactor: $('[data-setting-two-factor]')
    };

    const request = async (method, path, body) => {
        if (!api?.[method]) {
            throw new Error('The API client is unavailable.');
        }

        const response = await api[method](path, body);

        if (response?.success === false) {
            throw new Error(
                response.message || 'Settings request failed.'
            );
        }

        return response?.data ?? response ?? {};
    };

    function setField(field, value) {
        if (!field || value === undefined || value === null) {
            return;
        }

        if (field.type === 'checkbox') {
            field.checked = Boolean(value);
        } else {
            field.value = String(value);
        }
    }

    function getPayload() {
        const payload = {};

        Object.entries(fields).forEach(([key, field]) => {
            if (!field || key === 'twoFactor') return;

            payload[key] = field.type === 'checkbox'
                ? field.checked
                : field.value;
        });

        return payload;
    }

    async function load() {
        if (loading) loading.hidden = false;
        if (loadError) loadError.hidden = true;

        try {
            const result = await request(
                'get',
                '/customer/preferences'
            );

            const preferences = result.preferences || result;

            Object.entries(fields).forEach(([key, field]) => {
                setField(field, preferences[key]);
            });

            const showRow = (selector, visible) => {
                const row = $(selector);
                if (row) row.hidden = !visible;
            };

            showRow(
                '[data-setting-email-row]',
                Boolean(fields.emailNotifications)
            );

            showRow(
                '[data-setting-sms-row]',
                Boolean(fields.smsNotifications)
            );

            showRow(
                '[data-setting-promotions-row]',
                Boolean(fields.promotions)
            );

            showRow(
                '[data-setting-booking-updates-row]',
                Boolean(fields.bookingUpdates)
            );

            showRow(
                '[data-two-factor-setting]',
                preferences.twoFactor !== undefined &&
                Boolean(fields.twoFactor)
            );

            if (loading) loading.hidden = true;
        } catch (error) {
            if (loading) loading.hidden = true;

            if (loadError) {
                loadError.hidden = false;

                const paragraph = loadError.querySelector('p');
                if (paragraph) {
                    paragraph.textContent = error.message;
                }
            }
        }
    }

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (saveError) saveError.hidden = true;
        if (saveSuccess) saveSuccess.hidden = true;

        try {
            if (saveButton) saveButton.disabled = true;

            await request(
                'put',
                '/customer/preferences',
                getPayload()
            );

            if (saveSuccess) saveSuccess.hidden = false;

            const message = $('[data-settings-save-success-message]');

            if (message) {
                message.textContent =
                    'Your preferences have been saved.';
            }
        } catch (error) {
            if (saveError) saveError.hidden = false;

            const message = $('[data-settings-save-error-message]');

            if (message) {
                message.textContent = error.message;
            }
        } finally {
            if (saveButton) saveButton.disabled = false;
        }
    });

    $('[data-retry-settings]')?.addEventListener(
        'click',
        load
    );

    // Sign out
    $('[data-sign-out]')?.addEventListener('click', () => {
        const dialog = $('[data-signout-dialog]');

        if (dialog?.showModal) {
            dialog.showModal();
        }
    });

    $('[data-confirm-sign-out]')?.addEventListener(
        'click',
        async () => {
            try {
                if (auth?.logout) {
                    await auth.logout();
                } else if (auth?.signOut) {
                    await auth.signOut();
                } else {
                    throw new Error(
                        'The authentication sign-out method is unavailable.'
                    );
                }
            } catch (error) {
                const box = $('[data-account-action-error]');
                if (box) box.hidden = false;

                const message = $('[data-account-action-error-message]');
                if (message) {
                    message.textContent = error.message;
                }
            }
        }
    );

    // Account deletion request
    $('[data-open-account-deletion]')?.addEventListener(
        'click',
        () => {
            const dialog = $('[data-deletion-dialog]');

            if (dialog?.showModal) {
                dialog.showModal();
            }
        }
    );

    $('[data-confirm-account-deletion]')?.addEventListener(
        'click',
        async () => {
            const confirmation =
                $('[data-deletion-confirmation]')?.value.trim();

            if (confirmation !== 'DELETE') {
                const box = $('[data-account-action-error]');
                if (box) box.hidden = false;

                const message = $('[data-account-action-error-message]');
                if (message) {
                    message.textContent =
                        'Type DELETE exactly to confirm this request.';
                }

                return;
            }

            try {
                await request(
                    'post',
                    '/customer/account/deletion-request',
                    { confirmation }
                );

                const box = $('[data-account-action-success]');
                if (box) box.hidden = false;

                const message = $('[data-account-action-success-message]');
                if (message) {
                    message.textContent =
                        'Your account deletion request has been submitted for review.';
                }

                $('[data-deletion-dialog]')?.close?.();
            } catch (error) {
                const box = $('[data-account-action-error]');
                if (box) box.hidden = false;

                const message = $('[data-account-action-error-message]');
                if (message) {
                    message.textContent = error.message;
                }
            }
        }
    );

    await load();

    return {
        refresh: load
    };
}
