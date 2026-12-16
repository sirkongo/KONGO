
/* =========================================================
   SIR KONG RIDES — JS
   register.js
   Customer registration controller
   ========================================================= */


// ISO 3166-1 country/region codes used to populate the registration selector.
const COUNTRY_CODES = "AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW".split(" ");

function populateCountryOptions() {
    const select = document.getElementById("register-country");
    if (!select || select.dataset.countriesLoaded === "true") return;

    const selectedValue = select.value;
    const displayNames = typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames(["en"], { type: "region" })
        : null;

    const countries = COUNTRY_CODES.map((code) => ({
        code,
        name: displayNames?.of(code) || code
    })).sort((a, b) => a.name.localeCompare(b.name));

    const fragment = document.createDocumentFragment();

    for (const country of countries) {
        const option = document.createElement("option");
        option.value = country.code;
        option.textContent = country.name;
        fragment.appendChild(option);
    }

    select.appendChild(fragment);
    select.dataset.countriesLoaded = "true";

    if (selectedValue) select.value = selectedValue;
}

export function initRegisterPage({ auth } = {}) {
    populateCountryOptions();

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

        if (!data.phone) {
            return "Enter your phone number.";
        }

        if (!data.country) {
            return "Select your country.";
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
                phone: data.phone,
                country: data.country,
                password: data.password,
                confirmPassword: data.confirmPassword,
                termsAccepted: data.termsAccepted,
                privacyAccepted: data.privacyAccepted
            });

            if (!result || result.success === false) {
                throw result?.error || new Error("Registration was not confirmed.");
            }

            // Registration creates the account; sign in immediately so the
            // dashboard receives an authenticated session and access token.
            await auth.login({
                email: data.email,
                password: data.password
            });

            if (!auth.isAuthenticated) {
                throw new Error(
                    "Your account was created, but automatic sign-in failed. Please sign in."
                );
            }

            message(status, "Your account has been created. Redirecting to your dashboard…");
            window.location.replace(new URL("dashboard.html", window.location.href).toString());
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

    return {
        destroy() {
            form?.removeEventListener("submit", handleSubmit);
        }
    };
}

export default initRegisterPage;
