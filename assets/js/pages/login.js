/* =========================================================
   SIR KONG RIDES — JS
   File: assets/js/pages/login.js
   Customer login controller
   ========================================================= */

import { getSafeAppReturnUrl } from "../config.js";

export function initLoginPage({ auth } = {}) {
    const form = document.getElementById("login-form");
    const email = document.getElementById("login-identifier");
    const password = document.getElementById("login-password");
    const error = document.getElementById("login-error");
    const status = document.getElementById("login-form-status");
    const loading = document.getElementById("login-loading");
    const accountStatus = document.getElementById("login-account-status");
    const submit = form?.querySelector('[data-action="login"]');

    const passwordToggles = document.querySelectorAll(
        '[data-action="toggle-password"]'
    );

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function setMessage(element, value) {
        if (element) element.textContent = value || "";
    }

    function setBusy(busy) {
        if (submit) submit.disabled = busy;
        show(loading, busy);

        if (form) {
            form.setAttribute("aria-busy", String(busy));
        }
    }

    function friendlyError(err) {
        const code = err?.code || "";

        const messages = {
            "auth/invalid-credential": "The email or password is incorrect.",
            "auth/user-not-found": "The email or password is incorrect.",
            "auth/wrong-password": "The email or password is incorrect.",
            "auth/invalid-email": "Enter a valid email address.",
            "auth/too-many-requests": "Too many attempts. Please wait and try again.",
            "auth/user-disabled": "This account is currently disabled."
        };

        return messages[code] ||
            err?.message ||
            "We could not sign you in. Please check your details and try again.";
    }

    function getReturnDestination() {
        const params = new URLSearchParams(window.location.search);
        const returnTo = params.get("returnTo");

        return getSafeAppReturnUrl(returnTo, "dashboard.html");
    }

    /* =====================================================
       PASSWORD VISIBILITY TOGGLE
       ===================================================== */

    function handlePasswordToggle(event) {
        const target = event.target instanceof Element
            ? event.target
            : event.target?.parentElement;

        const toggle = target?.closest(
            '[data-action="toggle-password"]'
        );

        if (!toggle || !password) return;

        // Prevent the button from submitting the login form.
        event.preventDefault();
        event.stopPropagation();

        const isCurrentlyHidden = password.type === "password";

        password.type = isCurrentlyHidden ? "text" : "password";

        toggle.type = "button";

        toggle.setAttribute(
            "aria-pressed",
            String(isCurrentlyHidden)
        );

        toggle.setAttribute(
            "aria-label",
            isCurrentlyHidden ? "Hide password" : "Show password"
        );

        toggle.setAttribute(
            "title",
            isCurrentlyHidden ? "Hide password" : "Show password"
        );

        password.focus();
    }

    passwordToggles.forEach((toggle) => {
        // Ensure visibility buttons never submit the form.
        if (toggle instanceof HTMLButtonElement) {
            toggle.type = "button";
        }

        toggle.setAttribute("aria-pressed", "false");
    });

    document.addEventListener("click", handlePasswordToggle);

    /* =====================================================
       LOGIN SUBMISSION
       ===================================================== */

    async function handleSubmit(event) {
        event.preventDefault();

        show(error, false);
        show(accountStatus, false);
        setMessage(status, "");

        const identifier = email?.value.trim() || "";
        const secret = password?.value || "";

        if (!identifier || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
            show(error, true);
            setMessage(error, "Enter a valid email address.");
            email?.focus();
            return;
        }

        if (!secret) {
            show(error, true);
            setMessage(error, "Enter your password.");
            password?.focus();
            return;
        }

        if (typeof auth?.login !== "function") {
            show(error, true);
            setMessage(error, "Login is not configured yet. Please try again later.");
            return;
        }

        setBusy(true);

        try {
            const result = await auth.login({
                email: identifier,
                password: secret
            });

            if (!result || result.success === false) {
                throw result?.error || new Error("Login was not confirmed.");
            }

            if (!auth.isAuthenticated) {
                throw new Error(
                    "Your login could not be confirmed. Please try again."
                );
            }

            setMessage(status, "Login successful. Redirecting…");

            window.location.replace(getReturnDestination());

        } catch (err) {
            show(error, true);
            setMessage(error, friendlyError(err));

        } finally {
            setBusy(false);
        }
    }

    /* =====================================================
       REGISTRATION MESSAGE
       ===================================================== */

    const query = new URLSearchParams(window.location.search);

    if (query.get("registered") === "1") {
        setMessage(
            status,
            "Your account has been created. Sign in to continue."
        );
    }

    /* =====================================================
       EVENT LISTENERS
       ===================================================== */

    form?.addEventListener("submit", handleSubmit);

    return {
        destroy() {
            form?.removeEventListener("submit", handleSubmit);

            document.removeEventListener(
                "click",
                handlePasswordToggle
            );
        }
    };
}

export default initLoginPage;
