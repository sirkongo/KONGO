/* =========================================================
   SIR KONG RIDES — Public contact page controller

   The supplied backend exposes authenticated customer support
   tickets, but no anonymous public contact/enquiry endpoint.
   Do not post to the nonexistent /public/contact route.
   ========================================================= */

export function initContactPage() {
    const form = document.getElementById("contact-form");
    const status = document.getElementById("contact-form-status");
    const success = document.getElementById("contact-success");
    const error = document.getElementById("contact-error");
    const submit = document.querySelector('[data-action="submit-contact-form"]');

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function message(element, text) {
        if (element) {
            const target = element.querySelector("[data-content]") || element;
            target.textContent = text;
        }
    }

    function validEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function readForm() {
        if (!form) return {};
        return {
            fullName: form.elements.namedItem("fullName")?.value.trim() || "",
            email: form.elements.namedItem("email")?.value.trim() || "",
            subject: form.elements.namedItem("subject")?.value.trim() || "",
            message: form.elements.namedItem("message")?.value.trim() || "",
            privacyConsent: form.elements.namedItem("privacyConsent")?.checked === true
        };
    }

    function validate(data) {
        if (!data.fullName || data.fullName.length < 2) return "Enter your full name.";
        if (!validEmail(data.email)) return "Enter a valid email address.";
        if (!data.subject) return "Enter a subject.";
        if (data.message.length < 10) return "Please provide a little more detail in your message.";
        if (!data.privacyConsent) return "Please accept the privacy notice before submitting.";
        return "";
    }

    function submitForm(event) {
        event.preventDefault();
        show(success, false);
        show(error, false);

        const validationError = validate(readForm());
        if (validationError) {
            show(error, true);
            message(error, validationError);
            message(status, "");
            return;
        }

        // There is no public contact endpoint in src/routes/index.js.
        // The authenticated /support endpoint is not a safe substitute.
        show(error, true);
        message(error, "The online contact form is not connected yet. Please use one of the approved contact channels displayed on this page.");
        message(status, "Your message has not been sent.");
    }

    form?.addEventListener("submit", submitForm);

    return {
        destroy() {
            form?.removeEventListener("submit", submitForm);
        }
    };
}

export default initContactPage;
