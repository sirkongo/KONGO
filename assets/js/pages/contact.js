
/* =========================================================
   SIR KONG RIDES — JS
   contact.js
   Public contact and enquiry controller
   ========================================================= */

export function initContactPage({ api } = {}) {
    const form = document.getElementById("contact-form");
    const status = document.getElementById("contact-form-status");
    const success = document.getElementById("contact-success");
    const error = document.getElementById("contact-error");
    const submit = document.querySelector(
        '[data-action="submit-contact-form"]'
    );

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(element, text) {
        if (element) element.textContent = text;
    }

    function validEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function readForm() {
        return {
            fullName: form.elements.namedItem("fullName")?.value.trim(),
            email: form.elements.namedItem("email")?.value.trim(),
            phone: form.elements.namedItem("phone")?.value.trim(),
            subject: form.elements.namedItem("subject")?.value.trim(),
            message: form.elements.namedItem("message")?.value.trim(),
            privacyConsent:
                form.elements.namedItem("privacyConsent")?.checked === true
        };
    }

    function validate(data) {
        if (!data.fullName || data.fullName.length < 2) {
            return "Enter your full name.";
        }

        if (!validEmail(data.email)) {
            return "Enter a valid email address.";
        }

        if (!data.subject) return "Enter a subject.";
        if (!data.message || data.message.length < 10) {
            return "Please provide a little more detail in your message.";
        }

        if (!data.privacyConsent) {
            return "Please accept the privacy notice before submitting.";
        }

        return "";
    }

    async function submitForm(event) {
        event.preventDefault();

        show(success, false);
        show(error, false);

        const data = readForm();
        const validationError = validate(data);

        if (validationError) {
            show(error, true);
            message(error, validationError);
            return;
        }

        if (!api?.post) {
            show(error, true);
            message(error, "The contact service is not currently available. Please try again later.");
            return;
        }

        if (submit) submit.disabled = true;
        message(status, "Sending your message…");

        try {
            const response = await api.post("/public/contact", data);

            if (response?.success === false) {
                throw new Error(response.message || "Message could not be sent.");
            }

            form.reset();
            show(success, true);
            message(status, "Your message has been submitted.");
        } catch (err) {
            show(error, true);
            message(
                error,
                err?.message || "We could not submit your message. Please try again."
            );
            message(status, "");
        } finally {
            if (submit) submit.disabled = false;
        }
    }

    form?.addEventListener("submit", submitForm);

    return {
        destroy() {
            form?.removeEventListener("submit", submitForm);
        }
    };
}

export default initContactPage;
