# GLOBAL ANALYSIS SYSTEM (GAS) — Tracking Engine

This package is the website-side tracking engine only. It does not contain the GAS dashboard or a server.

## Installation

1. Upload the `GAS` folder to the root of your website, preserving its folder structure.
2. Add this once to every page you want tracked, preferably before `</body>`:

   ```html
   <script type="module" src="/GAS/js/app.js"></script>
   ```

   If the folder is lowercase `gas`, use `/gas/js/app.js`. Paths are case-sensitive on most hosting providers.
3. Ensure Firebase Authentication has **Anonymous** sign-in enabled.
4. Ensure Realtime Database exists in the Firebase project and its URL in `js/config.js` matches the URL shown in Firebase Console.
5. Publish the included `database.rules.json` rules in Firebase Console → Realtime Database → Rules.

## Firebase database URL

The supplied Firebase configuration did not include `databaseURL`. This package uses the conventional default URL:

`https://gasystem-b9339-default-rtdb.firebaseio.com`

Firebase projects can use a different regional URL. Check Realtime Database → Data in Firebase Console. If its URL differs, replace the `databaseURL` value in `js/config.js` with the exact URL shown there. This is the only environment-specific value not present in the configuration you supplied.

## What is collected

- Page views and page navigation (including History API navigation).
- Clicks on links and buttons, with safe element metadata (not input values).
- Session start, activity heartbeat and session end/page-hide events.
- Browser, operating system, device class, screen dimensions and language.
- Referrer host and UTM campaign parameters.
- Approximate country/region/city when the optional IP geolocation provider responds.
- Page load timing and Core Web Vitals where supported.
- JavaScript errors and unhandled promise rejections.
- Scroll milestones (25%, 50%, 75%, 100%).

No passwords, form values, text typed into fields, or full query strings are collected. Query strings are omitted from stored page URLs by default to reduce accidental collection of personal data.

## Data model

Events are append-only under:

`sites/{siteId}/events/{pushId}`

Each event has a common envelope (`eventId`, `siteId`, `visitorId`, `sessionId`, `type`, `timestamp`, `page`, `context`) and event-specific `data`.

The tracker writes raw events only. It does not attempt insecure client-side aggregation into trusted totals. The dashboard should aggregate these records, with admin-only read access.

## Security notes

- Firebase web configuration (including the API key) is intended to be present in browser code. It is not an authorization boundary.
- Anonymous Authentication identifies a browser session to Firebase; it does not prove a visitor is trustworthy.
- The included rules deny all reads and permit authenticated, append-only event creation. They limit event payload size and basic field types, but browser-submitted analytics can still be spoofed.
- Do not add public read access to analytics data. For a production dashboard, use Firebase Authentication and admin custom claims or a trusted server-side process for privileged reads.
- Firebase App Check is recommended. Configure it in Firebase Console and enforce it for Realtime Database when your chosen web setup supports it.
- Respect applicable privacy laws and provide notice/consent where required. Geolocation is approximate and depends on a third-party provider.

## Optional geolocation

`js/config.js` enables the `ipapi.co` JSON endpoint. This sends the visitor's IP address to that provider to estimate location. Set `GAS_CONFIG.geolocation.enabled` to `false` if you do not want this. The tracker stores only the returned approximate location fields, not the IP address.

## Debugging

Set `GAS_CONFIG.debug` to `true` in `js/config.js` to see initialization and write errors in the browser console.
