function toFiniteNumber(value, fieldName) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
        throw new TypeError(`${fieldName} must be a valid non-negative number.`);
    }
    return number;
}

function currencyDigits(currency = "UGX") {
    try {
        return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
    } catch {
        return 2;
    }
}

export function minorToMajor(amountMinor, currency = "UGX") {
    const amount = toFiniteNumber(amountMinor, "Amount in minor units");
    return amount / (10 ** currencyDigits(currency));
}

export function formatMinorAmount(amountMinor, currency = "UGX", locale) {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(minorToMajor(amountMinor, currency));
}

export function calculateRentalDuration(pickup, returned) {
    const start = new Date(pickup).getTime();
    const end = new Date(returned).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) throw new TypeError("Valid pickup and return dates are required.");
    if (end <= start) throw new RangeError("Return must be after pickup.");
    const milliseconds = end - start;
    const hours = milliseconds / 3600000;
    return { milliseconds, hours, days: Math.ceil(hours / 24), fullDays: Math.floor(hours / 24) };
}

export function calculateBookingEstimate({
    pickup, returned, dailyRate, dailyRateMinor, weeklyRate, monthlyRate,
    fees = [], extras = [], discount = 0, currency = "UGX"
} = {}) {
    const duration = calculateRentalDuration(pickup, returned);
    const daily = dailyRateMinor !== undefined
        ? minorToMajor(dailyRateMinor, currency)
        : toFiniteNumber(dailyRate, "Daily rate");
    const days = duration.days;
    let rentalAmount = daily * days;
    let pricingBasis = "daily";

    if (weeklyRate !== undefined && days >= 7) {
        const weekly = toFiniteNumber(weeklyRate, "Weekly rate");
        const weeklyTotal = Math.floor(days / 7) * weekly + (days % 7) * daily;
        if (weeklyTotal < rentalAmount) { rentalAmount = weeklyTotal; pricingBasis = "weekly"; }
    }
    if (monthlyRate !== undefined && days >= 30) {
        const monthly = toFiniteNumber(monthlyRate, "Monthly rate");
        const monthlyTotal = Math.floor(days / 30) * monthly + (days % 30) * daily;
        if (monthlyTotal < rentalAmount) { rentalAmount = monthlyTotal; pricingBasis = "monthly"; }
    }

    const feeTotal = fees.reduce((sum, item) => sum + toFiniteNumber(item.amount, "Fee amount"), 0);
    const extrasTotal = extras.reduce((sum, item) => sum + toFiniteNumber(item.amount, "Extra amount"), 0);
    const discountAmount = toFiniteNumber(discount, "Discount");
    const subtotal = rentalAmount + feeTotal + extrasTotal;

    return {
        currency, duration, pricingBasis, rentalAmount, fees: feeTotal,
        extras: extrasTotal, discount: discountAmount,
        subtotal, estimatedTotal: Math.max(0, subtotal - discountAmount),
        isEstimate: true, requiresBackendConfirmation: true
    };
}
