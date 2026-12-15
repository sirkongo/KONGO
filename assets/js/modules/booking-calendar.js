
function parseDate(value) {
    const date = value instanceof Date ? new Date(value) : new Date(value);

    if (!Number.isFinite(date.getTime())) {
        throw new TypeError("A valid date is required.");
    }

    return date;
}

function startOfDay(value) {
    const date = parseDate(value);
    date.setHours(0, 0, 0, 0);
    return date;
}

export function isValidRentalRange(pickup, returned) {
    try {
        return parseDate(returned).getTime() >
            parseDate(pickup).getTime();
    } catch {
        return false;
    }
}

export function getCalendarMonth(year, month) {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return {
        year: firstDay.getFullYear(),
        month: firstDay.getMonth(),
        firstWeekday: firstDay.getDay(),
        daysInMonth,
        days: Array.from(
            { length: daysInMonth },
            (_, index) => index + 1
        )
    };
}

export function isDateSelectable(value, {
    minimumDate = new Date(),
    maximumDate = null,
    unavailableDates = []
} = {}) {
    const selected = startOfDay(value);
    const minimum = startOfDay(minimumDate);

    if (selected < minimum) return false;

    if (maximumDate && selected > startOfDay(maximumDate)) {
        return false;
    }

    const unavailable = new Set(
        unavailableDates.map(date => startOfDay(date).toDateString())
    );

    return !unavailable.has(selected.toDateString());
}

export function validateCalendarSelection({
    pickup,
    returned,
    options = {}
} = {}) {
    const errors = {};

    if (!pickup) {
        errors.pickup = "Select a pickup date.";
    } else if (!isDateSelectable(pickup, options)) {
        errors.pickup = "The selected pickup date is unavailable.";
    }

    if (!returned) {
        errors.returned = "Select a return date.";
    } else if (!isDateSelectable(returned, options)) {
        errors.returned = "The selected return date is unavailable.";
    }

    if (
        pickup &&
        returned &&
        !isValidRentalRange(pickup, returned)
    ) {
        errors.returned = "Return must be after pickup.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}
