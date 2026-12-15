
/* =========================================================
   SIR KONG RIDES — JS
   vehicle-gallery.js
   ========================================================= */

export function normalizeGalleryImages(vehicle = {}) {
    const images = [];

    if (vehicle.image) {
        images.push(vehicle.image);
    }

    if (vehicle.mainImage) {
        images.push(vehicle.mainImage);
    }

    if (Array.isArray(vehicle.images)) {
        images.push(...vehicle.images);
    }

    if (Array.isArray(vehicle.gallery)) {
        images.push(...vehicle.gallery);
    }

    const unique = new Set();

    return images.filter(image => {
        const value = typeof image === "string"
            ? image
            : image?.url;

        if (typeof value !== "string" || !value.trim()) {
            return false;
        }

        if (unique.has(value)) return false;

        unique.add(value);
        return true;
    }).map(image => {
        if (typeof image === "string") {
            return {
                url: image,
                alt: vehicle.name
                    ? `${vehicle.name} vehicle photo`
                    : "Vehicle photo"
            };
        }

        return {
            url: image.url,
            alt: image.alt || (
                vehicle.name
                    ? `${vehicle.name} vehicle photo`
                    : "Vehicle photo"
            )
        };
    });
}

export function getGalleryImage(images = [], index = 0) {
    if (!images.length) return null;

    const safeIndex = Math.max(
        0,
        Math.min(Number(index) || 0, images.length - 1)
    );

    return images[safeIndex];
}

export function getNextGalleryIndex(images = [], currentIndex = 0) {
    if (!images.length) return 0;

    return (currentIndex + 1) % images.length;
}

export function getPreviousGalleryIndex(images = [], currentIndex = 0) {
    if (!images.length) return 0;

    return (
        currentIndex - 1 + images.length
    ) % images.length;
}

export function createGalleryState(vehicle = {}) {
    const images = normalizeGalleryImages(vehicle);

    return {
        images,
        currentIndex: 0,
        total: images.length,
        currentImage: images[0] || null
    };
}

export function updateGalleryState(state, index) {
    const images = state?.images || [];
    const currentImage = getGalleryImage(images, index);

    return {
        ...state,
        currentIndex: currentImage
            ? images.indexOf(currentImage)
            : 0,
        currentImage,
        total: images.length
    };
}

export function getGalleryCounter(state = {}) {
    if (!state.total) return "0 / 0";

    return `${state.currentIndex + 1} / ${state.total}`;
}
