# SIR KONG RIDES — Customer Frontend

**Premium Car Rental Platform | Customer Website & Progressive Web App**

SIR KONG RIDES is a responsive customer-facing car rental website designed to let customers explore vehicles, make bookings, manage reservations, complete payments, manage their accounts, communicate with support, and access rental services.

This repository contains the **customer frontend only**. The backend and administration system are maintained separately.

---

## 1. Project Overview

### Project Information

| Property | Details |
|---|---|
| Project name | SIR KONG RIDES |
| Project type | Customer-facing car rental frontend |
| Website | https://sirkongrides.com |
| Frontend | HTML5, CSS3, JavaScript |
| JavaScript architecture | Vanilla JavaScript ES Modules |
| Authentication | Backend-managed JWT |
| Backend communication | REST API |
| API prefix | `/api/v1` |
| Database | Managed by the separate backend |
| Deployment | Static web hosting |
| PWA support | Service Worker and Web App Manifest |
| Responsive support | Desktop, tablet and mobile |
| Frameworks | No frontend framework required |
| TypeScript | Not used |

### Main Objectives

The frontend provides the following customer services:

1. Browse the available vehicle fleet.
2. View individual vehicle information.
3. Search and filter vehicles.
4. Check vehicle availability.
5. Create rental bookings.
6. Review booking information.
7. Complete checkout and payment.
8. View booking history.
9. Manage customer profiles.
10. Complete identity verification.
11. Submit optional driving licence verification.
12. Manage account preferences.
13. Receive notifications.
14. Communicate through customer messaging.
15. Submit support requests.
16. Manage wishlists.
17. Access invoices and booking-related information where supported by the backend.
18. Install and use the website as a Progressive Web App.

---

# 2. Technology Architecture

The project uses a modular frontend architecture.

### HTML5

Each website page has its own HTML file.

HTML is responsible for:
- Page structure.
- Forms and input fields.
- Navigation elements.
- Content sections.
- Data attributes used by JavaScript.
- Accessibility attributes.
- Loading the appropriate CSS and JavaScript files.

### CSS3

The styling system is separated into:
- Global styles.
- Layout styles.
- Navigation styles.
- Reusable component styles.
- Individual page styles.
- Responsive styles.
- PWA styles.

### Vanilla JavaScript

The application uses native JavaScript ES Modules.

JavaScript handles:
- Application initialization.
- Page initialization.
- Authentication.
- API communication.
- Customer interactions.
- Form validation.
- Navigation.
- Booking workflows.
- Payment workflows.
- Notifications.
- Customer account operations.

No React, Vue, Angular, TypeScript or other frontend framework is required.

### Backend Integration

The frontend communicates with the separately deployed backend using HTTP requests.

The backend is responsible for:
- Authentication.
- Customer accounts.
- JWT issuance and verification.
- Refresh-token management.
- Vehicle information.
- Availability.
- Bookings.
- Payments.
- Customer documents.
- Verification.
- Notifications.
- Messages.
- Support tickets.
- Customer preferences.
- Database operations.

The frontend must never directly access private backend credentials or database administration credentials.

---

# 3. Complete Project Structure

The following represents the directory structure included in the project archive.

