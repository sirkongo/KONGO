
function required(value) {
    return value !== undefined &&
        value !== null &&
        String(value).trim() !== "";
}

function validDate(value) {
    return required(value) &&
        Number.isFinite(new Date(value).getTime());
}

export function validateBookingDetails(data = {}) {
    const errors = {};

    if (!required(data.vehicleId)) {
        errors.vehicleId = "Select a vehicle.";
    }

    if (!validDate(data.pickup)) {
        errors.pickup = "Enter a valid pickup date and time.";
    }

    if (!validDate(data.return)) {
        errors.return = "Enter a valid return date and time.";
    }

    if (
        validDate(data.pickup) &&
        validDate(data.return) &&
        new Date(data.return) <= new Date(data.pickup)
    ) {
        errors.return = "Return must be after pickup.";
    }

    if (!required(data.pickupLocation)) {
        errors.pickupLocation = "Enter a pickup location.";
    }

    if (!required(data.returnLocation)) {
        errors.returnLocation = "Enter a return location.";
    }

    if (!["self_drive", "chauffeur"].includes(data.rentalType)) {
        errors.rentalType = "Select a valid rental type.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateDriverDetails(data = {}) {
    const errors = {};

    if (!required(data.firstName)) {
        errors.firstName = "Enter the driver's first name.";
    }

    if (!required(data.lastName)) {
        errors.lastName = "Enter the driver's last name.";
    }

    if (!required(data.phone)) {
        errors.phone = "Enter a contact phone number.";
    }

    // A licence is not a general account-registration requirement.
    // Self-drive eligibility must also be checked by the backend.
    if (
        data.rentalType === "self_drive" &&
        data.drivingVerificationRequired === true &&
        data.drivingVerified !== true
    ) {
        errors.drivingVerified =
            "Driving licence verification is required for this booking.";
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors
    };
}

export function validateBookingForm(data = {}) {
    const details = validateBookingDetails(data);
    const driver = validateDriverDetails(data);

    return {
        valid: details.valid && driver.valid,
        errors: {
            ...details.errors,
            ...driver.errors
        }
    };
}
