/* =========================================================
   SIR KONG RIDES — Public vehicle details controller
   Backend contract: GET /vehicles/:vehicleId
   Existing HTML IDs, data-field hooks and actions are retained.
========================================================= */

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

    const show = (element, visible) => { if (element) element.hidden = !visible; };
    const setField = (name, value) => {
        const element = $(`[data-field="${name}"]`);
        if (element) element.textContent = value == null || value === "" ? "Not specified" : String(value);
    };
    const safeImage = (value) => typeof value === "string" && /^(https?:\/\/|\/)/i.test(value.trim()) ? value.trim() : "";
    const vehicleName = (data) => data.displayName || data.name || [data.brand || data.make, data.model].filter(Boolean).join(" ") || "Vehicle";

    function getImages(data) {
        const source = Array.isArray(data.images) ? data.images : [];
        const ordered = [...source].sort((a, b) => Number(Boolean(b?.isPrimary)) - Number(Boolean(a?.isPrimary)));
        return ordered.map((item) => typeof item === "string" ? item : item?.url).map(safeImage).filter((url, index, list) => url && list.indexOf(url) === index);
    }

    function moneyFromMinor(minor, currency = "UGX") {
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(minor) / (10 ** digits));
    }

    function setImage(index) {
        if (!gallery.length) return;
        galleryIndex = (index + gallery.length) % gallery.length;
        const src = gallery[galleryIndex];
        const image = $("#vehicle-main-image");
        if (image) { image.src = src; image.alt = `${vehicleName(vehicle)} image`; }
        const dialogImage = $("#vehicle-gallery-dialog-image");
        if (dialogImage) { dialogImage.src = src; dialogImage.alt = `${vehicleName(vehicle)} image`; }
        $("#vehicle-gallery-thumbnails")?.querySelectorAll("[data-gallery-index]").forEach((button) => {
            button.setAttribute("aria-current", String(Number(button.dataset.galleryIndex) === galleryIndex));
        });
    }

    function renderGallery() {
        const container = $("#vehicle-gallery-thumbnails");
        if (container) {
            container.replaceChildren();
            gallery.forEach((url, index) => {
                const button = document.createElement("button");
                button.type = "button";
                button.dataset.galleryIndex = String(index);
                button.setAttribute("aria-label", `View image ${index + 1}`);
                const image = document.createElement("img");
                image.src = url; image.alt = ""; image.loading = "lazy";
                button.append(image); container.append(button);
            });
        }
        if (gallery.length) setImage(0);
        else {
            const main = $("#vehicle-main-image");
            if (main) main.removeAttribute("src");
        }
    }

    function renderList(selector, values, formatter = (value) => value) {
        const container = $(selector);
        if (!container) return;
        container.replaceChildren();
        (Array.isArray(values) ? values : []).filter(Boolean).forEach((value) => {
            const item = document.createElement("li");
            item.textContent = formatter(value);
            container.append(item);
        });
        container.hidden = !container.children.length;
    }

    function renderVehicle(data) {
        vehicle = data;
        const name = vehicleName(data);
        setField("vehicle-name", name);
        setField("vehicle-brand-model", [data.brand, data.model, data.year].filter(Boolean).join(" "));
        setField("category", data.categoryName || data.category?.name || data.category || data.categoryId);
        setField("availability", data.availabilityStatus || "Not specified");
        setField("passenger-capacity", data.capacity?.passengers ?? data.seats);
        setField("door-count", data.capacity?.doors ?? data.doors);
        setField("transmission", data.transmission);
        setField("fuel-type", data.fuelType);
        setField("air-conditioning", data.features?.some?.((feature) => String(feature).toLowerCase().includes("air")) ? "Yes" : "Not specified");
        setField("luggage-capacity", data.capacity?.luggage ?? data.luggageCapacity);
        setField("engine-details", data.engineCapacity);
        setField("drive-type", data.driveType);
        setField("minimum-duration", data.minimumDuration);
        setField("mileage-policy", data.mileagePolicy);
        setField("fuel-policy", data.fuelPolicy);
        setField("security-deposit", data.deposit == null ? "Not specified" : moneyFromMinor(data.deposit, data.currency || "UGX"));
        setField("driver-requirements", data.driverRequirements);
        setField("pickup-return-policy", data.pickupReturnPolicy);
        setField("cancellation-policy", data.cancellationPolicy);
        setField("rating-value", data.rating);
        setField("review-count", data.reviewCount);
        const description = $("[data-content='vehicle-description']");
        if (description) description.textContent = data.description || "No description is available for this vehicle yet.";

        const dailyMinor = data.rates?.dailyRateMinor;
        const dailyPrice = dailyMinor == null ? "Price on request" : `${moneyFromMinor(dailyMinor, data.currency || "UGX")} / day`;
        setField("daily-price", dailyPrice);
        setField("price-unit", dailyMinor == null ? "" : "per day");

        gallery = getImages(data);
        renderGallery();
        renderList("[data-content='vehicle-features']", data.features, (feature) => String(feature).replace(/[_-]/g, " "));

        const rentalTypeSelect = $("#vehicle-rental-type");
        if (rentalTypeSelect && Array.isArray(data.rentalTypes) && data.rentalTypes.length) {
            const selected = rentalTypeSelect.value;
            rentalTypeSelect.replaceChildren(new Option("Select rental type", ""));
            data.rentalTypes.forEach((type) => rentalTypeSelect.add(new Option(String(type).replace(/[_-]/g, " "), type)));
            if (selected && data.rentalTypes.includes(selected)) rentalTypeSelect.value = selected;
            else rentalTypeSelect.value = data.rentalTypes[0];
        }
        const vehicleIdField = $('[data-field="vehicle-id"]');
        if (vehicleIdField) vehicleIdField.value = data.vehicleId || data.id || data._id || vehicleId || "";
        const availability = String(data.availabilityStatus || "").toLowerCase();
        show(unavailable, ["unavailable", "reserved", "maintenance", "disabled"].includes(availability));
        show(content, true);
    }

    async function loadVehicle() {
        show(loading, true); show(content, false); show(error, false); show(notFound, false); show(invalid, false);
        if (!vehicleId) { show(loading, false); show(invalid, true); return; }
        if (!api?.get) { show(loading, false); show(error, true); return; }
        try {
            const response = await api.get(`/vehicles/${encodeURIComponent(vehicleId)}`);
            const data = response?.vehicle || response?.data?.vehicle || response?.data || response;
            if (!data || typeof data !== "object" || !(data.vehicleId || data.id || data._id)) { show(notFound, true); return; }
            renderVehicle(data);
        } catch (err) {
            if (err?.status === 404 || err?.code === "VEHICLE_NOT_FOUND" || err?.code === "NOT_FOUND") show(notFound, true);
            else { show(error, true); console.error("Vehicle details could not be loaded:", err?.message); }
        } finally { show(loading, false); }
    }

    document.addEventListener("click", async (event) => {
        const thumb = event.target.closest("[data-gallery-index]");
        if (thumb && thumb.closest("#vehicle-gallery-thumbnails")) { setImage(Number(thumb.dataset.galleryIndex)); return; }
        const control = event.target.closest("[data-action]");
        if (!control) return;
        switch (control.dataset.action) {
            case "retry-vehicle": loadVehicle(); break;
            case "previous-gallery-image": setImage(galleryIndex - 1); break;
            case "next-gallery-image": setImage(galleryIndex + 1); break;
            case "open-gallery-image": {
                const index = Number(control.dataset.galleryIndex);
                if (Number.isInteger(index)) setImage(index);
                const dialog = $("#vehicle-gallery-dialog"); if (dialog?.showModal) dialog.showModal();
                break;
            }
            case "close-gallery": $("#vehicle-gallery-dialog")?.close?.(); break;
            case "toggle-wishlist": {
                if (!vehicle) break;
                try {
                    const id = vehicle.vehicleId || vehicle.id || vehicle._id;
                    if (wishlist?.toggle) await wishlist.toggle(id);
                    else if (api?.get && api?.post && api?.delete) {
                        const result = await api.get("/wishlist");
                        const saved = Array.isArray(result) ? result : result?.items || result?.wishlist || [];
                        const existing = saved.find((item) => String(item.vehicleId || item.id) === String(id));
                        if (existing) await api.delete(`/wishlist/${encodeURIComponent(id)}`);
                        else await api.post("/wishlist", { vehicleId: id });
                    }
                } catch (err) { console.error("Wishlist action failed:", err?.message); }
                break;
            }
            case "share-vehicle":
                if (navigator.share) await navigator.share({ title: vehicleName(vehicle), url: window.location.href });
                else if (navigator.clipboard) await navigator.clipboard.writeText(window.location.href);
                break;
            case "continue-booking": {
                event.preventDefault();
                const selectedVehicleId = vehicle?.vehicleId || vehicle?.id || vehicle?._id || vehicleId;
                if (selectedVehicleId) {
                    const bookingUrl = new URL("booking.html", window.location.href);
                    bookingUrl.searchParams.set("vehicleId", String(selectedVehicleId));
                    window.location.href = bookingUrl.toString();
                }
                break;
            }
            case "check-vehicle-availability": {
                event.preventDefault();
                if (!vehicle || !api?.get) break;
                control.disabled = true;
                try {
                    const form = $("#vehicle-booking-form");
                    const data = new FormData(form);
                    const pickupDate = data.get("pickupDate"), pickupTime = data.get("pickupTime");
                    const returnDate = data.get("returnDate"), returnTime = data.get("returnTime");
                    const rentalType = data.get("rentalType");
                    if (!pickupDate || !pickupTime || !returnDate || !returnTime) throw new Error("Enter pickup and return dates and times.");
                    if (!rentalType) throw new Error("Select a rental type.");
                    const pickupAt = new Date(`${pickupDate}T${pickupTime}`).toISOString();
                    const returnAt = new Date(`${returnDate}T${returnTime}`).toISOString();
                    if (new Date(returnAt) <= new Date(pickupAt)) throw new Error("Return must be after pickup.");
                    const query = new URLSearchParams({ pickupAt, returnAt, rentalType });
                    const result = await api.get(`/vehicles/${encodeURIComponent(vehicle.vehicleId || vehicle.id)}/availability?${query}`);
                    const status = $("#vehicle-availability-status") || $("[data-vehicle-availability-status]");
                    if (status) status.textContent = result?.available === true ? "This vehicle is available for the selected dates." : "This vehicle is not available for the selected dates.";
                } catch (err) {
                    const status = $("#vehicle-availability-status") || $("[data-vehicle-availability-status]");
                    if (status) status.textContent = err.message || "Availability could not be checked.";
                } finally { control.disabled = false; }
                break;
            }
        }
    });

    loadVehicle();
    return { refresh: loadVehicle };
}

export default initVehiclePage;
