/* =========================================================
   SIR KONG RIDES
   File: assets/js/utils/constants.js
   Purpose: Shared application constants and configuration.
   ========================================================= */

export const APP = Object.freeze({
 NAME: "SIR KONG RIDES",
 DEFAULT_LOCALE: "en-UG",
 DEFAULT_CURRENCY: "UGX",
 DEFAULT_COUNTRY: "UG",
 DEFAULT_COUNTRY_NAME: "Uganda"
});

export const STORAGE_KEYS = Object.freeze({
 AUTH_TOKEN: "sir_kong_rides_token",
 USER: "sir_kong_rides_user",
 SESSION: "sir_kong_rides_session",
 BOOKING_DRAFT: "sir_kong_rides_booking_draft",
 WISHLIST: "sir_kong_rides_wishlist",
 COOKIE_CONSENT: "sir_kong_rides_cookie_consent",
 THEME: "sir_kong_rides_theme",
 LANGUAGE: "sir_kong_rides_language"
});

export const BOOKING_STATUS = Object.freeze({
 PENDING: "pending",
 AWAITING_PAYMENT: "awaiting_payment",
 CONFIRMED: "confirmed",
 ACTIVE: "active",
 COMPLETED: "completed",
 CANCELLED: "cancelled",
 REJECTED: "rejected",
 EXPIRED: "expired",
 FAILED: "failed"
});

export const PAYMENT_STATUS = Object.freeze({
 PENDING: "pending",
 PROCESSING: "processing",
 PAID: "paid",
 SUCCESS: "success",
 FAILED: "failed",
 CANCELLED: "cancelled",
 REFUNDED: "refunded",
 PARTIALLY_REFUNDED: "partially_refunded"
});

export const VERIFICATION_STATUS = Object.freeze({
 NOT_SUBMITTED: "not_submitted",
 PENDING: "pending",
 UNDER_REVIEW: "under_review",
 VERIFIED: "verified",
 REJECTED: "rejected",
 RESUBMISSION_REQUIRED: "resubmission_required"
});

export const RENTAL_TYPES = Object.freeze({
 SELF_DRIVE: "self-drive",
 CHAUFFEUR: "chauffeur"
});

export const USER_ROLES = Object.freeze({
 CUSTOMER: "customer"
});

export const API = Object.freeze({
 DEFAULT_TIMEOUT: 30000,
 DEFAULT_HEADERS: Object.freeze({
  Accept: "application/json"
 })
});

export const LIMITS = Object.freeze({
 MIN_PASSWORD_LENGTH: 8,
 MAX_PASSWORD_LENGTH: 128,
 MIN_NAME_LENGTH: 2,
 MAX_NAME_LENGTH: 80,
 MAX_MESSAGE_LENGTH: 5000,
 MAX_SEARCH_LENGTH: 150,
 MAX_PHONE_LENGTH: 20,
 MAX_EMAIL_LENGTH: 254,
 MAX_PROFILE_PHOTO_SIZE: 5 * 1024 * 1024,
 MAX_IDENTITY_DOCUMENT_SIZE: 10 * 1024 * 1024,
 MAX_IMAGE_SIZE: 5 * 1024 * 1024
});

export const DATE_FORMATS = Object.freeze({
 DATE: "dd/MM/yyyy",
 DATE_TIME: "dd/MM/yyyy HH:mm",
 TIME: "HH:mm"
});

export const SUPPORTED_IMAGE_TYPES = Object.freeze([
 "image/jpeg",
 "image/png",
 "image/webp"
]);

export const SUPPORTED_DOCUMENT_TYPES = Object.freeze([
 "application/pdf",
 "image/jpeg",
 "image/png"
]);

export const EVENTS = Object.freeze({
 AUTH_CHANGED: "sir-kong:auth-changed",
 BOOKING_UPDATED: "sir-kong:booking-updated",
 WISHLIST_UPDATED: "sir-kong:wishlist-updated",
 NOTIFICATION_RECEIVED: "sir-kong:notification-received",
 PROFILE_UPDATED: "sir-kong:profile-updated"
});

export const ROUTES = Object.freeze({
 HOME: "index.html",
 FLEET: "fleet.html",
 LOGIN: "login.html",
 REGISTER: "register.html",
 DASHBOARD: "dashboard.html",
 BOOKINGS: "bookings.html",
 SETTINGS: "settings.html"
});

export default Object.freeze({
 APP,
 STORAGE_KEYS,
 BOOKING_STATUS,
 PAYMENT_STATUS,
 VERIFICATION_STATUS,
 RENTAL_TYPES,
 USER_ROLES,
 API,
 LIMITS,
 DATE_FORMATS,
 SUPPORTED_IMAGE_TYPES,
 SUPPORTED_DOCUMENT_TYPES,
 EVENTS,
 ROUTES
});