```text
SIR-KONG-RIDES/
│
├── README.md
│
├── index.html
├── about.html
├── fleet.html
├── vehicle.html
├── services.html
├── destinations.html
├── contact.html
├── faq.html
├── terms.html
├── privacy.html
│
├── login.html
├── register.html
├── forgot-password.html
├── reset-password.html
├── verify-email.html
│
├── dashboard.html
├── profile.html
├── settings.html
├── verification.html
├── wishlist.html
│
├── booking.html
├── bookings.html
├── booking-details.html
├── booking-success.html
├── checkout.html
├── rentals.html
│
├── notifications.html
├── messages.html
├── support.html
│
├── offline.html
├── manifest.json
├── service-worker.js
│
└── assets/
    │
    ├── css/
    │   │
    │   ├── reset.css
    │   ├── variables.css
    │   ├── typography.css
    │   ├── base.css
    │   ├── utilities.css
    │   ├── layout.css
    │   ├── header.css
    │   ├── navbar.css
    │   ├── sidebar.css
    │   ├── bottom-navigation.css
    │   ├── footer.css
    │   ├── breadcrumbs.css
    │   ├── animations.css
    │   ├── responsive.css
    │   └── pwa.css
    │
    │   ├── components/
    │   │   ├── buttons.css
    │   │   ├── cards.css
    │   │   ├── forms.css
    │   │   ├── inputs.css
    │   │   ├── alerts.css
    │   │   ├── badges.css
    │   │   ├── dropdowns.css
    │   │   ├── filters.css
    │   │   ├── image-gallery.css
    │   │   ├── loaders.css
    │   │   ├── modals.css
    │   │   ├── notifications.css
    │   │   ├── pagination.css
    │   │   ├── search.css
    │   │   ├── skeleton.css
    │   │   ├── tables.css
    │   │   ├── tooltips.css
    │   │   └── empty-states.css
    │   │
    │   └── pages/
    │       ├── home.css
    │       ├── index.css
    │       ├── about.css
    │       ├── fleet.css
    │       ├── vehicle.css
    │       ├── services.css
    │       ├── destinations.css
    │       ├── contact.css
    │       ├── faq.css
    │       ├── terms.css
    │       ├── privacy.css
    │       ├── login.css
    │       ├── register.css
    │       ├── authentication.css
    │       ├── forgot-password.css
    │       ├── reset-password.css
    │       ├── dashboard.css
    │       ├── profile.css
    │       ├── settings.css
    │       ├── verification.css
    │       ├── wishlist.css
    │       ├── booking.css
    │       ├── booking-calendar.css
    │       ├── booking-details.css
    │       ├── booking-success.css
    │       ├── bookings.css
    │       ├── checkout.css
    │       ├── rentals.css
    │       ├── payments.css
    │       ├── invoices.css
    │       ├── notifications.css
    │       ├── messages.css
    │       ├── chat.css
    │       ├── support.css
    │       ├── maps.css
    │       ├── pricing.css
    │       ├── reviews.css
    │       ├── hero.css
    │       └── offline.css
    │
    ├── js/
    │   │
    │   ├── app.js
    │   ├── config.js
    │   ├── api.js
    │   ├── auth.js
    │   ├── components.js
    │   ├── navigation.js
    │   ├── validation.js
    │   ├── analytics.js
    │   ├── notifications.js
    │   │
    │   ├── utils/
    │   │   ├── constants.js
    │   │   ├── validators.js
    │   │   ├── formatters.js
    │   │   └── helpers.js
    │   │
    │   ├── components/
    │   │   ├── navbar.js
    │   │   ├── sidebar.js
    │   │   ├── header.js
    │   │   ├── footer.js
    │   │   ├── modal.js
    │   │   ├── toast.js
    │   │   ├── skeleton.js
    │   │   └── helpers.js
    │   │
    │   ├── modules/
    │   │   ├── booking-status.js
    │   │   ├── payment-processing.js
    │   │   ├── profile.js
    │   │   ├── payment-status.js
    │   │   ├── booking-validation.js
    │   │   ├── payment-methods.js
    │   │   ├── vehicle-search.js
    │   │   ├── support-tickets.js
    │   │   ├── verification-status.js
    │   │   ├── session-manager.js
    │   │   ├── document-upload.js
    │   │   ├── profile-completion.js
    │   │   ├── profile-photo.js
    │   │   ├── document-validation.js
    │   │   ├── account-security.js
    │   │   ├── booking-engine.js
    │   │   ├── document-preview.js
    │   │   ├── analysis.js
    │   │   ├── image-upload.js
    │   │   ├── booking-calendar.js
    │   │   ├── account-preferences.js
    │   │   ├── profile-validation.js
    │   │   ├── invoices.js
    │   │   ├── wishlist-manager.js
    │   │   ├── messaging.js
    │   │   ├── identity-verification.js
    │   │   ├── vehicle-availability.js
    │   │   ├── vehicle-gallery.js
    │   │   ├── driving-verification.js
    │   │   ├── notification-manager.js
    │   │   ├── booking-calculation.js
    │   │   └── vehicle-filters.js
    │   │
    │   └── pages/
    │       ├── home.js
    │       ├── fleet.js
    │       ├── vehicle.js
    │       ├── about.js
    │       ├── services.js
    │       ├── destinations.js
    │       ├── contact.js
    │       ├── faq.js
    │       ├── terms.js
    │       ├── privacy.js
    │       ├── login.js
    │       ├── register.js
    │       ├── forgot-password.js
    │       ├── reset-password.js
    │       ├── verify-email.js
    │       ├── dashboard.js
    │       ├── bookings.js
    │       ├── booking-details.js
    │       ├── rentals.js
    │       ├── booking.js
    │       ├── checkout.js
    │       ├── booking-success.js
    │       ├── profile.js
    │       ├── verification.js
    │       ├── wishlist.js
    │       ├── notifications.js
    │       ├── messages.js
    │       └── support.js
    │
    ├── images/
    │   ├── backgrounds/
    │   ├── banners/
    │   ├── destinations/
    │   ├── illustrations/
    │   ├── logo/
    │   ├── profiles/
    │   ├── services/
    │   └── vehicles/
    │
    ├── icons/
    │   ├── app/
    │   ├── navigation/
    │   ├── payments/
    │   ├── status/
    │   └── vehicles/
    │
    └── fonts/
```

**Important:** The tree describes the supplied project organization. Some CSS files and modules are reusable resources and are not necessarily imported by every page.

---

# 4. Website Pages and Responsibilities

## 4.1 Public Pages

| File | Purpose |
|---|---|
| `index.html` | Main landing page |
| `about.html` | Company information |
| `fleet.html` | Vehicle fleet catalogue |
| `vehicle.html` | Individual vehicle information |
| `services.html` | Rental services |
| `destinations.html` | Destinations and travel information |
| `contact.html` | Contact information and contact form |
| `faq.html` | Frequently asked questions |
| `terms.html` | Terms and conditions |
| `privacy.html` | Privacy policy |

