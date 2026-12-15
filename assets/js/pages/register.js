
/* =========================================================
   SIR KONG RIDES — JS
   register.js
   Customer registration controller
   ========================================================= */

export function initRegisterPage({ auth } = {}) {
    const form = document.getElementById("register-form");
    const error = document.getElementById("register-error");
    const status = document.getElementById("register-form-status") ||
        document.getElementById("register-status");
    const loading = document.getElementById("register-loading");
    const submit = form?.querySelector('[data-action="register"]');

    const field = (name) => form?.elements?.namedItem(name);

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(element, value) {
        if (element) element.textContent = value || "";
    }

    function setBusy(busy) {
        if (submit) submit.disabled = busy;
        show(loading, busy);
        form?.setAttribute("aria-busy", String(busy));
    }

    function validate(data) {
        if (!data.firstName || data.firstName.length < 2) {
            return "Enter your first name.";
        }

        if (!data.lastName || data.lastName.length < 2) {
            return "Enter your last name.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            return "Enter a valid email address.";
        }

        if (data.password.length < 12 || data.password.length > 128) {
            return "Your password must contain between 12 and 128 characters.";
        }

        if (!/[A-Z]/.test(data.password) ||
            !/[a-z]/.test(data.password) ||
            !/[0-9]/.test(data.password)) {
            return "Use uppercase and lowercase letters and at least one number.";
        }

        if (data.password !== data.confirmPassword) {
            return "Your passwords do not match.";
        }

        if (!data.termsAccepted || !data.privacyAccepted) {
            return "Accept the Terms and Privacy Policy to continue.";
        }

        return "";
    }

    async function handleSubmit(event) {
        event.preventDefault();

        show(error, false);
        message(status, "");

        const data = {
            firstName: field("firstName")?.value.trim() || "",
            lastName: field("lastName")?.value.trim() || "",
            email: field("email")?.value.trim() || "",
            phone: field("phone")?.value.trim() || "",
            country: field("country")?.value.trim() || "",
            password: field("password")?.value || "",
            confirmPassword: field("confirmPassword")?.value || "",
            termsAccepted: field("termsAccepted")?.checked === true,
            privacyAccepted: field("privacyAccepted")?.checked === true
        };

        const validationError = validate(data);

        if (validationError) {
            show(error, true);
            message(error, validationError);
            return;
        }

        if (typeof auth?.register !== "function") {
            show(error, true);
            message(error, "Registration is not configured yet. Please try again later.");
            return;
        }

        setBusy(true);

        try {
            const result = await auth.register({
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                password: data.password,
                confirmPassword: data.confirmPassword
            });

            if (!result || result.success === false) {
                throw result?.error || new Error("Registration was not confirmed.");
            }

            message(status, "Your account has been created. You can now sign in.");

            // Registration does not create a session; continue to login.
            const loginUrl = new URL("login.html", window.location.href);
            loginUrl.searchParams.set("registered", "1");
            window.location.replace(loginUrl.toString());
        } catch (err) {
            const code = err?.code || "";

            const known = {
                "EMAIL_ALREADY_EXISTS": "An account with this email already exists.",
                "INVALID_EMAIL": "Enter a valid email address.",
                "INVALID_CREDENTIALS": "Check your registration details.",
                "TOO_MANY_REQUESTS": "Too many attempts. Please wait and try again."
            };

            show(error, true);
            message(
                error,
                known[code] || err?.message ||
                "We could not create your account. Please review your details and try again."
            );
        } finally {
            setBusy(false);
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
            : toggle.parentElement?.querySelector('input[type="password"], input[type="text"]');

        if (!input) return;

        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        toggle.setAttribute("aria-pressed", String(visible));
    });

    return {
        destroy() {
            form?.removeEventListener("submit", handleSubmit);
        }
    };
}

export default initRegisterPage;
