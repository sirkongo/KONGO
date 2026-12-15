function required(value) {
    return value !== undefined && value !== null && String(value).trim() !== "";
}

function validDate(value) {
    return required(value) && Number.isFinite(new Date(value).getTime());
}

export function validateBookingDetails(data = {}) {
    const errors = {};
    const pickupAt = data.pickupAt || data.pickup;
    const returnAt = data.returnAt || data.return;

    if (!required(data.vehicleId)) errors.vehicleId = "Select a vehicle.";
    if (!validDate(pickupAt)) errors.pickupAt = "Enter a valid pickup date and time.";
    if (!validDate(returnAt)) errors.returnAt = "Enter a valid return date and time.";
    if (validDate(pickupAt) && validDate(returnAt) && new Date(returnAt) <= new Date(pickupAt)) {
        errors.returnAt = "Return must be after pickup.";
    }
    if (!required(data.pickupLocation)) errors.pickupLocation = "Enter a pickup location.";
    if (!required(data.returnLocation)) errors.returnLocation = "Enter a return location.";
    if (!required(data.rentalType) || String(data.rentalType).length > 60) {
        errors.rentalType = "Select a rental type supported by this vehicle.";
    }

    return { valid: Object.keys(errors).length === 0, errors };
}

export function validateDriverDetails(data = {}) {
    const errors = {};
    if (data.firstName !== undefined && !required(data.firstName)) errors.firstName = "Enter the driver's first name.";
    if (data.lastName !== undefined && !required(data.lastName)) errors.lastName = "Enter the driver's last name.";
    if (data.phone !== undefined && !required(data.phone)) errors.phone = "Enter a contact phone number.";
    if (data.rentalType === "self_drive" && data.drivingVerificationRequired === true && data.drivingVerified !== true) {
        errors.drivingVerified = "Driving licence verification is required for this booking.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
}

export function validateBookingForm(data = {}) {
    const details = validateBookingDetails(data);
    const driver = validateDriverDetails(data);
    return {
        valid: details.valid && driver.valid,
        errors: { ...details.errors, ...driver.errors }
    };
}