These pages are intended for customers who have not necessarily signed in.

## 4.2 Authentication Pages

| File | Purpose |
|---|---|
| `login.html` | Customer login |
| `register.html` | Customer account registration |
| `forgot-password.html` | Password reset request |
| `reset-password.html` | Set a new password |
| `verify-email.html` | Email verification |

Authentication is handled by the backend through JWT-based sessions.

The frontend must not use Firebase Authentication.

## 4.3 Customer Account Pages

| File | Purpose |
|---|---|
| `dashboard.html` | Customer dashboard |
| `profile.html` | Customer profile management |
| `settings.html` | Account and preference settings |
| `verification.html` | Identity and driving verification |
| `wishlist.html` | Saved vehicles |

## 4.4 Booking and Rental Pages

| File | Purpose |
|---|---|
| `booking.html` | Booking creation |
| `bookings.html` | Customer booking history |
| `booking-details.html` | Individual booking information |
| `booking-success.html` | Booking result |
| `checkout.html` | Booking checkout |
| `rentals.html` | Rental information |

## 4.5 Communication Pages

| File | Purpose |
|---|---|
| `notifications.html` | Customer notifications |
| `messages.html` | Customer messaging |
| `support.html` | Customer support |

## 4.6 PWA and Offline Pages

| File | Purpose |
|---|---|
| `offline.html` | Offline fallback page |
| `manifest.json` | PWA installation metadata |
| `service-worker.js` | Caching and offline functionality |

---

# 5. Application Initialization

The main frontend entry point is:

```text
assets/js/app.js
```

Most HTML pages load the application using:

```html
<script type="module" src="assets/js/app.js"></script>
```

The application initializer is responsible for:

1. Determining the current page.
2. Checking whether the page requires authentication.
3. Initializing the authentication session.
4. Redirecting unauthenticated customers.
5. Handling authenticated customers visiting login pages.
6. Initializing reusable components.
7. Initializing global navigation.
8. Initializing analytics.
9. Initializing notification badges.
10. Dynamically loading the appropriate page controller.
11. Dispatching the application-ready event.

### Page Controller Architecture

Individual page controllers are located in:

```text
assets/js/pages/
```

The application uses dynamic imports so that each page can load its own JavaScript controller.

For example:

```javascript
const pageRegistry = {
    login: () => import("./pages/login.js"),
    dashboard: () => import("./pages/dashboard.js"),
    settings: () => import("./pages/settings.js"),
    fleet: () => import("./pages/fleet.js")
};
```

Page controllers should expose an initialization function.

Supported patterns in the application initializer include:

```javascript
export function init() {
    // Page initialization
}
```

or:

```javascript
export async function initialize() {
    // Page initialization
}
```

or:

```javascript
export default function init() {
    // Page initialization
}
```

The controller should initialize only the functionality belonging to its page.

---

# 6. JWT Authentication Architecture

**Authentication is backend-managed JWT authentication.**

The frontend does not use Firebase Authentication.

The authentication implementation is separated into:

```text
assets/js/config.js
assets/js/api.js
assets/js/auth.js
assets/js/app.js
assets/js/pages/login.js
assets/js/pages/register.js
```

## 6.1 Authentication Flow

The expected authentication flow is:

1. Customer opens a protected page.
2. The application checks the existing session.
3. The frontend attempts to refresh the session using the backend.
4. The backend validates the refresh-token cookie.
5. The backend issues a new access JWT when appropriate.
6. The frontend retrieves the authenticated customer profile.
7. The customer is allowed to access protected pages.
8. If authentication fails, the customer is redirected to login.

## 6.2 Token Storage

The intended token-handling model is:

| Token | Storage |
|---|---|
| Access JWT | JavaScript memory |
| Refresh token | Secure, HttpOnly cookie |
| Password | Never stored by the frontend |
| Private backend credentials | Never exposed in frontend code |

The frontend must not store access tokens or refresh tokens in localStorage or sessionStorage.

The refresh cookie should be configured by the backend with suitable security attributes, including:

- `HttpOnly`
- `Secure`
- Appropriate `SameSite` policy
- Appropriate cookie path
- Appropriate expiration

## 6.3 Authentication Endpoints

The frontend configuration currently expects these backend endpoints:

| Operation | Configured endpoint |
|---|---|
| Login | `POST /api/v1/auth/login` |
| Register | `POST /api/v1/auth/register` |
| Refresh | `POST /api/v1/auth/refresh` |
| Logout | `POST /api/v1/auth/logout` |
| Logout all sessions | `POST /api/v1/auth/logout-all` |
| Current customer | `GET /api/v1/auth/me` |
| Forgot password | `POST /api/v1/auth/forgot-password` |
| Reset password | `POST /api/v1/auth/reset-password` |
| Verify email | `POST /api/v1/auth/verify-email` |
| Resend verification | `POST /api/v1/auth/resend-verification` |
| List sessions | `GET /api/v1/auth/sessions` |

These are the frontend's configured route expectations. The separate backend must implement compatible routes and request/response formats.

## 6.4 JWT Login Example

The frontend login controller sends credentials to the authentication service.

