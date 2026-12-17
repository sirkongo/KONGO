/* =========================================================
   SIR KONG RIDES — Public homepage controller
   The public vehicle API currently has no featured flag.
   Prefer explicitly featured records if one is later supplied;
   otherwise highlight the four newest published vehicles.
========================================================= */

export function initHomePage({ api } = {}) {
    const elements = {
        vehicleList: document.getElementById("featured-vehicles-list"),
        emptyState: document.getElementById("featured-vehicles-empty"),
        errorState: document.getElementById("featured-vehicles-error"),
        retryButton: document.querySelector('[data-action="retry-featured-vehicles"]'),
        cardTemplate: document.getElementById("featured-vehicle-card-template")
    };
    let destroyed = false;
    const setVisible = (element, visible) => { if (element) element.hidden = !visible; };

    function setLoading(loading) {
        if (!elements.vehicleList) return;
        elements.vehicleList.setAttribute("aria-busy", String(loading));
        if (loading) {
            elements.vehicleList.replaceChildren();
            for (let i = 0; i < 4; i += 1) {
                const skeleton = document.createElement("div");
                skeleton.className = "vehicle-skeleton";
                skeleton.setAttribute("aria-hidden", "true");
                elements.vehicleList.append(skeleton);
            }
        }
    }

    function getResponseData(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.vehicles)) return response.vehicles;
        if (Array.isArray(response?.data?.vehicles)) return response.data.vehicles;
        if (Array.isArray(response?.data)) return response.data;
        return [];
    }

    function getName(vehicle) {
        return vehicle.displayName || vehicle.name || [vehicle.brand || vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Vehicle";
    }

    function getVehicleImage(vehicle) {
        const images = Array.isArray(vehicle.images) ? vehicle.images : [];
        const image = images.find((item) => item && typeof item === "object" && item.isPrimary && item.url)
            || images.find((item) => item && typeof item === "object" && item.url)
            || images.find((item) => typeof item === "string" && item)
            || vehicle.imageUrl || vehicle.image || vehicle.coverImage;
        const url = typeof image === "string" ? image : image?.url;
        return typeof url === "string" && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : "";
    }

    function getVehiclePrice(vehicle) {
        const minor = vehicle.rates?.dailyRateMinor;
        if (minor == null || !Number.isFinite(Number(minor))) return "Price on request";
        const currency = vehicle.currency || "UGX";
        const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
        const major = Number(minor) / (10 ** digits);
        return `${new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(major)} / day`;
    }

    function getVehicleSpecifications(vehicle) {
        return [vehicle.transmission, vehicle.fuelType, vehicle.capacity?.passengers ? `${vehicle.capacity.passengers} seats` : ""].filter(Boolean).join(" · ");
    }

    function createVehicleCard(vehicle) {
        const template = elements.cardTemplate;
        if (!template?.content) return null;
        const fragment = template.content.cloneNode(true);
        const vehicleId = vehicle.vehicleId || vehicle.id;
        if (!vehicleId) return null;
        const detailsUrl = `vehicle.html?id=${encodeURIComponent(vehicleId)}`;
        fragment.querySelectorAll('[data-field="vehicle-details-link"]').forEach((link) => { link.href = detailsUrl; });
        const image = fragment.querySelector('[data-field="vehicle-image"]');
        const imageUrl = getVehicleImage(vehicle);
        if (image) {
            if (imageUrl) image.src = imageUrl;
            else image.removeAttribute("src");
            image.alt = `${getName(vehicle)} vehicle`;
        }
        const category = fragment.querySelector('[data-field="vehicle-category"]');
        if (category) category.textContent = vehicle.categoryName || vehicle.category?.name || vehicle.category || vehicle.categoryId || "";
        const name = fragment.querySelector('[data-field="vehicle-name"]');
        if (name) name.textContent = getName(vehicle);
        const specifications = fragment.querySelector('[data-field="vehicle-specifications"]');
        if (specifications) specifications.textContent = getVehicleSpecifications(vehicle);
        const price = fragment.querySelector('[data-field="vehicle-price"]');
        if (price) price.textContent = getVehiclePrice(vehicle);
        return fragment;
    }

    function renderVehicles(vehicles) {
        if (!elements.vehicleList) return;
        elements.vehicleList.replaceChildren();
        const published = vehicles.filter((vehicle) => vehicle && vehicle.publicationStatus === "published" && vehicle.availabilityStatus !== "archived");
        const explicitlyFeatured = published.filter((vehicle) => vehicle.featured === true || vehicle.isFeatured === true);
        const ordered = [...published].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
        const featured = (explicitlyFeatured.length ? [...explicitlyFeatured, ...ordered.filter((v) => !explicitlyFeatured.includes(v))] : ordered).slice(0, 4);
        if (!featured.length) { setVisible(elements.emptyState, true); return; }
        setVisible(elements.emptyState, false);
        featured.forEach((vehicle) => {
            const card = createVehicleCard(vehicle);
            if (card) elements.vehicleList.append(card);
        });
        if (!elements.vehicleList.children.length) setVisible(elements.emptyState, true);
    }

    function showError() {
        if (elements.vehicleList) { elements.vehicleList.replaceChildren(); elements.vehicleList.setAttribute("aria-busy", "false"); }
        setVisible(elements.emptyState, false); setVisible(elements.errorState, true);
    }

    async function loadFeaturedVehicles() {
        if (destroyed) return;
        setVisible(elements.errorState, false); setVisible(elements.emptyState, false); setLoading(true);
        if (!api?.get) { showError(); return; }
        try {
            const response = await api.get("/vehicles?limit=50&sort=newest");
            if (destroyed) return;
            if (response?.success === false) throw new Error("Vehicle inventory request failed.");
            renderVehicles(getResponseData(response));
        } catch (error) {
            if (!destroyed) showError();
            console.error("SIR KONG RIDES: Unable to load featured vehicles.", error?.message || "Request failed.");
        } finally { if (elements.vehicleList) elements.vehicleList.setAttribute("aria-busy", "false"); }
    }

    elements.retryButton?.addEventListener("click", loadFeaturedVehicles);
    loadFeaturedVehicles();
    return {
        refresh: loadFeaturedVehicles,
        destroy() { destroyed = true; elements.retryButton?.removeEventListener("click", loadFeaturedVehicles); }
    };
}

export default initHomePage;
