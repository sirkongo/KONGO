
import {
    checkVehicleAvailability,
    normalizeAvailability
} from "../modules/vehicle-availability.js";

/* ==========================================================
   SIR KONG RIDES — Public vehicle details controller
   Backend contract: GET /vehicles/:vehicleId

   Existing HTML IDs, data-field hooks and actions are retained.
   Policy descriptions use the approved default text below.
   ========================================================== */

export function initVehiclePage({ api, wishlist } = {}) {
    const $ = (selector, root = document) => root.querySelector(selector);

    const params = new URLSearchParams(window.location.search);
    const vehicleId = params.get("id") || params.get("vehicleId");

    const loading = $("#vehicle-loading");
    const content = $("#vehicle-details-content");
    const error = $("#vehicle-error");
    const notFound = $("#vehicle-not-found");
    const invalid = $("#vehicle-invalid-id");
    const unavailable = $("#vehicle-unavailable");

    let vehicle = null;
    let gallery = [];
    let galleryIndex = 0;

    /* ==========================================================
       1. APPROVED RENTAL POLICIES
       ========================================================== */

    const VEHICLE_POLICIES = {
        mileage:
            "Each rental comes with an agreed mileage limit. Additional kilometres beyond the limit will attract an extra charge based on the company's mileage rates.",

        fuel:
            "Vehicle is provided with a full tank and must be returned full. Any missing fuel will be charged to the customer, including applicable refuelling fees.",

        driver:
            "Drivers must hold a valid driving licence, meet the minimum age requirement, and provide valid identification. Only authorised drivers listed in the rental agreement are permitted to drive the vehicle.",

        pickupReturn:
            "Customers must collect and return the vehicle at the agreed location and time. A valid driving licence and identification are required at pickup. Vehicles must be returned in the same condition as received. Late returns, damages, or missing items may attract additional charges.",

        cancellation:
            "Customers may cancel their bookings before the scheduled pickup time. Cancellation fees may apply depending on how late the cancellation is made. No-shows may be charged a cancellation fee or lose their deposit."
    };

    /* ==========================================================
       2. GENERAL HELPERS
       ========================================================== */

    const show = (element, visible) => {
        if (element) element.hidden = !visible;
    };

    const setField = (name, value) => {
        const element = $(`[data-field="${name}"]`);

        if (element) {
            element.textContent =
                value == null || value === ""
                    ? "Not specified"
                    : String(value);
        }
    };

    const setPolicyField = (name, value) => {
        const element = $(`[data-field="${name}"]`);

        if (element) {
            element.textContent = String(value);
        }
    };

    const safeImage = (value) =>
        typeof value === "string" &&
        /^(https?:\/\/|\/)/i.test(value.trim())
            ? value.trim()
            : "";

    const APPROVED_RENTAL_LOCATION =
        "Stella, Entebbe Road, Uganda Head office.";

    function setAvailabilityStatus(message, state = "info") {
        const status =
            $("#vehicle-availability-status") ||
            $("[data-vehicle-availability-status]");

        if (!status) return;

        status.textContent = message;
        status.dataset.state = state;

        status.setAttribute(
            "role",
            state === "error" ? "alert" : "status"
        );

        status.style.color =
            state === "success" ? "#15803d" :
            state === "error" ? "#b91c1c" :
            state === "loading" ? "#1d4ed8" : "";

        status.style.fontWeight =
            state === "success" ? "600" : "";

        status.classList.remove(
            "is-success",
            "is-error",
            "is-loading",
            "is-info"
        );

        status.classList.add(`is-${state}`);
    }

    function getAvailabilityMessage(result) {
        return normalizeAvailability(
            result?.data?.availability ||
            result?.data ||
            result?.availability ||
            result
        );
    }

    const vehicleName = (data) =>
        data.displayName ||
        data.name ||
        [data.brand || data.make, data.model]
            .filter(Boolean)
            .join(" ") ||
        "Vehicle";

    /* ==========================================================
       3. VEHICLE IMAGES
       ========================================================== */

    function getImages(data) {
        const source = Array.isArray(data.images)
            ? data.images
            : [];

        const ordered = [...source].sort(
            (a, b) =>
                Number(Boolean(b?.isPrimary)) -
                Number(Boolean(a?.isPrimary))
        );

        return ordered
            .map((item) =>
                typeof item === "string" ? item : item?.url
            )
            .map(safeImage)
            .filter(
                (url, index, list) =>
                    url && list.indexOf(url) === index
            );
    }

    /* ==========================================================
       4. CURRENCY FORMATTING
       ========================================================== */

    function moneyFromMinor(minor, currency = "UGX") {
        const digits = new Intl.NumberFormat("en", {
            style: "currency",
            currency
        }).resolvedOptions().maximumFractionDigits;

        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
            maximumFractionDigits: 2
        }).format(Number(minor) / (10 ** digits));
    }

    /* ==========================================================
       5. MAIN GALLERY IMAGE
       ========================================================== */

    function setImage(index) {
        if (!gallery.length) return;

        galleryIndex =
            (index + gallery.length) % gallery.length;

        const src = gallery[galleryIndex];

        const image = $("#vehicle-main-image");

        if (image) {
            image.src = src;
            image.alt = `${vehicleName(vehicle)} image`;
        }

        const dialogImage = $("#vehicle-gallery-dialog-image");

        if (dialogImage) {
            dialogImage.src = src;
            dialogImage.alt = `${vehicleName(vehicle)} image`;
        }

        $("#vehicle-gallery-thumbnails")
            ?.querySelectorAll("[data-gallery-index]")
            .forEach((button) => {
                button.setAttribute(
                    "aria-current",
                    String(
                        Number(button.dataset.galleryIndex) ===
                        galleryIndex
                    )
                );
            });
    }

    /* ==========================================================
       6. RENDER GALLERY
       ========================================================== */

    function renderGallery() {
        const container = $("#vehicle-gallery-thumbnails");

        if (container) {
            container.replaceChildren();

            gallery.forEach((url, index) => {
                const button = document.createElement("button");

                button.type = "button";
                button.dataset.galleryIndex = String(index);

                button.setAttribute(
                    "aria-label",
                    `View image ${index + 1}`
                );

                const image = document.createElement("img");

                image.src = url;
                image.alt = "";
                image.loading = "lazy";

                button.append(image);
                container.append(button);
            });
        }

        if (gallery.length) {
            setImage(0);
        } else {
            const main = $("#vehicle-main-image");

            if (main) {
                main.removeAttribute("src");
            }
        }
    }

    /* ==========================================================
       7. RENDER VEHICLE FEATURE LIST
       ========================================================== */

    function renderList(
        selector,
        values,
        formatter = (value) => value
    ) {
        const container = $(selector);

        if (!container) return;

        container.replaceChildren();

        (Array.isArray(values) ? values : [])
            .filter(Boolean)
            .forEach((value) => {
                const item = document.createElement("li");

                item.textContent = formatter(value);
                container.append(item);
            });

        container.hidden = !container.children.length;
    }

    /* ==========================================================
       8. RENDER VEHICLE DETAILS
       ========================================================== */

    function renderVehicle(data) {
        vehicle = data;

        const name = vehicleName(data);

        /* Basic vehicle information */

        setField("vehicle-name", name);

        setField(
            "vehicle-brand-model",
            [data.brand, data.model, data.year]
                .filter(Boolean)
                .join(" ")
        );

        setField(
            "category",
            data.categoryName ||
            data.category?.name ||
            data.category ||
            data.categoryId
        );

        setField(
            "availability",
            data.availabilityStatus || "Not specified"
        );

        /* Vehicle specifications */

        setField(
            "passenger-capacity",
            data.capacity?.passengers ?? data.seats
        );

        setField(
            "door-count",
            data.capacity?.doors ?? data.doors
        );

        setField("transmission", data.transmission);

        setField("fuel-type", data.fuelType);

        setField(
            "air-conditioning",
            data.features?.some?.((feature) =>
                String(feature).toLowerCase().includes("air")
            )
                ? "Yes"
                : "Not specified"
        );

        setField(
            "luggage-capacity",
            data.capacity?.luggage ?? data.luggageCapacity
        );

        setField("engine-details", data.engineCapacity);

        setField("drive-type", data.driveType);

        setField("minimum-duration", data.minimumDuration);

        /* ======================================================
           RENTAL POLICIES

           These approved policies replace empty or unspecified
           policy values from the backend.
           ====================================================== */

        setPolicyField(
            "mileage-policy",
            VEHICLE_POLICIES.mileage
        );

        setPolicyField(
            "fuel-policy",
            VEHICLE_POLICIES.fuel
        );

        setPolicyField(
            "driver-requirements",
            VEHICLE_POLICIES.driver
        );

        setPolicyField(
            "pickup-return-policy",
            VEHICLE_POLICIES.pickupReturn
        );

        setPolicyField(
            "cancellation-policy",
            VEHICLE_POLICIES.cancellation
        );

        /* Security deposit */

        setField(
            "security-deposit",
            data.deposit == null
                ? "Not specified"
                : moneyFromMinor(
                    data.deposit,
                    data.currency || "UGX"
                )
        );

        /* Ratings and reviews */

        setField("rating-value", data.rating);

        setField("review-count", data.reviewCount);

        /* Vehicle description */

        const description = $(
            "[data-content='vehicle-description']"
        );

        if (description) {
            description.textContent =
                data.description ||
                "No description is available for this vehicle yet.";
        }

        /* ======================================================
           RENTAL PRICE
           ====================================================== */

        const dailyMinor = data.rates?.dailyRateMinor;

        const dailyPrice =
            dailyMinor == null
                ? "Price on request"
                : `${moneyFromMinor(
                    dailyMinor,
                    data.currency || "UGX"
                )} / day`;

        setField("daily-price", dailyPrice);

        setField(
            "price-unit",
            dailyMinor == null ? "" : "per day"
        );

        /* ======================================================
           VEHICLE GALLERY AND FEATURES
           ====================================================== */

        gallery = getImages(data);

        renderGallery();

        renderList(
            "[data-content='vehicle-features']",
            data.features,
            (feature) =>
                String(feature).replace(/[_-]/g, " ")
        );

        /* ======================================================
           RENTAL TYPE SELECTOR
           ====================================================== */

        const rentalTypeSelect = $("#vehicle-rental-type");

        // Keep the two approved HTML options and their exact values:
        // "self_drive" and "with_driver". Do not replace them with
        // backend labels or values that may not match the booking form.
        if (
            rentalTypeSelect &&
            !["self_drive", "with_driver"].includes(rentalTypeSelect.value)
        ) {
            rentalTypeSelect.value = "";
        }

        /* Vehicle ID field */

        const vehicleIdField = $(
            '[data-field="vehicle-id"]'
        );

        if (vehicleIdField) {
            vehicleIdField.value =
                data.vehicleId ||
                data.id ||
                data._id ||
                vehicleId ||
                "";
        }

        /* Vehicle availability status */

        const availability = String(
            data.availabilityStatus || ""
        ).toLowerCase();

        show(
            unavailable,
            [
                "unavailable",
                "reserved",
                "maintenance",
                "disabled"
            ].includes(availability)
        );

        show(content, true);
    }

    /* ==========================================================
       9. LOAD VEHICLE FROM BACKEND
       ========================================================== */

    async function loadVehicle() {
        show(loading, true);
        show(content, false);
        show(error, false);
        show(notFound, false);
        show(invalid, false);

        if (!vehicleId) {
            show(loading, false);
            show(invalid, true);
            return;
        }

        if (!api?.get) {
            show(loading, false);
            show(error, true);
            return;
        }

        try {
            const response = await api.get(
                `/vehicles/${encodeURIComponent(vehicleId)}`
            );

            const data =
                response?.vehicle ||
                response?.data?.vehicle ||
                response?.data ||
                response;

            if (
                !data ||
                typeof data !== "object" ||
                !(data.vehicleId || data.id || data._id)
            ) {
                show(notFound, true);
                return;
            }

            renderVehicle(data);

        } catch (err) {
            if (
                err?.status === 404 ||
                err?.code === "VEHICLE_NOT_FOUND" ||
                err?.code === "NOT_FOUND"
            ) {
                show(notFound, true);
            } else {
                show(error, true);

                console.error(
                    "Vehicle details could not be loaded:",
                    err?.message
                );
            }

        } finally {
            show(loading, false);
        }
    }

    /* ==========================================================
       10. PAGE ACTIONS
       ========================================================== */

    document.addEventListener("click", async (event) => {

        /* Gallery thumbnail selection */

        const thumb = event.target.closest(
            "[data-gallery-index]"
        );

        if (
            thumb &&
            thumb.closest("#vehicle-gallery-thumbnails")
        ) {
            setImage(Number(thumb.dataset.galleryIndex));
            return;
        }

        const control = event.target.closest("[data-action]");

        if (!control) return;

        switch (control.dataset.action) {

            /* Retry loading vehicle */

            case "retry-vehicle":
                loadVehicle();
                break;

            /* Previous gallery image */

            case "previous-gallery-image":
                setImage(galleryIndex - 1);
                break;

            /* Next gallery image */

            case "next-gallery-image":
                setImage(galleryIndex + 1);
                break;

            /* Open gallery dialog */

            case "open-gallery-image": {
                const index = Number(
                    control.dataset.galleryIndex
                );

                if (Number.isInteger(index)) {
                    setImage(index);
                }

                const dialog = $("#vehicle-gallery-dialog");

                if (dialog?.showModal) {
                    dialog.showModal();
                }

                break;
            }

            /* Close gallery dialog */

            case "close-gallery":
                $("#vehicle-gallery-dialog")?.close?.();
                break;

            /* ==================================================
               WISHLIST
               ================================================== */

            case "toggle-wishlist": {
                if (!vehicle) break;

                try {
                    const id =
                        vehicle.vehicleId ||
                        vehicle.id ||
                        vehicle._id;

                    if (wishlist?.toggle) {
                        await wishlist.toggle(id);

                    } else if (
                        api?.get &&
                        api?.post &&
                        api?.delete
                    ) {
                        const result = await api.get("/wishlist");

                        const saved = Array.isArray(result)
                            ? result
                            : result?.items ||
                              result?.wishlist ||
                              [];

                        const existing = saved.find(
                            (item) =>
                                String(
                                    item.vehicleId || item.id
                                ) === String(id)
                        );

                        if (existing) {
                            await api.delete(
                                `/wishlist/${encodeURIComponent(id)}`
                            );
                        } else {
                            await api.post("/wishlist", {
                                vehicleId: id
                            });
                        }
                    }

                } catch (err) {
                    console.error(
                        "Wishlist action failed:",
                        err?.message
                    );
                }

                break;
            }

            /* ==================================================
               SHARE VEHICLE
               ================================================== */

            case "share-vehicle":

                if (navigator.share) {
                    await navigator.share({
                        title: vehicleName(vehicle),
                        url: window.location.href
                    });

                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(
                        window.location.href
                    );
                }

                break;

            /* ==================================================
               CONTINUE TO BOOKING
               ================================================== */

            case "continue-booking": {
                event.preventDefault();

                const selectedVehicleId =
                    vehicle?.vehicleId ||
                    vehicle?.id ||
                    vehicle?._id ||
                    vehicleId;

                if (selectedVehicleId) {
                    const bookingUrl = new URL(
                        "booking.html",
                        window.location.href
                    );

                    bookingUrl.searchParams.set(
                        "vehicleId",
                        String(selectedVehicleId)
                    );

                    window.location.href =
                        bookingUrl.toString();
                }

                break;
            }

            /* ==================================================
               CHECK VEHICLE AVAILABILITY
               ================================================== */

            case "check-vehicle-availability": {
                event.preventDefault();

                if (!vehicle || !api?.get) {
                    setAvailabilityStatus(
                        "Vehicle details are not ready. Please refresh and try again.",
                        "error"
                    );
                    break;
                }

                const form = $("#vehicle-booking-form");

                if (!form) {
                    setAvailabilityStatus(
                        "The availability form could not be found.",
                        "error"
                    );
                    break;
                }

                control.disabled = true;
                control.setAttribute("aria-busy", "true");

                setAvailabilityStatus(
                    "Checking vehicle availability. Please wait...",
                    "loading"
                );

                try {
                    const data = new FormData(form);

                    const pickupDate = String(
                        data.get("pickupDate") || ""
                    ).trim();

                    const pickupTime = String(
                        data.get("pickupTime") || ""
                    ).trim();

                    const returnDate = String(
                        data.get("returnDate") || ""
                    ).trim();

                    const returnTime = String(
                        data.get("returnTime") || ""
                    ).trim();

                    const rentalType = String(
                        data.get("rentalType") || ""
                    ).trim();

                    const pickupLocation = String(
                        data.get("pickupLocation") || ""
                    ).trim();

                    const returnLocation = String(
                        data.get("returnLocation") || ""
                    ).trim();

                    if (
                        !pickupDate ||
                        !pickupTime ||
                        !returnDate ||
                        !returnTime
                    ) {
                        throw new Error(
                            "Please enter both pickup and return dates and times."
                        );
                    }

                    if (
                        !["self_drive", "with_driver"].includes(rentalType)
                    ) {
                        throw new Error(
                            "Please select Self Drive or Car with Driver."
                        );
                    }

                    if (
                        pickupLocation !== APPROVED_RENTAL_LOCATION
                    ) {
                        throw new Error(
                            "Please select Stella, Entebbe Road, Uganda Head office as your pickup location."
                        );
                    }

                    if (
                        returnLocation !== APPROVED_RENTAL_LOCATION
                    ) {
                        throw new Error(
                            "Please select Stella, Entebbe Road, Uganda Head office as your return location."
                        );
                    }

                    const pickupDateTime = new Date(
                        `${pickupDate}T${pickupTime}`
                    );

                    const returnDateTime = new Date(
                        `${returnDate}T${returnTime}`
                    );

                    if (
                        !Number.isFinite(pickupDateTime.getTime()) ||
                        !Number.isFinite(returnDateTime.getTime())
                    ) {
                        throw new Error(
                            "Please enter valid pickup and return dates and times."
                        );
                    }

                    if (returnDateTime <= pickupDateTime) {
                        throw new Error(
                            "Return date and time must be after pickup."
                        );
                    }

                    const selectedVehicleId =
                        vehicle.vehicleId ||
                        vehicle.id ||
                        vehicle._id ||
                        vehicleId;

                    if (!selectedVehicleId) {
                        throw new Error(
                            "The vehicle ID is missing. Please reload this page."
                        );
                    }

                    const result = await checkVehicleAvailability(
                        api,
                        {
                            vehicleId: selectedVehicleId,
                            pickupAt: pickupDateTime.toISOString(),
                            returnAt: returnDateTime.toISOString(),
                            rentalType
                        }
                    );

                    const availability =
                        getAvailabilityMessage(result);

                    if (availability.available) {
                        setAvailabilityStatus(
                            "✓ This vehicle is available for renting on your selected dates. You can proceed with your booking.",
                            "success"
                        );

                        // Store the checked criteria on the form for
                        // the next booking step to read if required.
                        form.dataset.availabilityChecked = "true";

                        form.dataset.availableVehicleId =
                            String(selectedVehicleId);

                        form.dataset.pickupAt =
                            pickupDateTime.toISOString();

                        form.dataset.returnAt =
                            returnDateTime.toISOString();

                        form.dataset.rentalType = rentalType;

                    } else {
                        setAvailabilityStatus(
                            availability.reason ||
                            "This vehicle is not available for the selected dates. Please choose different dates.",
                            "error"
                        );

                        delete form.dataset.availabilityChecked;
                        delete form.dataset.availableVehicleId;
                        delete form.dataset.pickupAt;
                        delete form.dataset.returnAt;
                        delete form.dataset.rentalType;
                    }

                } catch (err) {
                    const validationMessage =
                        err?.validation &&
                        Object.values(
                            err.validation.errors || {}
                        )[0];

                    setAvailabilityStatus(
                        validationMessage ||
                        err?.message ||
                        "Availability could not be checked. Please try again.",
                        "error"
                    );

                    console.error(
                        "Vehicle availability check failed:",
                        err?.message || err
                    );

                } finally {
                    control.disabled = false;
                    control.removeAttribute("aria-busy");
                }

                break;
            }
        }
    });

    /* ==========================================================
       11. INITIALIZE VEHICLE PAGE
       ========================================================== */

    loadVehicle();

    return {
        refresh: loadVehicle
    };
}

export default initVehiclePage;