Conceptually:

```javascript
await auth.login({
    email,
    password
});
```

The authentication service communicates with the backend and manages the returned access token.

The frontend should never attempt to verify JWT signatures itself. JWT validation belongs to the backend.

---

# 7. Login and Protected-Page Redirects

The redirect system is important because customers may open a protected page directly.

For example:

```text
https://sirkongrides.com/SIR-KONG-RIDES/settings.html
```

If the customer is not authenticated, the application should redirect them to:

```text
https://sirkongrides.com/SIR-KONG-RIDES/login.html?returnTo=%2FSIR-KONG-RIDES%2Fsettings.html
```

After successful login, the customer should return to:

```text
/SIR-KONG-RIDES/settings.html
```

The intended redirect behavior is:

```text
Customer opens protected page
          |
          v
Authentication check
          |
          v
Valid JWT session?
       /       \
     Yes        No
      |          |
      v          v
 Open page    Open login
                 |
                 v
             Login succeeds
                 |
                 v
          Validate returnTo
                 |
                 v
         Open original page
```

### Redirect Security

The return destination must be validated.

The frontend should reject:

- External website URLs.
- URLs pointing to a different origin.
- Invalid destinations.
- Authentication-page redirect loops.
- Unexpected paths outside the application base path.

A valid destination should remain inside the SIR KONG RIDES application.

### Deployment Path

The frontend may be hosted at the domain root or inside a subdirectory.

Examples:

```text
Domain root:
/login.html
/settings.html
/assets/js/app.js
```

```text
Subdirectory:
/SIR-KONG-RIDES/login.html
/SIR-KONG-RIDES/settings.html
/SIR-KONG-RIDES/assets/js/app.js
```

The application base path and asset paths must match the actual deployment location.

Do not assume that a root-relative path beginning with `/` will work for a subdirectory deployment.

---

# 8. API Integration

The central API client is:

```text
assets/js/api.js
```

It is responsible for communicating with the backend.

The API client should centralize:

- Request construction.
- HTTP methods.
- Request headers.
- JSON serialization.
- Response parsing.
- Request timeouts.
- Access JWT authorization.
- Refresh-token cookie credentials.
- Authentication refresh.
- Error handling.
- Retry behavior.

### API Methods

The application uses an API client interface similar to:

```javascript
api.get(path);
api.post(path, data);
api.put(path, data);
api.patch(path, data);
api.delete(path);
```

Protected requests should send the access token using:

```http
Authorization: Bearer ACCESS_JWT
```

Refresh and session requests must include cookies when required:

```javascript
credentials: "include"
```

The frontend must not send private database credentials with API requests.

### Backend Configuration

The central configuration file is:

```text
assets/js/config.js
```

The current project contains:

```javascript
API_BASE_URL: "https://YOUR-BACKEND-DOMAIN",
API_PREFIX: "/api/v1",
API_TIMEOUT: 20000
```

Before deployment, replace the placeholder with the actual deployed backend origin.

Example format:

```javascript
API_BASE_URL: "https://your-backend.up.railway.app"
```

The resulting API base URL becomes:

```text
https://your-backend.up.railway.app/api/v1
```

Use the real backend domain. Do not use the example domain as a production endpoint.

---

# 9. Customer Booking System

The booking-related frontend pages and modules are organized around the customer booking lifecycle.

### Booking Pages

```text
booking.html
bookings.html
booking-details.html
booking-success.html
checkout.html
rentals.html
```

### Booking Modules

```text
assets/js/modules/
```

Relevant modules include:

- `booking-engine.js`
- `booking-validation.js`
- `booking-calendar.js`
- `booking-calculation.js`
- `booking-status.js`
- `vehicle-availability.js`
- `vehicle-search.js`
- `vehicle-filters.js`
- `vehicle-gallery.js`

### Expected Booking Lifecycle

```text
Browse vehicles
      |
      v
Select vehicle
      |
      v
Check availability
      |
      v
Enter rental details
      |
      v
Validate booking
      |
      v
Calculate rental charges
      |
      v
Create booking
      |
      v
Proceed to checkout
      |
      v
Payment processing
      |
      v
Booking result
```

The backend must remain responsible for final availability checks, booking validation, pricing authority, and booking creation.

The frontend must not be treated as the authoritative source of booking availability or rental prices.

---

# 10. Payment Architecture

Payment-related frontend files include:

```text
checkout.html
booking-success.html
```

Relevant JavaScript modules:

```text
assets/js/modules/payment-processing.js
assets/js/modules/payment-status.js
assets/js/modules/payment-methods.js
```

Relevant styling:

```text
assets/css/pages/checkout.css
assets/css/pages/payments.css
```

### Payment Responsibilities

The frontend can:

- Display available payment methods returned by the backend.
- Present checkout information.
- Submit payment requests.
- Display payment status.
- Display successful or failed payment results.
- Present booking confirmation information.

The backend must:

- Validate payment requests.
- Communicate with payment gateways.
- Verify payment callbacks and webhooks.
- Maintain payment records.
- Prevent duplicate payment processing.
- Confirm the final payment status.
- Update booking payment status.

