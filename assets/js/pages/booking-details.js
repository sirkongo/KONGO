/* =========================================================
   SIR KONG RIDES — Booking details controller
   Retrieves the saved booking, enriches the vehicle snapshot,
   and retrieves the linked payment when one exists.
   Existing page IDs and data hooks are preserved.
========================================================= */

export default async function initBookingDetails({ api } = {}) {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const params = new URLSearchParams(location.search);
    const id = params.get("id") || params.get("bookingId");

    const loading = $("[data-loading-state]");
    const errorBox = $("[data-error-state]");
    const notFound = $("[data-not-found-state]");
    const unauthorized = $("[data-unauthorized-state]");
    const content = $("[data-booking-details-content]");
    const cancelButton = $("[data-cancel-booking]");
    const continueButton = $("[data-continue-booking]");
    const detailsGrid = $(".details-grid");
    const priceBreakdown = $("[data-booking-price-breakdown]");

    let currentBooking = null;

    const request = async (method, path, body) => {
        if (!api?.[method]) {
            throw new Error("The API client is unavailable.");
        }

        const result = method === "get" || method === "delete"
            ? await api[method](path)
            : await api[method](path, body);

        // The shared API client already unwraps { success, data } responses.
        return result?.data ?? result ?? {};
    };

    const text = (value, fallback = "—") => {
        if (value === undefined || value === null || value === "") {
            return fallback;
        }

        if (typeof value === "object") {
            return JSON.stringify(value);
        }

        return String(value);
    };

    const set = (selector, value, fallback = "—") => {
        const element = $(selector);

        if (element) {
            element.textContent = text(value, fallback);
        }
    };

    const firstValue = (...values) =>
        values.find(value =>
            value !== undefined &&
            value !== null &&
            value !== ""
        );

    const formatDate = value => {
        if (!value) return "—";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric"
            });
    };

    const formatTime = value => {
        if (!value) return "—";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });
    };

    const formatDateTime = value => {
        if (!value) return "—";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleString();
    };

    function formatMinor(value, currency = "UGX") {
        if (
            value === undefined ||
            value === null ||
            !Number.isFinite(Number(value))
        ) {
            return "—";
        }

        const code = /^[A-Z]{3}$/.test(String(currency))
            ? currency
            : "UGX";

        const digits = new Intl.NumberFormat("en", {
            style: "currency",
            currency: code
        }).resolvedOptions().maximumFractionDigits;

        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: code,
            minimumFractionDigits: 0,
            maximumFractionDigits: digits
        }).format(Number(value) / (10 ** digits));
    }

    function addDetailRow(label, value, key) {
        if (
            !detailsGrid ||
            value === undefined ||
            value === null ||
            value === ""
        ) {
            return;
        }

        const row = document.createElement("div");
        row.className = "details-grid__item";
        row.dataset.generatedBookingDetail = key;

        const term = document.createElement("dt");
        term.textContent = label;

        const description = document.createElement("dd");
        description.textContent = text(value);

        row.append(term, description);
        detailsGrid.append(row);
    }

    function addPriceRow(label, amount, currency, key) {
        if (
            !priceBreakdown ||
            amount === undefined ||
            amount === null
        ) {
            return;
        }

        const row = document.createElement("div");
        row.className = "price-breakdown__row";
        row.dataset.generatedBookingPrice = key;

        const term = document.createElement("dt");
        term.textContent = label;

        const description = document.createElement("dd");
        description.textContent = formatMinor(amount, currency);

        row.append(term, description);

        const totalRow = $(".price-breakdown__row--total", priceBreakdown);

        priceBreakdown.insertBefore(row, totalRow || null);
    }

    function clearGeneratedRows() {
        $$(
            "[data-generated-booking-detail], " +
            "[data-generated-booking-price]"
        ).forEach(element => element.remove());
    }

    function vehicleImageUrl(vehicle, booking) {
        const images = Array.isArray(vehicle.images)
            ? vehicle.images
            : [];

        const primary = images.find(item =>
            item &&
            typeof item === "object" &&
            item.isPrimary &&
            item.url
        ) || images.find(item =>
            item &&
            typeof item === "object" &&
            item.url
        ) || images.find(item =>
            typeof item === "string" && item
        );

        const selected =
            primary ||
            vehicle.imageUrl ||
            vehicle.coverImage ||
            booking.vehicleImage;

        const url = typeof selected === "string"
            ? selected
            : selected?.url;

        return typeof url === "string" &&
            /^(https?:\/\/|\/)/i.test(url.trim())
            ? url.trim()
            : "";
    }

    /* =====================================================
       BOOKING EXPIRY
    ===================================================== */

    function getBookingExpiryTimestamp(booking = {}) {
        const raw = firstValue(
            booking.holdExpiresAt,
            booking.expiresAt,
            booking.expiryAt,
            booking.timestamps?.expiresAt
        );

        if (raw === undefined || raw === null || raw === "") {
            const createdAt = Date.parse(
                booking.createdAt ||
                booking.timestamps?.createdAt ||
                ""
            );

            return Number.isFinite(createdAt)
                ? createdAt + 60000
                : NaN;
        }

        // Support ISO strings, Unix seconds and milliseconds.
        if (
            typeof raw === "number" ||
            /^\d+$/.test(String(raw))
        ) {
            const numeric = Number(raw);

            if (!Number.isFinite(numeric)) {
                return NaN;
            }

            return numeric < 1e12
                ? numeric * 1000
                : numeric;
        }

        const parsed = Date.parse(String(raw));

        return Number.isFinite(parsed) ? parsed : NaN;
    }

    function canContinueBooking(booking = {}) {
        const status = String(booking.status || "")
            .trim()
            .toLowerCase();

        const expiry = getBookingExpiryTimestamp(booking);

        return (
            ["pending", "awaiting_payment"].includes(status) &&
            Number.isFinite(expiry) &&
            expiry > Date.now()
        );
    }

    /* =====================================================
       RENDER BOOKING DETAILS
    ===================================================== */

    function render(booking, vehicle = {}, payment = null) {
        currentBooking = booking;
        clearGeneratedRows();

        const snapshot = booking.vehicleSnapshot || {};
        const mergedVehicle = { ...snapshot, ...vehicle };
        const price = booking.priceSnapshot || {};

        const currency =
            price.currency ||
            booking.currency ||
            "UGX";

        const pickupAt =
            booking.pickupAt ||
            booking.pickupDate;

        const returnAt =
            booking.returnAt ||
            booking.returnDate;

        const vehicleName = firstValue(
            mergedVehicle.displayName,
            mergedVehicle.name,
            booking.vehicleName,
            [
                mergedVehicle.brand || mergedVehicle.make,
                mergedVehicle.model
            ].filter(Boolean).join(" ")
        );

        set(
            "[data-booking-reference]",
            firstValue(
                booking.bookingReference,
                booking.reference,
                booking.bookingId,
                booking.id
            )
        );

        set(
            "[data-booking-status]",
            String(booking.status || "unknown")
                .replaceAll("_", " ")
                .replace(/^\w/, character => character.toUpperCase())
        );

        set(
            "[data-booking-vehicle-name]",
            vehicleName,
            "Vehicle"
        );

        set(
            "[data-booking-vehicle-category]",
            firstValue(
                mergedVehicle.categoryName,
                mergedVehicle.category?.name,
                mergedVehicle.category,
                mergedVehicle.categoryId,
                booking.category
            )
        );

        set(
            "[data-booking-vehicle-specifications]",
            [
                mergedVehicle.year,
                mergedVehicle.transmission,
                mergedVehicle.fuelType,
                mergedVehicle.engineCapacity,
                mergedVehicle.capacity?.passengers
                    ? `${mergedVehicle.capacity.passengers} seats`
                    : null,
                mergedVehicle.description
            ].filter(Boolean).join(" · ")
        );

        const image = $("[data-booking-vehicle-image]");
        const imageUrl = vehicleImageUrl(mergedVehicle, booking);

        if (image) {
            if (imageUrl) {
                image.src = imageUrl;
            }

            image.alt = `${text(vehicleName, "Booked vehicle")} image`;
        }

        set(
            "[data-booking-pickup-date]",
            formatDate(pickupAt)
        );

        set(
            "[data-booking-pickup-time]",
            pickupAt
                ? formatTime(pickupAt)
                : booking.pickupTime
        );

        set(
            "[data-booking-return-date]",
            formatDate(returnAt)
        );

        set(
            "[data-booking-return-time]",
            returnAt
                ? formatTime(returnAt)
                : booking.returnTime
        );

        set(
            "[data-booking-pickup-location]",
            booking.pickupLocation
        );

        set(
            "[data-booking-return-location]",
            booking.returnLocation
        );

        /* Pricing */

        const subtotal = firstValue(
            price.subtotalMinor,
            price.baseSubtotalMinor,
            booking.rentalAmountMinor
        );

        const fees = firstValue(
            price.feesMinor,
            price.additionalFeesMinor,
            Number(price.taxMinor || 0) +
            Number(price.serviceFeeMinor || 0)
        );

        const discount = firstValue(
            price.discountMinor,
            booking.discountMinor
        );

        const total = firstValue(
            price.totalMinor,
            booking.totalAmountMinor,
            booking.totalMinor
        );

        set(
            "[data-booking-rental-amount]",
            subtotal !== undefined
                ? formatMinor(subtotal, currency)
                : booking.rentalAmount
        );

        set(
            "[data-booking-additional-fees]",
            fees !== undefined
                ? formatMinor(fees, currency)
                : booking.additionalFees
        );

        set(
            "[data-booking-discount]",
            discount !== undefined
                ? formatMinor(discount, currency)
                : booking.discount
        );

        set(
            "[data-booking-total]",
            total !== undefined
                ? formatMinor(total, currency)
                : firstValue(
                    booking.totalAmount,
                    booking.total
                )
        );

        set(
            "[data-booking-payment-status]",
            payment?.status ||
            booking.paymentStatus ||
            "Not available"
        );

        set(
            "[data-booking-action-guidance]",
            booking.customerMessage ||
            booking.statusMessage ||
            "Your booking information is shown above."
        );

        // Display stored pricing components.
        if (
            price.baseSubtotalMinor != null &&
            price.subtotalMinor != null &&
            price.baseSubtotalMinor !== price.subtotalMinor
        ) {
            addPriceRow(
                "Amount before discount",
                price.baseSubtotalMinor,
                currency,
                "base-subtotal"
            );
        }

        if (price.taxMinor != null) {
            addPriceRow(
                "Tax",
                price.taxMinor,
                currency,
                "tax"
            );
        }

        if (price.serviceFeeMinor != null) {
            addPriceRow(
                "Service fee",
                price.serviceFeeMinor,
                currency,
                "service-fee"
            );
        }

        if (Array.isArray(booking.charges)) {
            booking.charges.forEach((charge, index) => {
                if (
                    charge?.amountMinor == null ||
                    [
                        "tax",
                        "service_fee",
                        "vehicle_daily_rate",
                        "rental_duration_discount"
                    ].includes(charge.code)
                ) {
                    return;
                }

                addPriceRow(
                    String(
                        charge.label ||
                        charge.description ||
                        charge.code ||
                        `Charge ${index + 1}`
                    ),
                    charge.amountMinor,
                    currency,
                    `charge-${index}`
                );
            });
        }

        /* Additional booking information */

        addDetailRow(
            "Rental type",
            booking.rentalType === "self_drive"
                ? "Self Drive"
                : booking.rentalType === "with_driver"
                    ? "Car with Driver"
                    : booking.rentalType,
            "rental-type"
        );

        addDetailRow(
            "Booking created",
            formatDateTime(booking.createdAt),
            "created-at"
        );

        addDetailRow(
            "Last updated",
            formatDateTime(booking.updatedAt),
            "updated-at"
        );

        addDetailRow(
            "Booking hold expires",
            booking.holdExpiresAt
                ? formatDateTime(
                    Number(booking.holdExpiresAt) ||
                    booking.holdExpiresAt
                )
                : null,
            "hold-expires"
        );

        addDetailRow(
            "Payment reference",
            firstValue(
                payment?.providerReference,
                booking.paymentId
            ),
            "payment-reference"
        );

        addDetailRow(
            "Payment method",
            payment?.paymentMethod,
            "payment-method"
        );

        addDetailRow(
            "Payment amount",
            payment?.amountMinor != null
                ? formatMinor(
                    payment.amountMinor,
                    payment.currency || currency
                )
                : null,
            "payment-amount"
        );

        if (
            Array.isArray(booking.extras) &&
            booking.extras.length
        ) {
            addDetailRow(
                "Booked extras",
                booking.extras.map(extra =>
                    `${extra.name || extra.label || extra.id || "Extra"}${
                        extra.quantity
                            ? ` × ${extra.quantity}`
                            : ""
                    }`
                ).join(", "),
                "extras"
            );
        } else {
            addDetailRow(
                "Booked extras",
                "None",
                "extras"
            );
        }

        if (
            booking.driverDetails &&
            typeof booking.driverDetails === "object"
        ) {
            const driver = booking.driverDetails;

            addDetailRow(
                "Driver",
                firstValue(driver.name, driver.fullName),
                "driver-name"
            );

            addDetailRow(
                "Driver contact",
                firstValue(driver.phone, driver.phoneNumber),
                "driver-contact"
            );
        }

        if (
            booking.cancellation &&
            (
                booking.cancellation.reason ||
                booking.cancellation.requestedAt ||
                booking.cancellation.decision
            )
        ) {
            addDetailRow(
                "Cancellation status",
                booking.cancellation.decision || "Requested",
                "cancellation-status"
            );

            addDetailRow(
                "Cancellation reason",
                booking.cancellation.reason,
                "cancellation-reason"
            );

            addDetailRow(
                "Cancellation requested",
                formatDateTime(booking.cancellation.requestedAt),
                "cancellation-requested"
            );

            addDetailRow(
                "Refund status",
                booking.cancellation.refundStatus,
                "refund-status"
            );
        }

        /* =================================================
           BOOKING ACTIONS
        ================================================= */

        const status = String(booking.status || "")
            .trim()
            .toLowerCase();

        const canContinue = canContinueBooking(booking);

        if (cancelButton) {
            const cancellableStatus = ["draft", "pending", "awaiting_payment"].includes(status);
            const expiry = getBookingExpiryTimestamp(booking);
            const expired = status === "expired" || (Number.isFinite(expiry) && expiry <= Date.now());
            const alreadyRequested = Boolean(booking.cancellation?.requestedAt && booking.cancellation?.decision !== "rejected");
            cancelButton.hidden = !cancellableStatus && !expired;
            cancelButton.disabled = !cancellableStatus || expired || alreadyRequested;
            cancelButton.title = expired ? "This booking has expired." : alreadyRequested ? "A cancellation request has already been submitted." : "";
            if (alreadyRequested) cancelButton.textContent = "Cancellation requested";
        }

        if (continueButton) {
            continueButton.hidden = !canContinue;
            continueButton.disabled = !canContinue;

            continueButton.onclick = async () => {
                const bookingId =
                    booking.bookingId ||
                    booking.id ||
                    id;

                if (
                    !bookingId ||
                    continueButton.disabled
                ) {
                    return;
                }

                const originalLabel =
                    continueButton.textContent;

                continueButton.disabled = true;
                continueButton.textContent = "Checking booking...";

                try {
                    // Recheck the latest booking directly from the server.
                    // The frontend must not extend or override the server hold.
                    const latestResponse = await request(
                        "get",
                        `/bookings/${encodeURIComponent(bookingId)}`
                    );

                    const latestBooking =
                        latestResponse?.booking ||
                        latestResponse;

                    if (
                        !latestBooking ||
                        !canContinueBooking(latestBooking)
                    ) {
                        await load();

                        set(
                            "[data-booking-action-guidance]",
                            String(latestBooking?.status || "")
                                .toLowerCase() === "expired"
                                ? "This booking has expired. Please create a new booking to continue."
                                : "This booking is no longer available to continue. Please refresh the page or create a new booking."
                        );

                        return;
                    }

                    const extensionResponse = await request(
                        "post",
                        `/bookings/${encodeURIComponent(bookingId)}/extend-hold`,
                        {}
                    );
                    const extendedBooking = extensionResponse?.booking || extensionResponse;
                    if (!extendedBooking || !canContinueBooking(extendedBooking)) {
                        await load();
                        set("[data-booking-action-guidance]", "The booking hold could not be extended. Please create a new booking if it has expired.");
                        return;
                    }
                    location.href =
                        `checkout.html?bookingId=${encodeURIComponent(bookingId)}`;

                } catch (error) {
                    continueButton.disabled = false;

                    continueButton.textContent =
                        originalLabel ||
                        "Continue with booking";

                    alert(
                        error.message ||
                        "We could not verify this booking. Please try again."
                    );
                }
            };
        }

        if (status === "expired") {
            set(
                "[data-booking-action-guidance]",
                "This booking has expired. Please create a new booking to continue."
            );
        }

        if (loading) {
            loading.hidden = true;
        }

        if (content) {
            content.hidden = false;
        }
    }

    /* =====================================================
       LOAD BOOKING
    ===================================================== */

    async function load() {
        if (!id) {
            if (loading) loading.hidden = true;
            if (content) content.hidden = false;
            if (notFound) notFound.hidden = false;
            return;
        }

        if (loading) loading.hidden = false;
        if (content) content.hidden = true;
        if (errorBox) errorBox.hidden = true;
        if (notFound) notFound.hidden = true;
        if (unauthorized) unauthorized.hidden = true;

        try {
            const booking = await request(
                "get",
                `/bookings/${encodeURIComponent(id)}`
            );

            const record =
                booking?.booking ||
                booking;

            if (
                !record ||
                !(
                    record.bookingId ||
                    record.id ||
                    record.bookingReference ||
                    record.reference
                )
            ) {
                if (loading) loading.hidden = true;
                if (content) content.hidden = false;
                if (notFound) notFound.hidden = false;
                return;
            }

            // The saved vehicle snapshot is authoritative.
            // Fetch the live vehicle only to fill missing descriptions.
            let vehicle = {};

            if (record.vehicleId) {
                try {
                    const result = await request(
                        "get",
                        `/vehicles/${encodeURIComponent(record.vehicleId)}`
                    );

                    vehicle =
                        result?.vehicle ||
                        result ||
                        {};

                } catch (vehicleError) {
                    console.warn(
                        "Vehicle information could not be enriched:",
                        vehicleError.message
                    );
                }
            }

            // Retrieve payment details only when a payment is linked.
            let payment = null;

            if (record.paymentId) {
                try {
                    payment = await request(
                        "get",
                        `/payments/${encodeURIComponent(record.paymentId)}`
                    );

                } catch (paymentError) {
                    console.warn(
                        "Payment details could not be retrieved:",
                        paymentError.message
                    );
                }
            }

            render(record, vehicle, payment);

        } catch (error) {
            if (loading) loading.hidden = true;
            if (content) content.hidden = false;

            const status =
                error.status ||
                error.statusCode;

            if (
                (status === 401 || status === 403) &&
                unauthorized
            ) {
                unauthorized.hidden = false;

            } else if (
                status === 404 &&
                notFound
            ) {
                notFound.hidden = false;

            } else if (errorBox) {
                errorBox.hidden = false;

                const message = $("p", errorBox);

                if (message) {
                    message.textContent =
                        error.message ||
                        "Unable to retrieve this booking.";
                }
            }
        }
    }

    /* =====================================================
       CANCEL BOOKING
    ===================================================== */

    cancelButton?.addEventListener("click", async () => {
        if (!currentBooking || !id) {
            return;
        }

        if (
            !confirm(
                "Are you sure you want to request cancellation of this booking?"
            )
        ) {
            return;
        }

        try {
            cancelButton.disabled = true;

            await request(
                "post",
                `/bookings/${encodeURIComponent(id)}/cancel`,
                { reason: "Customer requested cancellation." }
            );
            await load();

        } catch (error) {
            cancelButton.disabled = false;

            alert(
                error.message ||
                "The cancellation request could not be processed."
            );
        }
    });

    /* =====================================================
       RETRY AND INITIAL LOAD
    ===================================================== */

    $("[data-retry-booking-details]")?.addEventListener(
        "click",
        load
    );

    await load();

    return {
        refresh: load
    };
}
