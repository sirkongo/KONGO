
export function normalizeInvoice(invoice = {}) {
    return {
        id: invoice.id || invoice.invoiceId || "",
        reference: invoice.reference || invoice.invoiceNumber || "",
        bookingId: invoice.bookingId || "",
        issuedAt: invoice.issuedAt || null,
        currency: invoice.currency || "",
        total: Number.isFinite(Number(invoice.total))
            ? Number(invoice.total)
            : null,
        status: invoice.status || "unknown",
        downloadUrl: invoice.downloadUrl || invoice.url || ""
    };
}

export function validateInvoice(invoice) {
    const normalized = normalizeInvoice(invoice);
    const errors = {};

    if (!normalized.id && !normalized.reference) {
        errors.id = "Invoice reference is unavailable.";
    }

    if (
        normalized.downloadUrl &&
        !isSafeDownloadUrl(normalized.downloadUrl)
    ) {
        errors.downloadUrl = "Invoice download URL is not valid.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
        invoice: normalized
    };
}

export function isSafeDownloadUrl(value) {
    try {
        const url = new URL(value, location.origin);

        return (
            url.protocol === "https:" ||
            (url.protocol === "http:" && url.origin === location.origin)
        );
    } catch {
        return false;
    }
}

export function createInvoiceDownloadLink(invoice, options = {}) {
    const result = validateInvoice(invoice);

    if (!result.valid || !result.invoice.downloadUrl) {
        throw new Error("A verified invoice download is not available.");
    }

    const link = document.createElement("a");
    link.href = result.invoice.downloadUrl;
    link.textContent = options.label || "Download invoice";
    link.rel = "noopener noreferrer";

    if (options.targetBlank === true) {
        link.target = "_blank";
    }

    return link;
}