Never place gateway secret keys, webhook secrets, private signing keys, or merchant credentials inside frontend JavaScript.

A successful payment page display must not be considered proof of payment. The backend must confirm the transaction.

---

# 11. Customer Profile and Verification

### Profile Pages

```text
profile.html
verification.html
```

### Profile Modules

```text
profile.js
profile-completion.js
profile-photo.js
profile-validation.js
```

### Verification Modules

```text
identity-verification.js
driving-verification.js
verification-status.js
document-upload.js
document-validation.js
document-preview.js
image-upload.js
```

### Verification Responsibilities

The frontend supports the customer verification workflow.

This can include:

- Customer identity information.
- Identity document submission.
- Document preview.
- Driving licence submission where required.
- Upload validation.
- Verification status display.
- Verification progress.

The backend must validate uploaded documents, securely store sensitive documents, control access, and determine verification status.

### Sensitive Document Security

Identity documents and driving licence documents must not be placed in public image folders.

Sensitive documents must not be:

- Publicly accessible.
- Stored in browser localStorage.
- Stored in browser sessionStorage.
- Cached by the service worker.
- Sent to third-party image services without explicit security approval.

The backend should provide controlled document upload and retrieval.

---

# 12. Customer Settings and Account Security

The settings page is:

```text
settings.html
```

Related modules:

```text
account-preferences.js
account-security.js
session-manager.js
```

The settings system can cover:

- Customer preferences.
- Language.
- Currency.
- Time zone.
- Date format.
- Email notifications.
- SMS notifications.
- Booking updates.
- Promotional notifications.
- Account security.
- Session management.
- Logout.
- Account deletion requests.

The backend remains responsible for saving customer preferences and validating account-security actions.

### Logout

Logout must:

1. Request backend session termination.
2. Allow the backend to clear or revoke the refresh session.
3. Clear the in-memory access JWT.
4. Clear the current customer state.
5. Redirect the browser to the correct application login page.

The settings page and global navigation must use the same authentication logout function.

---

# 13. Notifications, Messaging and Support

### Notifications

Files:

```text
notifications.html
assets/js/notifications.js
assets/js/modules/notification-manager.js
```

The notification system supports operations such as:

- Loading notifications.
- Displaying unread notification counts.
- Marking notifications as read.
- Marking all notifications as read.
- Removing notifications.
- Displaying notification dates and messages.

The frontend currently expects the notification API route:

```text
/api/v1/notifications
```

Additional expected operations include:

```text
GET    /notifications
PATCH  /notifications/:id/read
POST   /notifications/read-all
DELETE /notifications/:id
```

These are route expectations and must match the backend implementation.

### Messaging

Files:

```text
messages.html
assets/js/modules/messaging.js
assets/css/pages/messages.css
assets/css/pages/chat.css
```

The messaging interface is intended for customer communication.

The backend should control:

- Message ownership.
- Conversation access.
- Message persistence.
- Message delivery.
- Attachment authorization.
- Conversation status.

### Support

Files:

```text
support.html
assets/js/modules/support-tickets.js
```

The support interface is intended to let customers submit and manage support requests.

The backend should enforce customer ownership of support tickets and their messages.

---

# 14. Wishlist

Files:

```text
wishlist.html
assets/js/modules/wishlist-manager.js
assets/css/pages/wishlist.css
```

The wishlist functionality is intended to let customers save and manage vehicles they are interested in.

The backend should associate saved vehicles with the authenticated customer and validate that requested vehicles exist.

---

# 15. Reusable JavaScript Components

Reusable components are located in:

```text
assets/js/components/
```

| File | Responsibility |
|---|---|
| `navbar.js` | Navigation component |
| `sidebar.js` | Sidebar component |
| `header.js` | Header component |
| `footer.js` | Footer component |
| `modal.js` | Modal functionality |
| `toast.js` | Toast notifications |
| `skeleton.js` | Loading skeletons |
| `helpers.js` | Shared component helpers |

Additional global component initialization is handled through:

```text
assets/js/components.js
```

These components should be reused rather than duplicated across individual page controllers.

---

# 16. Utility JavaScript

Location:

```text
assets/js/utils/
```

| File | Responsibility |
|---|---|
| `constants.js` | Shared constants |
| `validators.js` | Validation helpers |
| `formatters.js` | Formatting utilities |
| `helpers.js` | General reusable helpers |

The main validation file is:

```text
assets/js/validation.js
```

The utility modules should remain independent of individual page layouts whenever possible.

---

# 17. CSS Architecture

The project separates styling into different layers.

## Global Styling

```text
assets/css/
```

Important files:

- `reset.css`
- `variables.css`
- `typography.css`
- `base.css`
- `utilities.css`
- `layout.css`
- `responsive.css`

These define the global styling foundation.

## Navigation and Layout

- `header.css`
- `navbar.css`
- `sidebar.css`
- `bottom-navigation.css`
- `footer.css`
- `breadcrumbs.css`

## Components

```text
assets/css/components/
```

Contains reusable styling for:

