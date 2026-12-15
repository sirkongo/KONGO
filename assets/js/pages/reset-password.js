
/* =========================================================
   SIR KONG RIDES — JS
   reset-password.js
   Password reset completion controller
   ========================================================= */

export function initResetPasswordPage({ auth } = {}) {
    const form = document.getElementById("reset-password-form");
    const password = document.getElementById("reset-new-password");
    const confirm = document.getElementById("reset-confirm-password");

    const error = document.getElementById("reset-password-error");
    const status = document.getElementById("reset-password-status");
    const success = document.getElementById("reset-password-success");
    const loading = document.getElementById("reset-password-loading");

    const invalid = document.getElementById("reset-token-invalid");
    const expired = document.getElementById("reset-token-expired");
    const tokenLoading = document.getElementById("reset-token-loading");

    const submit = form?.querySelector('[data-action="reset-password"]');

    const params = new URLSearchParams(window.location.search);
    const actionCode = params.get("token") || params.get("oobCode");

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(element, value) {
        if (element) element.textContent = value || "";
    }

    function validPassword(value) {
        return value.length >= 12 && value.length <= 128 &&
            /[A-Z]/.test(value) &&
            /[a-z]/.test(value) &&
            /[0-9]/.test(value);
    }

    async function validateToken() {
        show(tokenLoading, false);
        show(invalid, !actionCode);
        show(expired, false);
        const tokenValid = typeof actionCode === "string" &&
            actionCode.length >= 20 && actionCode.length <= 4096;
        show(invalid, !tokenValid);
        if (!tokenValid && submit) submit.disabled = true;
        return tokenValid;
    }

    async function handleSubmit(event) {
        event.preventDefault();

        show(error, false);
        show(success, false);
        message(status, "");

        const newPassword = password?.value || "";
        const confirmation = confirm?.value || "";

        if (!validPassword(newPassword)) {
            show(error, true);
            message(
                error,
                "Use 12–128 characters, including uppercase and lowercase letters and a number."
            );
            return;
        }

        if (newPassword !== confirmation) {
            show(error, true);
            message(error, "Your passwords do not match.");
            return;
        }

        if (!actionCode || typeof auth?.resetPassword !== "function") {
            show(error, true);
            message(error, "The password reset link is invalid or unavailable.");
            return;
        }

        if (submit) submit.disabled = true;
        show(loading, true);

        try {
            await auth.resetPassword({ token: actionCode, newPassword, confirmPassword: confirmation });

            form.reset();
            show(success, true);
            message(status, "Your password has been changed.");
        } catch (err) {
            const isExpired = err?.code === "INVALID_RESET_TOKEN";
            show(isExpired ? expired : error, true);

            if (!isExpired) {
                message(
                    error,
                    err?.message || "The password could not be changed. Check the link and try again."
                );
            }
        } finally {
            show(loading, false);
            if (submit) submit.disabled = false;
        }
    }

    form?.addEventListener("submit", handleSubmit);

    document.addEventListener("click", (event) => {
        const toggle = event.target.closest(
            '[data-action="toggle-password"]'
        );

        if (!toggle) return;

        const targetId = toggle.dataset.target;
        const input = targetId
            ? document.getElementById(targetId)
            : toggle.parentElement?.querySelector("input");

        if (!input) return;

        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        toggle.setAttribute("aria-pressed", String(visible));
    });

    validateToken();

    return {
        destroy() {
            form?.removeEventListener("submit", handleSubmit);
        }
    };
}

export default initResetPasswordPage;
