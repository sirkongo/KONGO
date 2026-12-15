
/* =========================================================
   SIR KONG RIDES — JS
   vehicle.js
   Public vehicle details controller
   ========================================================= */

export function initVehiclePage({ api, wishlist } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const params = new URLSearchParams(window.location.search);
    const vehicleId = params.get("id");

    const loading = $("#vehicle-loading");
    const content = $("#vehicle-details-content");
    const error = $("#vehicle-error");
    const notFound = $("#vehicle-not-found");
    const invalid = $("#vehicle-invalid-id");
    const unavailable = $("#vehicle-unavailable");

    let vehicle = null;
    let gallery = [];
    let galleryIndex = 0;

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function text(selector, value) {
        const element = $(selector);
        if (element) element.textContent = value ?? "";
    }

    function safeImage(value) {
        return typeof value === "string" &&
            /^(https?:\/\/|\/)/i.test(value)
            ? value
            : "";
    }

    function setImage(index) {
        if (!gallery.length) return;

        galleryIndex = (index + gallery.length) % gallery.length;

        const image = $("#vehicle-main-image");
        if (image) {
            image.src = safeImage(gallery[galleryIndex]);
            image.alt = vehicle?.name || "Vehicle image";
        }

        const dialogImage = $("#vehicle-gallery-dialog-image");
        if (dialogImage) {
            dialogImage.src = safeImage(gallery[galleryIndex]);
            dialogImage.alt = vehicle?.name || "Vehicle image";
        }

        $("#vehicle-gallery-thumbnails")
            ?.querySelectorAll("[data-gallery-index]")
            .forEach((button) => {
                button.setAttribute(
                    "aria-current",
                    String(Number(button.dataset.galleryIndex) === galleryIndex)
                );
            });
    }

    function renderGallery() {
        const container = $("#vehicle-gallery-thumbnails");
        if (!container) return;

        container.replaceChildren();

        gallery.forEach((url, index) => {
            const safe = safeImage(url);
            if (!safe) return;

            const button = document.createElement("button");
            button.type = "button";
            button.dataset.galleryIndex = String(index);
            button.setAttribute("aria-label", `View image ${index + 1}`);

            const image = document.createElement("img");
            image.src = safe;
            image.alt = "";
            image.loading = "lazy";

            button.appendChild(image);
            container.appendChild(button);
        });

        setImage(0);
    }

    function renderVehicle(data) {
        vehicle = data;

        text("[data-vehicle-name]", data.name ||
            [data.brand, data.model].filter(Boolean).join(" "));
        text("[data-vehicle-brand]", data.brand);
        text("[data-vehicle-model]", data.model);
        text("[data-vehicle-year]", data.year);
        text("[data-vehicle-description]", data.description);
        text("[data-vehicle-category]", data.category || data.type);
        text("[data-vehicle-price]", data.dailyPrice
            ? `${data.dailyPrice} ${data.currency || ""} / day`
            : "Price on request");

        const specifications = {
            transmission: data.transmission,
            fuel: data.fuelType || data.fuel,
            seats: data.passengerCapacity,
            doors: data.doors,
            luggage: data.luggageCapacity,
            airConditioning: data.airConditioning
        };

        Object.entries(specifications).forEach(([key, value]) => {
            const element = document.querySelector(
                `[data-vehicle-spec="${key}"]`
            );

            if (element) {
                element.textContent =
                    value === true ? "Yes" :
                    value === false ? "No" :
                    value == null ? "Not specified" :
                    String(value);
            }
        });

        gallery = [
            data.imageUrl,
            data.coverImage,
            ...(Array.isArray(data.images) ? data.images : []),
            ...(Array.isArray(data.gallery) ? data.gallery : [])
        ].filter((item, index, list) =>
            typeof item === "string" && item &&
            list.indexOf(item) === index
        );

        renderGallery();

        const availability = String(data.availability || data.status || "")
            .toLowerCase();

        show(unavailable, [
            "unavailable", "inactive", "maintenance", "disabled"
        ].includes(availability));

        show(content, true);
    }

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

            if (response?.success === false) {
                if (response?.error?.code === "NOT_FOUND") {
                    show(notFound, true);
                    return;
                }
                throw new Error("Vehicle request failed.");
            }

            const data = response?.data?.vehicle ||
                response?.data || response?.vehicle || response;

            if (!data || typeof data !== "object" || !data.id && !data.vehicleId) {
                show(notFound, true);
                return;
            }

            renderVehicle(data);
        } catch (err) {
            if (err?.status === 404 || err?.code === "NOT_FOUND") {
                show(notFound, true);
            } else {
                show(error, true);
                console.error("Vehicle details could not be loaded:", err?.message);
            }
        } finally {
            show(loading, false);
        }
    }

    document.addEventListener("click", async (event) => {
        const control = event.target.closest("[data-action]");
        if (!control) return;

        switch (control.dataset.action) {
            case "retry-vehicle":
                loadVehicle();
                break;

            case "previous-gallery-image":
                setImage(galleryIndex - 1);
                break;

            case "next-gallery-image":
                setImage(galleryIndex + 1);
                break;

            case "open-gallery-image": {
                const index = Number(control.dataset.galleryIndex);
                if (Number.isInteger(index)) setImage(index);

                const dialog = $("#vehicle-gallery-dialog");
                if (dialog?.showModal) dialog.showModal();
                break;
            }

            case "close-gallery":
                $("#vehicle-gallery-dialog")?.close?.();
                break;

            case "toggle-wishlist":
                if (!wishlist?.toggle || !vehicle) break;

                try {
                    await wishlist.toggle(vehicle.id || vehicle.vehicleId);
                } catch (err) {
                    console.error("Wishlist action failed:", err?.message);
                }
                break;

            case "share-vehicle":
                if (navigator.share) {
                    await navigator.share({
                        title: vehicle?.name || "SIR KONG RIDES",
                        url: window.location.href
                    });
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(window.location.href);
                }
                break;

            case "continue-booking":
                if (!vehicle) break;
                window.location.href =
                    `booking.html?vehicleId=${encodeURIComponent(
                        vehicle.id || vehicle.vehicleId
                    )}`;
                break;

            case "check-vehicle-availability":
                event.preventDefault();
                if (!vehicle) break;

                // Availability must be confirmed by the backend.
                control.disabled = true;

                try {
                    const form = $("#vehicle-booking-form");
                    const formData = new FormData(form);

                    const query = new URLSearchParams();
                    for (const [key, value] of formData.entries()) {
                        if (String(value).trim()) query.set(key, value);
                    }

                    query.set("vehicleId", vehicle.id || vehicle.vehicleId);

                    const result = await api.get(
                        `/vehicles/availability?${query.toString()}`
                    );

                    const status = $("#vehicle-availability-status");
                    if (status) {
                        status.textContent = result?.data?.available === true
                            ? "This vehicle is available for the selected dates."
                            : "Availability could not be confirmed for these dates.";
                    }
                } catch (err) {
                    console.error("Availability check failed:", err?.message);
                } finally {
                    control.disabled = false;
                }
                break;
        }
    });

    loadVehicle();

    return { refresh: loadVehicle };
}

export default initVehiclePage;