- Buttons.
- Cards.
- Forms.
- Inputs.
- Alerts.
- Badges.
- Dropdowns.
- Filters.
- Galleries.
- Loaders.
- Modals.
- Notifications.
- Pagination.
- Search.
- Skeleton loading.
- Tables.
- Tooltips.
- Empty states.

## Page Styles

```text
assets/css/pages/
```

Each page should import the styles required for that page.

Avoid unnecessarily duplicating global component styles inside individual page CSS files.

---

# 18. Images, Icons and Fonts

## Images

Location:

```text
assets/images/
```

Subdirectories:

| Directory | Purpose |
|---|---|
| `backgrounds/` | Background images |
| `banners/` | Promotional and page banners |
| `destinations/` | Destination imagery |
| `illustrations/` | Illustrations |
| `logo/` | Brand and logo assets |
| `profiles/` | Non-sensitive profile imagery |
| `services/` | Service imagery |
| `vehicles/` | Vehicle photographs |

## Icons

Location:

```text
assets/icons/
```

Subdirectories:

- `app/`
- `navigation/`
- `payments/`
- `status/`
- `vehicles/`

## Fonts

Location:

```text
assets/fonts/
```

Use the existing font assets and CSS font declarations where available.

Do not introduce unnecessary external dependencies when an existing local asset already serves the same purpose.

---

# 19. Progressive Web App (PWA)

The PWA files are located at the project root:

```text
manifest.json
service-worker.js
offline.html
```

## Service Worker

The service worker is responsible for:

- Installing the application cache.
- Activating the current worker.
- Removing obsolete application caches.
- Caching suitable static resources.
- Providing an offline fallback.
- Supporting cache cleanup messages.
- Avoiding interception of cross-origin requests.
- Avoiding backend API caching.

### Cache Categories

The current service worker defines:

```javascript
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
```

The intended strategies are:

| Resource | Strategy |
|---|---|
| Public HTML pages | Network first |
| Sensitive pages | Network only |
| Static assets | Stale while revalidate |
| Images | Stale while revalidate |
| Backend API | Not cached |
| Cross-origin requests | Not intercepted |

Sensitive pages include account, booking, checkout, profile, verification, notification and settings-related pages.

### Service Worker Registration

The frontend must register the service worker.

A registration implementation can be placed in the application initialization process:

```javascript
function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    window.addEventListener("load", async () => {
        try {
            await navigator.serviceWorker.register(
                "/service-worker.js",
                { scope: "/" }
            );
        } catch (error) {
            console.error(
                "Service worker registration failed:",
                error
            );
        }
    });
}
```

**Deployment note:** The example above uses the domain root. If the application is hosted under `/SIR-KONG-RIDES/`, the registration URL and scope must be adjusted to the deployed subdirectory.

### PWA Manifest

`manifest.json` must contain valid JSON describing:

- Application name.
- Short name.
- Start URL.
- Display mode.
- Theme color.
- Background color.
- Application icons.

The manifest in the supplied project archive is currently empty and must be completed before relying on PWA installation metadata.

### HTTPS

Service workers require HTTPS in production. Localhost is generally supported for development.

---

# 20. Analytics

File:

```text
assets/js/analytics.js
```

The analytics module is intended to collect basic frontend events.

It supports:

- Page views.
- Custom analytics events.
- Event properties.
- Event batching.
- Network delivery.
- Basic filtering of sensitive property names.

The configured analytics endpoint is:

```text
/api/v1/analytics/events
```

Analytics must not collect passwords, access tokens, refresh tokens, authorization headers, identity documents, payment credentials, or other sensitive customer information.

Analytics must never prevent the main application from functioning when its endpoint is unavailable.

---

# 21. Environment and Configuration

The frontend configuration is maintained in:

```text
assets/js/config.js
```

### Required Production Configuration

Before deployment, configure:

```javascript
const config = {
    APP_NAME: "SIR KONG RIDES",
    APP_URL: "https://sirkongrides.com",

    API_BASE_URL: "https://YOUR-BACKEND-DOMAIN",

    API_PREFIX: "/api/v1",
    API_TIMEOUT: 20000,

    DEBUG: false
};
```

Replace:

```text
https://YOUR-BACKEND-DOMAIN
```

with the actual backend deployment URL.

### Important

Frontend configuration is public.

Never place the following in frontend files:

- Firebase Admin credentials.
- Database administration credentials.
- JWT signing secrets.
- Refresh-token signing secrets.
- Payment gateway secret keys.
- Webhook signing secrets.
- Private storage credentials.
- Backend environment variables.
- Private API keys.

These must remain on the backend.

---

# 22. Backend Integration Requirements

The customer frontend depends on a separately maintained backend.

The backend must provide compatible functionality for the frontend modules.

Expected API areas include:

| API area | Purpose |
|---|---|
| Authentication | Register, login, refresh, logout |
| Customer | Customer account information |
| Profile | Profile updates |
| Preferences | Customer settings |
| Vehicles | Vehicle catalogue |
| Availability | Vehicle availability |
| Bookings | Booking management |
| Checkout | Payment initiation |
| Payments | Payment status |
| Verification | Identity and driving verification |
| Documents | Secure document upload and retrieval |
| Notifications | Customer notifications |
| Messages | Customer conversations |
| Support | Support tickets |
| Wishlist | Saved vehicles |
| Invoices | Invoice information |
| Analytics | Frontend event collection |

