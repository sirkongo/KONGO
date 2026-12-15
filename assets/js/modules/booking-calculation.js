
function toFiniteNumber(value, fieldName) {
    const number = Number(value);

    if (!Number.isFinite(number) || number < 0) {
        throw new TypeError(`${fieldName} must be a valid non-negative number.`);
    }

    return number;
}

export function calculateRentalDuration(pickup, returned) {
    const start = new Date(pickup).getTime();
    const end = new Date(returned).getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end)) {
        throw new TypeError("Valid pickup and return dates are required.");
    }

    if (end <= start) {
        throw new RangeError("Return must be after pickup.");
    }

    const milliseconds = end - start;
    const hours = milliseconds / 3600000;

    return {
        milliseconds,
        hours,
        days: Math.ceil(hours / 24),
        fullDays: Math.floor(hours / 24)
    };
}

export function calculateBookingEstimate({
    pickup,
    returned,
    dailyRate,
    weeklyRate,
    monthlyRate,
    fees = [],
    extras = [],
    discount = 0,
    currency = ""
} = {}) {
    const duration = calculateRentalDuration(pickup, returned);

    const daily = toFiniteNumber(dailyRate, "Daily rate");
    const days = duration.days;

    let rentalAmount = daily * days;
    let pricingBasis = "daily";

    if (weeklyRate !== undefined && days >= 7) {
        const weekly = toFiniteNumber(weeklyRate, "Weekly rate");
        const weeks = Math.floor(days / 7);
        const remainingDays = days % 7;

        const weeklyTotal = (weeks * weekly) + (remainingDays * daily);

        if (weeklyTotal < rentalAmount) {
            rentalAmount = weeklyTotal;
            pricingBasis = "weekly";
        }
    }

    if (monthlyRate !== undefined && days >= 30) {
        const monthly = toFiniteNumber(monthlyRate, "Monthly rate");
        const months = Math.floor(days / 30);
        const remainingDays = days % 30;

        const monthlyTotal = (months * monthly) + (remainingDays * daily);

        if (monthlyTotal < rentalAmount) {
            rentalAmount = monthlyTotal;
            pricingBasis = "monthly";
        }
    }

    const feeTotal = fees.reduce(
        (sum, item) => sum + toFiniteNumber(item.amount, "Fee amount"),
        0
    );

    const extrasTotal = extras.reduce(
        (sum, item) => sum + toFiniteNumber(item.amount, "Extra amount"),
        0
    );

    const discountAmount = toFiniteNumber(discount, "Discount");

    const subtotal = rentalAmount + feeTotal + extrasTotal;
    const total = Math.max(0, subtotal - discountAmount);

    return {
        currency,
        duration,
        pricingBasis,
        rentalAmount,
        fees: feeTotal,
        extras: extrasTotal,
        discount: discountAmount,
        subtotal,
        estimatedTotal: total,
        isEstimate: true,
        requiresBackendConfirmation: true
    };
}
