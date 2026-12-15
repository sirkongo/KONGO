
/* =========================================================
   SIR KONG RIDES — JS
   forgot-password.js
   Password recovery request controller
   ========================================================= */

export function initForgotPasswordPage({ auth } = {}) {
    const form = document.getElementById("forgot-password-form");
    const email = document.getElementById("forgot-password-email");
    const error = document.getElementById("forgot-password-error");
    const success = document.getElementById("forgot-password-success");
    const status = document.getElementById("forgot-password-status");
    const loading = document.getElementById("forgot-password-loading");
    const submit = form?.querySelector('[data-action="request-password-reset"]');

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function setMessage(element, value) {
        if (element) element.textContent = value || "";
    }

    async function handleSubmit(event) {
        event.preventDefault();

        show(error, false);
        show(success, false);
        setMessage(status, "");

        const address = email?.value.trim() || "";

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
            show(error, true);
            setMessage(error, "Enter a valid email address.");
            return;
        }

        if (typeof auth?.sendPasswordResetEmail !== "function") {
            show(error, true);
            setMessage(error, "Password recovery is not configured yet.");
            return;
        }

        if (submit) submit.disabled = true;
        show(loading, true);

        try {
            await auth.sendPasswordResetEmail(address);

            // Privacy-safe response: do not reveal whether an account exists.
            show(success, true);
            setMessage(
                success,
                "If an account exists for that email address, password reset instructions will be sent."
            );
            setMessage(status, "Request submitted.");
        } catch (err) {
            // Avoid exposing account existence through provider errors.
            show(success, true);
            setMessage(
                success,
                "If an account exists for that email address, password reset instructions will be sent."
            );
            setMessage(status, "Request submitted.");

            console.error(
                "Password reset request could not be completed:",
                err?.code || "request_error"
            );
        } finally {
            if (submit) submit.disabled = false;
            show(loading, false);
        }
    }

    form?.addEventListener("submit", handleSubmit);

    return {
        destroy() {
            form?.removeEventListener("submit", handleSubmit);
        }
    };
}

export default initForgotPasswordPage;