These are functional integration areas, not a claim that every endpoint is already implemented in the backend.

The frontend and backend must be tested together before production release.

---

# 23. CORS and Cookie Configuration

When the frontend and backend use different domains, the backend must configure cross-origin requests correctly.

The backend should:

1. Allow the exact frontend origin.
2. Enable credentials when refresh cookies are used.
3. Set appropriate allowed headers.
4. Set appropriate HTTP methods.
5. Configure secure refresh-cookie attributes.
6. Implement appropriate CSRF protection for cookie-based session operations.

For a cross-origin frontend/backend arrangement, the backend must not combine wildcard CORS origins with credentialed requests.

Example conceptual configuration:

```text
Frontend origin:
https://sirkongrides.com

Backend origin:
https://your-backend.up.railway.app

API prefix:
/api/v1
```

The actual deployment origins must be used in production.

---

# 24. Local Development

Because the application uses JavaScript ES Modules, it should be served through an HTTP development server rather than opened directly using a `file://` URL.

### Option 1: VS Code Live Server

1. Open the project folder in Visual Studio Code.
2. Install the Live Server extension.
3. Open `index.html`.
4. Select **Open with Live Server**.
5. Confirm that assets and JavaScript modules load correctly.

### Option 2: Python HTTP Server

From the project root:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

### Option 3: Node.js Static Server

A static server can also be used, provided it serves:

- HTML files.
- CSS files.
- JavaScript modules.
- Images.
- Fonts.
- JSON files.

The server must use correct MIME types for JavaScript modules.

---

# 25. Deployment

The project is designed to be deployed as a static frontend.

### Deployment Checklist

1. Upload the complete project directory.
2. Preserve all folder names and paths.
3. Ensure the HTML files remain accessible.
4. Ensure the `assets/` directory is deployed.
5. Configure the actual backend URL.
6. Configure the backend CORS origin.
7. Confirm HTTPS.
8. Complete `manifest.json`.
9. Register the service worker.
10. Confirm service worker scope.
11. Confirm API connectivity.
12. Test JWT authentication.
13. Test customer redirects.
14. Test all protected pages.
15. Test booking and payment workflows.
16. Test document upload.
17. Test offline behavior.
18. Test mobile layouts.

### Subdirectory Deployment

If the project is deployed at:

```text
https://sirkongrides.com/SIR-KONG-RIDES/
```

the application must consistently use that base path.

Do not mix paths such as:

```text
/login.html
```

and:

```text
/SIR-KONG-RIDES/login.html
```

without deliberately configuring the deployment.

Relative CSS, JavaScript, image and navigation paths must resolve correctly.

---

# 26. Security Requirements

Security is especially important because this frontend handles customer accounts, bookings, payment workflows and identity documents.

### Authentication

- Use backend-managed JWT authentication.
- Never use Firebase Authentication for this project.
- Keep access tokens in memory.
- Keep refresh tokens in secure HttpOnly cookies.
- Never expose JWT signing secrets.
- Clear local authentication state on logout.
- Validate protected resources on the backend.

### Authorization

Hiding a button or page is not authorization.

The backend must verify that the authenticated customer owns the requested:

- Booking.
- Profile.
- Document.
- Payment record.
- Conversation.
- Notification.
- Support ticket.
- Wishlist.

### Input Validation

Validate input in the frontend for usability.

The backend must repeat all important validation because frontend validation can be bypassed.

### Document Security

Identity documents and driving licence files must use private storage and controlled access.

### Payment Security

The frontend must never determine that a payment is successful solely because a customer reached a success page.

Payment status must be confirmed by the backend.

### Service Worker Security

Never cache:

- Authentication responses.
- API responses containing private customer information.
- Access tokens.
- Refresh tokens.
- Checkout responses.
- Payment records.
- Identity documents.
- Verification responses.
- Private account pages.

---

# 27. Testing Checklist

Before production release, test the following.

## General Website

- [ ] Landing page loads.
- [ ] Navigation works.
- [ ] Sidebar works.
- [ ] Mobile navigation works.
- [ ] Footer works.
- [ ] All CSS assets load.
- [ ] All JavaScript modules load.
- [ ] Images display correctly.
- [ ] Responsive layouts work.

## Authentication

- [ ] Registration works.
- [ ] Login works.
- [ ] Invalid credentials display an error.
- [ ] JWT access token is handled in memory.
- [ ] Refresh cookie is accepted.
- [ ] Session refresh works.
- [ ] Logout works.
- [ ] Forgot-password works.
- [ ] Reset-password works.
- [ ] Email verification works.
- [ ] Protected pages reject unauthenticated users.

## Redirects

- [ ] Direct access to Settings redirects to login when unauthenticated.
- [ ] The returnTo parameter is preserved.
- [ ] Login succeeds.
- [ ] Customer returns to the original destination.
- [ ] External redirect URLs are rejected.
- [ ] Invalid return destinations use a safe fallback.
- [ ] The application works under its actual deployment base path.
- [ ] Logout redirects to the correct login page.

