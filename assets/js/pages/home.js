
/* =========================================================
   SIR KONG RIDES — JS
   home.js
   Public homepage controller
   ========================================================= */

export function initHomePage({ api } = {}) {
    const elements = {
        vehicleList: document.getElementById("featured-vehicles-list"),
        emptyState: document.getElementById("featured-vehicles-empty"),
        errorState: document.getElementById("featured-vehicles-error"),
        retryButton: document.querySelector(
            '[data-action="retry-featured-vehicles"]'
        ),
        cardTemplate: document.getElementById(
            "featured-vehicle-card-template"
        )
    };

    let destroyed = false;

    function setVisible(element, visible) {
        if (element) element.hidden = !visible;
    }

    function setLoading(isLoading) {
        if (!elements.vehicleList) return;

        elements.vehicleList.setAttribute(
            "aria-busy",
            String(isLoading)
        );

        if (isLoading) {
            elements.vehicleList.replaceChildren();

            for (let index = 0; index < 4; index += 1) {
                const skeleton = document.createElement("div");
                skeleton.className = "vehicle-skeleton";
                skeleton.setAttribute("aria-hidden", "true");
                elements.vehicleList.appendChild(skeleton);
            }
        }
    }

    function getResponseData(response) {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        if (Array.isArray(response?.data?.vehicles)) {
            return response.data.vehicles;
        }

        return [];
    }

    function getVehicleImage(vehicle) {
        const image =
            vehicle.imageUrl ||
            vehicle.image ||
            vehicle.coverImage ||
            (Array.isArray(vehicle.images) ? vehicle.images[0] : "") ||
            (Array.isArray(vehicle.gallery) ? vehicle.gallery[0] : "");

        if (typeof image !== "string" || !image.trim()) return "";

        const value = image.trim();

        if (
            value.startsWith("https://") ||
            value.startsWith("http://") ||
            value.startsWith("/")
        ) {
            return value;
        }

        return "";
    }

    function getVehiclePrice(vehicle) {
        const amount =
            vehicle.dailyPrice ??
            vehicle.dailyRate ??
            vehicle.pricePerDay;

        if (typeof amount !== "number" || !Number.isFinite(amount)) {
            return "Price on request";
        }

        const currency = vehicle.currency || "";

        try {
            return new Intl.NumberFormat(undefined, {
                style: currency ? "currency" : "decimal",
                currency: currency || undefined,
                maximumFractionDigits: 2
            }).format(amount) + " / day";
        } catch {
            return `${amount} ${currency} / day`.trim();
        }
    }

    function getVehicleSpecifications(vehicle) {
        const specifications = [];

        if (vehicle.transmission) {
            specifications.push(vehicle.transmission);
        }

        if (vehicle.fuelType || vehicle.fuel) {
            specifications.push(vehicle.fuelType || vehicle.fuel);
        }

        const capacity =
            vehicle.passengerCapacity ??
            vehicle.seats ??
            vehicle.capacity;

        if (capacity !== undefined && capacity !== null) {
            specifications.push(`${capacity} seats`);
        }

        return specifications.join(" · ");
    }

    function createVehicleCard(vehicle) {
        const template = elements.cardTemplate;

        if (!template?.content) return null;

        const fragment = template.content.cloneNode(true);
        const vehicleId = vehicle.id || vehicle.vehicleId;

        if (!vehicleId) return null;

        const detailsUrl =
            `vehicle.html?id=${encodeURIComponent(vehicleId)}`;

        fragment.querySelectorAll(
            '[data-field="vehicle-details-link"]'
        ).forEach((link) => {
            link.href = detailsUrl;
        });

        const image = fragment.querySelector(
            '[data-field="vehicle-image"]'
        );

        const imageUrl = getVehicleImage(vehicle);

        if (image) {
            if (imageUrl) {
                image.src = imageUrl;
            } else {
                image.removeAttribute("src");
            }

            image.alt = vehicle.name
                ? `${vehicle.name} vehicle`
                : "Vehicle photograph";
        }

        const category = fragment.querySelector(
            '[data-field="vehicle-category"]'
        );

        if (category) {
            category.textContent =
                vehicle.category || vehicle.type || "";
        }

        const name = fragment.querySelector(
            '[data-field="vehicle-name"]'
        );

        if (name) {
            name.textContent =
                vehicle.name ||
                [vehicle.brand, vehicle.model].filter(Boolean).join(" ") ||
                "Vehicle";
        }

        const specifications = fragment.querySelector(
            '[data-field="vehicle-specifications"]'
        );

        if (specifications) {
            specifications.textContent =
                getVehicleSpecifications(vehicle);
        }

        const price = fragment.querySelector(
            '[data-field="vehicle-price"]'
        );

        if (price) {
            price.textContent = getVehiclePrice(vehicle);
        }

        return fragment;
    }

    function renderVehicles(vehicles) {
        if (!elements.vehicleList) return;

        elements.vehicleList.replaceChildren();

        const featuredVehicles = vehicles
            .filter((vehicle) => {
                return vehicle &&
                    vehicle.featured === true &&
                    vehicle.published !== false;
            })
            .slice(0, 4);

        if (!featuredVehicles.length) {
            setVisible(elements.emptyState, true);
            return;
        }

        setVisible(elements.emptyState, false);

        featuredVehicles.forEach((vehicle) => {
            const card = createVehicleCard(vehicle);

            if (card) {
                elements.vehicleList.appendChild(card);
            }
        });

        if (!elements.vehicleList.children.length) {
            setVisible(elements.emptyState, true);
        }
    }

    function showError() {
        if (elements.vehicleList) {
            elements.vehicleList.replaceChildren();
            elements.vehicleList.setAttribute("aria-busy", "false");
        }

        setVisible(elements.emptyState, false);
        setVisible(elements.errorState, true);
    }

    async function loadFeaturedVehicles() {
        if (destroyed) return;

        setVisible(elements.errorState, false);
        setVisible(elements.emptyState, false);
        setLoading(true);

        if (!api || typeof api.get !== "function") {
            showError();
            return;
        }

        try {
            const response = await api.get("/vehicles");

            if (destroyed) return;

            if (response?.success === false) {
                throw new Error("Vehicle inventory request failed.");
            }

            const vehicles = getResponseData(response);

            renderVehicles(vehicles);
        } catch (error) {
            if (!destroyed) {
                showError();
            }

            // Do not log customer data, credentials or response bodies.
            console.error(
                "SIR KONG RIDES: Unable to load featured vehicles.",
                error?.message || "Request failed."
            );
        } finally {
            if (elements.vehicleList) {
                elements.vehicleList.setAttribute("aria-busy", "false");
            }
        }
    }

    elements.retryButton?.addEventListener(
        "click",
        loadFeaturedVehicles
    );

    loadFeaturedVehicles();

    return {
        refresh: loadFeaturedVehicles,

        destroy() {
            destroyed = true;

            elements.retryButton?.removeEventListener(
                "click",
                loadFeaturedVehicles
            );
        }
    };
}

export default initHomePage;
