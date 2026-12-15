
/* =========================================================
   SIR KONG RIDES
   File: service-worker.js
   Purpose: PWA service worker and offline support
   ========================================================= */

"use strict";

const CACHE_VERSION = "sirkong-rides-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

const OFFLINE_PAGE = "/offline.html";

const APP_SHELL = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.json"
];

const MAX_PAGE_CACHE_ITEMS = 40;
const MAX_IMAGE_CACHE_ITEMS = 60;

/* ---------------------------------------------------------
   INSTALL
--------------------------------------------------------- */

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);

      await Promise.allSettled(
        APP_SHELL.map(url =>
          cache.add(new Request(url, { cache: "reload" }))
        )
      );

      await self.skipWaiting();
    })()
  );
});

/* ---------------------------------------------------------
   ACTIVATE
--------------------------------------------------------- */

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter(name =>
            name.startsWith("sirkong-rides-") &&
            ![
              STATIC_CACHE,
              PAGE_CACHE,
              IMAGE_CACHE
            ].includes(name)
          )
          .map(name => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

/* ---------------------------------------------------------
   HELPERS
--------------------------------------------------------- */

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

function isApiRequest(url) {
  return url.pathname.startsWith("/api/");
}

function isSensitivePath(url) {
  const path = url.pathname.toLowerCase();

  return [
    "/login",
    "/register",
    "/checkout",
    "/payment",
    "/profile",
    "/verification",
    "/dashboard",
    "/bookings",
    "/messages",
    "/notifications",
    "/settings",
    "/support"
  ].some(segment => path.includes(segment));
}

function isHtmlRequest(request) {
  return (
    request.mode === "navigate" ||
    request.headers.get("accept")?.includes("text/html")
  );
}

function isImageRequest(request) {
  return request.destination === "image";
}

function isStaticAsset(request) {
  return [
    "style",
    "script",
    "font"
  ].includes(request.destination);
}

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  if (keys.length <= maxItems) return;

  const excess = keys.length - maxItems;

  await Promise.all(
    keys.slice(0, excess).map(key => cache.delete(key))
  );
}

async function cacheResponse(cacheName, request, response, maxItems) {
  if (!response || !response.ok) return;

  if (
    response.type === "opaque" ||
    response.headers.get("cache-control")?.includes("no-store")
  ) {
    return;
  }

  const cache = await caches.open(cacheName);
  await cache.put(request, response.clone());

  if (maxItems) {
    await trimCache(cacheName, maxItems);
  }
}

/* ---------------------------------------------------------
   NETWORK FIRST
   Used for HTML navigation.
--------------------------------------------------------- */

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);

  try {
    const response = await fetch(request);

    if (response.ok && !isSensitivePath(new URL(request.url))) {
      await cacheResponse(
        PAGE_CACHE,
        request,
        response,
        MAX_PAGE_CACHE_ITEMS
      );
    }

    return response;
  } catch {
    const cached = await cache.match(request);

    if (cached) return cached;

    const offlineCache = await caches.open(STATIC_CACHE);
    const offlinePage = await offlineCache.match(OFFLINE_PAGE);

    if (offlinePage) return offlinePage;

    return new Response(
      "You are offline. Please reconnect and try again.",
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      }
    );
  }
}

/* ---------------------------------------------------------
   STALE WHILE REVALIDATE
   Used for static assets and images.
--------------------------------------------------------- */

async function staleWhileRevalidate(
  request,
  cacheName,
  maxItems
) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkRequest = fetch(request)
    .then(async response => {
      await cacheResponse(
        cacheName,
        request,
        response,
        maxItems
      );

      return response;
    })
    .catch(() => null);

  if (cached) {
    void networkRequest;
    return cached;
  }

  const response = await networkRequest;

  if (response) return response;

  return new Response("", { status: 504 });
}

/* ---------------------------------------------------------
   FETCH
--------------------------------------------------------- */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept requests to other origins.
  if (!isSameOrigin(url)) return;

  // Never cache backend API requests or authentication traffic.
  if (isApiRequest(url)) return;

  if (isHtmlRequest(request)) {
    // Do not cache authenticated or sensitive pages.
    if (isSensitivePath(url)) {
      event.respondWith(
        fetch(request).catch(() =>
          new Response(
            "This page requires an internet connection.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          )
        )
      );

      return;
    }

    event.respondWith(networkFirst(request));
    return;
  }

  if (isImageRequest(request)) {
    event.respondWith(
      staleWhileRevalidate(
        request,
        IMAGE_CACHE,
        MAX_IMAGE_CACHE_ITEMS
      )
    );

    return;
  }

  if (isStaticAsset(request)) {
    event.respondWith(
      staleWhileRevalidate(
        request,
        STATIC_CACHE,
        null
      )
    );
  }
});

/* ---------------------------------------------------------
   MESSAGE HANDLING
--------------------------------------------------------- */

self.addEventListener("message", event => {
  const message = event.data;

  if (!message || typeof message !== "object") return;

  if (message.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }

  if (message.type === "CLEAR_APP_CACHE") {
    event.waitUntil(
      caches.keys().then(names =>
        Promise.all(
          names
            .filter(name => name.startsWith("sirkong-rides-"))
            .map(name => caches.delete(name))
        )
      )
    );
  }
});