## Customer Account

- [ ] Dashboard loads.
- [ ] Profile information loads.
- [ ] Profile updates work.
- [ ] Settings load.
- [ ] Settings save.
- [ ] Session management works.
- [ ] Wishlist works.

## Bookings

- [ ] Fleet loads.
- [ ] Vehicle details load.
- [ ] Search works.
- [ ] Filters work.
- [ ] Availability is checked by the backend.
- [ ] Booking validation works.
- [ ] Booking creation works.
- [ ] Booking history loads.
- [ ] Booking details load.

## Payments

- [ ] Checkout loads.
- [ ] Payment methods load.
- [ ] Payment initiation works.
- [ ] Payment status is verified by the backend.
- [ ] Failed payment handling works.
- [ ] Successful payment handling works.

## Verification

- [ ] Identity verification form works.
- [ ] Driving verification form works where applicable.
- [ ] Upload validation works.
- [ ] Documents are uploaded securely.
- [ ] Verification status loads.

## Communication

- [ ] Notifications load.
- [ ] Unread count works.
- [ ] Mark-as-read works.
- [ ] Messaging loads.
- [ ] Support ticket submission works.

## PWA

- [ ] Manifest is valid.
- [ ] Service worker registers.
- [ ] Offline page loads.
- [ ] Public resources are cached.
- [ ] Sensitive pages are not cached.
- [ ] API requests are not cached.
- [ ] Old caches are cleaned up.

---

# 28. Known Configuration and Verification Items

The following items require attention before production deployment.

| Item | Current project status | Required action |
|---|---|---|
| Backend URL | Placeholder in supplied `config.js` | Set actual backend URL |
| `manifest.json` | Empty in supplied ZIP | Add valid PWA manifest |
| Service worker registration | Must be confirmed in app initialization | Register with correct deployment scope |
| Backend JWT contract | Must match frontend expectations | Test login, refresh and logout |
| CORS | Depends on backend configuration | Allow frontend origin and credentials where needed |
| Return destination | Must use correct application base path | Test root and subdirectory deployment |
| API endpoint availability | Depends on backend | Verify each integration |
| Document storage | Backend-dependent | Confirm private storage |
| Payment verification | Backend-dependent | Confirm webhook and status handling |

**Important:** The existence of a frontend module does not automatically mean that its backend API or complete workflow is already implemented. Every integration must be verified against the actual backend.

---

# 29. Development and Maintenance Rules

When modifying this project, follow these rules.

1. Use plain HTML, CSS and vanilla JavaScript.
2. Do not introduce TypeScript.
3. Do not introduce an unnecessary frontend framework.
4. Preserve the existing project folder structure.
5. Preserve existing HTML page layouts unless a change is specifically required.
6. Do not remove existing functionality when fixing an unrelated issue.
7. Keep JavaScript in external modules.
8. Keep page-specific logic inside the relevant page controller.
9. Keep reusable functionality inside shared modules.
10. Keep API communication inside the API layer.
11. Keep authentication inside the authentication layer.
12. Do not duplicate authentication logic across pages.
13. Do not hardcode customer data.
14. Load customer information from the backend.
15. Do not hardcode vehicle availability.
16. Do not hardcode payment success.
17. Do not store private documents in public directories.
18. Do not expose backend secrets.
19. Maintain responsive layouts.
20. Update this README whenever the architecture, folder structure, endpoints or deployment configuration changes.

### File Modification Principle

When fixing a specific issue, modify only the files necessary to resolve it.

For example, a login redirect issue should not require redesigning the vehicle fleet page, changing unrelated CSS, or removing booking functionality.

Preserve existing functionality and maintain compatibility between HTML, CSS, JavaScript and backend APIs.

---

# 30. Project Ownership and Scope

This repository is the **SIR KONG RIDES customer frontend**.

It is separate from the backend and administration projects.

The customer frontend is responsible for presentation, customer interactions, validation, navigation and communicating with the backend.

The backend is responsible for authentication security, authorization, database access, payment processing, document security, booking integrity and other protected operations.

The frontend must never be treated as a replacement for backend security.

---

# 31. Final Project Architecture

```text
SIR KONG RIDES
      |
      |
      +------------------------------+
      |                              |
      v                              v
 CUSTOMER FRONTEND                BACKEND
      |                              |
      |                              |
      | HTML                         | REST API
      | CSS                          | JWT Authentication
      | Vanilla JavaScript           | Session Management
      | ES Modules                   | Customer Management
      |                              | Vehicle Catalogue
      | Page Controllers             | Vehicle Availability
      | Shared Components            | Booking Management
      | API Client                   | Payment Processing
      | Authentication Client       | Document Management
      | PWA                          | Verification
      |                              | Notifications
      |                              | Messaging
      |                              | Support
      |                              |
      +---------------+--------------+
                      |
                      v
                 DATABASE
                      |
                      v
              SECURE STORAGE
```

**SIR KONG RIDES — Premium Car Rental Experience**

Website: https://sirkongrides.com

End of documentation.
