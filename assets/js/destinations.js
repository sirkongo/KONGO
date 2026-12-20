/* =========================================================
   SIR KONG RIDES — Public destinations page controller
   Uses published backend destinations and their saved coordinates.
   ========================================================= */

export function initDestinationsPage({ api } = {}) {
    const $ = (selector) => document.querySelector(selector);
    const form = $("#destination-search-form");
    const input = $("#destination-search");
    const type = $("#destination-type");
    const list = $("#destination-results");
    const empty = $("#destinations-empty-state");
    const error = $("#destinations-error-state");
    const template = $("#destination-card-template");
    const loading = document.querySelector('[data-state="loading"]');
    const count = document.querySelector('[data-content="destination-count"]');
    const mapElement = $("#destinationsMap");
    const mapNote = $("#destinationsMapNote");

    let destinations = [];
    let map = null;
    let markerLayer = null;

    function show(element, visible) {
        if (element) element.hidden = !visible;
    }

    function textValue(value) {
        if (typeof value === "string" || typeof value === "number") {
            return String(value);
        }
        if (value && typeof value === "object") {
            return String(
                value.name || value.label || value.address ||
                value.city || value.region || value.country || ""
            );
        }
        return "";
    }

    function getLocation(destination) {
        if (destination?.location && typeof destination.location === "object") {
            return destination.location;
        }
        return {
            address: typeof destination?.location === "string"
                ? destination.location
                : ""
        };
    }

    function getCoordinates(destination) {
        const location = getLocation(destination);
        const rawLatitude = location.latitude ?? destination.latitude;
        const rawLongitude = location.longitude ?? destination.longitude;
        if (rawLatitude === null || rawLatitude === undefined || rawLatitude === "" ||
            rawLongitude === null || rawLongitude === undefined || rawLongitude === "") {
            return null;
        }
        const latitude = Number(rawLatitude);
        const longitude = Number(rawLongitude);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 ||
            longitude < -180 || longitude > 180
        ) return null;

        return { latitude, longitude };
    }

    function getItems(response) {
        return Array.isArray(response?.items) ? response.items : [];
    }

    function safeLocalUrl(value, fallback = "contact.html") {
        if (typeof value !== "string" || !value.trim()) return fallback;
        const candidate = value.trim();
        if (/^(https?:\/\/|\/|\.\/|\.\.\/)/i.test(candidate)) return candidate;
        return fallback;
    }

    function populateTypes() {
        if (!type) return;
        const selected = type.value;
        const categories = [...new Set(
            destinations.map((item) => textValue(item.category)).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));

        type.replaceChildren(new Option("All supported types", ""));
        categories.forEach((category) => type.add(new Option(category, category)));
        if (categories.includes(selected)) type.value = selected;
    }

    function initializeMap() {
        if (!mapElement) return;

        if (!window.L) {
            if (mapNote) mapNote.textContent =
                "The interactive map could not load. The destination list is still available below.";
            return;
        }

        if (!map) {
            map = window.L.map(mapElement, {
                scrollWheelZoom: false
            }).setView([0.3476, 32.5825], 7);

            window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
            }).addTo(map);

            markerLayer = window.L.layerGroup().addTo(map);
        }

        requestAnimationFrame(() => map?.invalidateSize());
    }

    function updateMap(items) {
        if (!mapElement) return;
        initializeMap();
        if (!map || !markerLayer) return;

        markerLayer.clearLayers();
        const located = [];

        items.forEach((destination) => {
            const coordinates = getCoordinates(destination);
            if (!coordinates) return;

            const { latitude, longitude } = coordinates;
            located.push([latitude, longitude]);

            const marker = window.L.marker([latitude, longitude]);
            const popup = document.createElement("div");
            popup.className = "destination-map-popup";

            const heading = document.createElement("strong");
            heading.textContent = textValue(destination.name) || "Supported destination";
            popup.appendChild(heading);

            const locationText = [
                getLocation(destination).address,
                getLocation(destination).region,
                getLocation(destination).country
            ].filter(Boolean).join(", ");

            if (locationText) {
                const paragraph = document.createElement("p");
                paragraph.textContent = locationText;
                popup.appendChild(paragraph);
            }

            const link = document.createElement("a");
            link.href = "booking.html";
            link.textContent = "Book a vehicle";
            popup.appendChild(link);

            marker.bindPopup(popup);
            marker.addTo(markerLayer);
        });

        if (located.length === 1) {
            map.setView(located[0], 11);
        } else if (located.length > 1) {
            map.fitBounds(window.L.latLngBounds(located), { padding: [28, 28], maxZoom: 11 });
        } else {
            map.setView([0.3476, 32.5825], 7);
        }

        if (mapNote) {
            mapNote.textContent = located.length
                ? `${located.length} mapped destination${located.length === 1 ? "" : "s"} shown.`
                : "No published destinations have map coordinates yet. Please check again later.";
        }
    }

    function render() {
        if (!list) return;

        list.replaceChildren();
        const query = input?.value.trim().toLowerCase() || "";
        const selectedType = type?.value || "";

        const filtered = destinations.filter((item) => {
            const location = getLocation(item);
            const searchable = [
                item.name,
                item.description,
                location.address,
                location.region,
                location.country,
                item.category
            ].map(textValue).join(" ").toLowerCase();

            return (!query || searchable.includes(query)) &&
                (!selectedType || textValue(item.category) === selectedType);
        });

        filtered.forEach((destination) => {
            if (!template?.content) return;
            const fragment = template.content.cloneNode(true);
            const setText = (field, value) => {
                const element = fragment.querySelector(`[data-field="${field}"]`);
                if (element) element.textContent = textValue(value);
            };

            const location = getLocation(destination);
            setText("destination-type", destination.category);
            setText("destination-name", destination.name);
            setText("destination-location", [
                location.address,
                location.region,
                location.country
            ].filter(Boolean).join(", ") || location);

            setText("destination-description", destination.description);

            const image = fragment.querySelector('[data-field="destination-image"]');
            const imageUrl = typeof destination.image === "string"
                ? destination.image
                : destination.image?.url;

            if (image && typeof imageUrl === "string" &&
                /^(https?:\/\/|\/)/i.test(imageUrl)) {
                image.src = imageUrl;
                image.alt = textValue(destination.name) || "Destination";
            } else if (image) {
                image.closest(".destination-image-link")?.setAttribute("hidden", "");
            }

            const detailsUrl = safeLocalUrl(destination.url);
            fragment.querySelectorAll('[data-field="destination-details-link"]').forEach((link) => {
                link.href = detailsUrl;
            });

            const bookingLink = fragment.querySelector('[data-field="destination-booking-link"]');
            if (bookingLink) bookingLink.href = "booking.html";

            const options = fragment.querySelector('[data-content="destination-rental-options"]');
            const rentalOptions = destination.metadata?.rentalOptions;
            if (options && Array.isArray(rentalOptions) && rentalOptions.length) {
                options.replaceChildren();
                rentalOptions.forEach((option) => {
                    const item = document.createElement("p");
                    item.textContent = textValue(option);
                    if (item.textContent) options.appendChild(item);
                });
                options.hidden = options.children.length === 0;
            } else if (options) {
                options.hidden = true;
            }

            list.appendChild(fragment);
        });

        show(empty, filtered.length === 0);
        if (count) count.textContent =
            `${filtered.length} destination${filtered.length === 1 ? "" : "s"} found`;

        updateMap(filtered);
    }

    async function load() {
        show(error, false);
        show(loading, true);
        if (list) list.setAttribute("aria-busy", "true");

        if (!api?.get) {
            show(error, true);
            show(loading, false);
            return;
        }

        try {
            const response = await api.get("/destinations?limit=100");
            destinations = getItems(response).filter((item) =>
                item && (item.status || item.publicationStatus) === "published"
            );
            populateTypes();
            render();
        } catch (err) {
            show(error, true);
            if (mapNote) mapNote.textContent = "Destination map is temporarily unavailable.";
            console.error("Destinations are unavailable:", err?.message);
        } finally {
            show(loading, false);
            if (list) list.setAttribute("aria-busy", "false");
        }
    }

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        render();
    });
    input?.addEventListener("input", render);
    type?.addEventListener("change", render);

    document.addEventListener("click", (event) => {
        const action = event.target.closest("[data-action]")?.dataset.action;
        if (action === "clear-destination-search") {
            if (input) input.value = "";
            if (type) type.value = "";
            render();
        }
        if (action === "retry-destinations") load();
    });

    load();
    return { refresh: load };
}

export default initDestinationsPage;
