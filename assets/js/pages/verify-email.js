
/* =========================================================
   SIR KONG RIDES — JS
   verify-email.js
   Customer email verification controller
   ========================================================= */

export function initVerifyEmailPage({ auth } = {}) {
    const $ = (selector) => document.querySelector(selector);

    const emailDisplay = $("[data-verification-email]");
    const status = $("[data-verification-status]");
    const error = $("[data-verification-error]");
    const success = $("[data-verification-success]");
    const resendButton = $('[data-action="resend-verification-email"]');
    const checkButton = $('[data-action="check-email-verification"]');
    const changeButton = $('[data-action="change-verification-email"]');

    const params = new URLSearchParams(window.location.search);
    const emailFromUrl = params.get("email") || "";

    let resendInProgress = false;
    let checkingInProgress = false;
    let cooldownUntil = 0;
    let cooldownInterval = null;

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(element, value) {
        if (element) element.textContent = value || "";
    }

    function getCurrentUser() {
        return typeof auth?.getCurrentUser === "function"
            ? auth.getCurrentUser()
            : null;
    }

    function displayEmail() {
        const user = getCurrentUser();
        const address = user?.email || emailFromUrl;

        if (!emailDisplay) return;

        if (!address) {
            emailDisplay.textContent = "your registered email address";
            return;
        }

        const [local, domain] = address.split("@");

        if (!domain) {
            emailDisplay.textContent = "your registered email address";
            return;
        }

        const maskedLocal = local.length <= 2
            ? `${local.charAt(0)}***`
            : `${local.slice(0, 2)}***`;

        emailDisplay.textContent = `${maskedLocal}@${domain}`;
    }

    function setBusy(button, busy) {
        if (button) button.disabled = busy;
    }

    function startCooldown(seconds = 60) {
        cooldownUntil = Date.now() + seconds * 1000;

        if (cooldownInterval) {
            clearInterval(cooldownInterval);
        }

        const update = () => {
            const remaining = Math.max(
                0,
                Math.ceil((cooldownUntil - Date.now()) / 1000)
            );

            if (resendButton) {
                resendButton.disabled = remaining > 0;
                resendButton.dataset.remaining = String(remaining);
            }

            if (remaining <= 0 && cooldownInterval) {
                clearInterval(cooldownInterval);
                cooldownInterval = null;
            }
        };

        update();
        cooldownInterval = setInterval(update, 1000);
    }

    async function checkVerification() {
        if (checkingInProgress) return;

        show(error, false);
        show(success, false);

        if (typeof auth?.reloadCurrentUser !== "function") {
            message(
                error,
                "Email verification status cannot be checked right now."
            );
            show(error, true);
            return;
        }

        checkingInProgress = true;
        setBusy(checkButton, true);
        message(status, "Checking verification status…");

        try {
            const result = await auth.reloadCurrentUser();

            const verified =
                result?.emailVerified === true ||
                getCurrentUser()?.emailVerified === true;

            if (verified) {
                show(success, true);
                message(success, "Your email address has been verified.");

                message(status, "Verification confirmed.");

                const continueButton = $(
                    '[data-action="continue-after-verification"]'
                );

                if (continueButton) {
                    continueButton.hidden = false;
                }
            } else {
                show(error, true);
                message(
                    error,
                    "Your email is not verified yet. Open the verification link sent to your inbox and check again."
                );
                message(status, "");
            }
        } catch (err) {
            show(error, true);
            message(
                error,
                "We could not check your verification status. Please try again."
            );
            message(status, "");
            console.error("Verification check failed:", err?.code || "error");
        } finally {
            checkingInProgress = false;
            setBusy(checkButton, false);
        }
    }

    async function resendVerification() {
        if (resendInProgress || Date.now() < cooldownUntil) return;

        show(error, false);
        show(success, false);

        if (typeof auth?.sendEmailVerification !== "function") {
            show(error, true);
            message(
                error,
                "Email verification resend is not configured yet."
            );
            return;
        }

        resendInProgress = true;
        setBusy(resendButton, true);
        message(status, "Sending verification email…");

        try {
            await auth.sendEmailVerification();

            show(success, true);
            message(
                success,
                "A verification email has been requested. Check your inbox and spam folder."
            );
            message(status, "Request submitted.");

            startCooldown(60);
        } catch (err) {
            show(error, true);
            message(
                error,
                err?.code === "auth/too-many-requests"
                    ? "Too many requests. Please wait before trying again."
                    : "We could not resend the verification email. Please try again later."
            );

            message(status, "");
            console.error(
                "Verification email resend failed:",
                err?.code || "error"
            );
        } finally {
            resendInProgress = false;

            if (Date.now() >= cooldownUntil) {
                setBusy(resendButton, false);
            }
        }
    }

    function changeEmail() {
        // Changing an account email must be handled through the
        // authenticated account flow, not by changing a URL parameter.
        if (typeof auth?.changeEmail !== "function") {
            show(error, true);
            message(
                error,
                "To change your email address, please contact customer support."
            );
            return;
        }

        window.location.href = "settings.html";
    }

    resendButton?.addEventListener("click", resendVerification);
    checkButton?.addEventListener("click", checkVerification);
    changeButton?.addEventListener("click", changeEmail);

    const continueButton = $(
        '[data-action="continue-after-verification"]'
    );

    continueButton?.addEventListener("click", async () => {
        const user = getCurrentUser();

        if (user?.emailVerified === true) {
            window.location.replace("dashboard.html");
        } else {
            await checkVerification();
        }
    });

    displayEmail();

    // Check once when the page opens. The backend/auth provider remains
    // authoritative for the verification state.
    if (getCurrentUser()) {
        checkVerification();
    }

    return {
        check: checkVerification,
        resend: resendVerification,

        destroy() {
            if (cooldownInterval) {
                clearInterval(cooldownInterval);
            }
        }
    };
}

export default initVerifyEmailPage;
