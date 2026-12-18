
/* =========================================================
   SIR KONG RIDES
   File: assets/js/api.js
   Purpose: Centralized backend API client
   ========================================================= */

import config, { getApiUrl } from "./config.js";

const ACCESS_TOKEN_KEY = "skr_access_token";

function readStoredAccessToken() {
  // Keep the short-lived access token across same-origin page changes,
  // browser tabs and app restarts. The refresh token remains HttpOnly.
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY) ||
      window.sessionStorage.getItem(ACCESS_TOKEN_KEY) || null;
  } catch {
    try {
      return window.sessionStorage.getItem(ACCESS_TOKEN_KEY) || null;
    } catch {
      return null;
    }
  }
}

let accessToken = readStoredAccessToken();
let refreshPromise = null;

export class ApiError extends Error {
  constructor(message, status = 0, code = "API_ERROR", details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setAccessToken(token) {
  accessToken = typeof token === "string" && token.trim()
    ? token.trim()
    : null;

  try {
    if (accessToken) {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  } catch {
    // Fall back to tab storage if persistent storage is unavailable.
    try {
      if (accessToken) window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      else window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    } catch {
      // Keep the in-memory token available if browser storage is unavailable.
    }
  }
}

export function getAccessToken() {
  return accessToken;
}

export function clearAccessToken() {
  accessToken = null;

  try { window.localStorage.removeItem(ACCESS_TOKEN_KEY); } catch {}
  try { window.sessionStorage.removeItem(ACCESS_TOKEN_KEY); } catch {}

}

function getCookie(name) {
  if (!name || typeof document === "undefined") return null;

  const prefix = `${encodeURIComponent(name)}=`;
  const item = document.cookie
    .split(";")
    .map(value => value.trim())
    .find(value => value.startsWith(prefix));

  if (!item) return null;

  return decodeURIComponent(item.slice(prefix.length));
}

function buildHeaders(options = {}) {
  const headers = new Headers(options.headers || {});

  if (
    options.body !== undefined &&
    !(typeof FormData !== "undefined" && options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken && options.auth !== false) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const csrfCookie = config.AUTH.CSRF_COOKIE_NAME;
  const csrfHeader = config.AUTH.CSRF_HEADER_NAME;

  if (
    csrfCookie &&
    csrfHeader &&
    !["GET", "HEAD", "OPTIONS"].includes(
      String(options.method || "GET").toUpperCase()
    )
  ) {
    const csrfValue = getCookie(csrfCookie);
    if (csrfValue) headers.set(csrfHeader, csrfValue);
  }

  return headers;
}

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  const text = await response.text().catch(() => "");
  return text ? { message: text } : null;
}

function extractError(payload, response) {
  const error = payload?.error;

  const message =
    error?.message ||
    payload?.message ||
    response.statusText ||
    "The request could not be completed.";

  return new ApiError(
    message,
    response.status,
    error?.code || payload?.code || "API_ERROR",
    error?.details || payload?.details || null
  );
}

function extractData(payload) {
  if (payload && Object.prototype.hasOwnProperty.call(payload, "data")) {
    return payload.data;
  }

  return payload;
}

async function rawRequest(path, options = {}) {
  const controller = new AbortController();
  const timeout = Number(options.timeout || config.API_TIMEOUT);
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const requestOptions = {
    method: options.method || "GET",
    headers: buildHeaders(options),
    credentials: "include",
    signal: options.signal || controller.signal
  };

  if (options.body !== undefined) {
    requestOptions.body =
      typeof FormData !== "undefined" && options.body instanceof FormData
        ? options.body
        : JSON.stringify(options.body);
  }

  try {
    const response = await fetch(getApiUrl(path), requestOptions);
    const payload = await parseResponse(response);

    return { response, payload };
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 408, "TIMEOUT");
    }

    throw new ApiError(
      error.message || "Unable to reach the server.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const { response, payload } = await rawRequest(
      config.AUTH.REFRESH_PATH,
      {
        method: "POST",
        auth: false,
        body: {}
      }
    );

    if (!response.ok) {
      clearAccessToken();
      return false;
    }

    const data = extractData(payload);
    const token = data?.accessToken || data?.access_token || data?.token;

    if (!token) {
      clearAccessToken();
      return false;
    }

    setAccessToken(token);
    return true;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function request(path, options = {}) {
  const method = String(options.method || "GET").toUpperCase();

  let result = await rawRequest(path, { ...options, method });

  if (
    result.response.status === 401 &&
    options.auth !== false &&
    options.retryAuth !== false &&
    path !== config.AUTH.REFRESH_PATH &&
    path !== config.AUTH.LOGIN_PATH
  ) {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
      result = await rawRequest(path, { ...options, method });
    } else {
      clearAccessToken();
    }
  }

  if (!result.response.ok) {
    throw extractError(result.payload, result.response);
  }

  if (result.payload?.success === false) {
    throw new ApiError(
      result.payload?.error?.message || "The request was not successful.",
      result.response.status,
      result.payload?.error?.code || "REQUEST_FAILED",
      result.payload?.error?.details || null
    );
  }

  return extractData(result.payload);
}

export const api = {
  get(path, options = {}) {
    return request(path, { ...options, method: "GET" });
  },

  post(path, body = {}, options = {}) {
    return request(path, { ...options, method: "POST", body });
  },

  put(path, body = {}, options = {}) {
    return request(path, { ...options, method: "PUT", body });
  },

  patch(path, body = {}, options = {}) {
    return request(path, { ...options, method: "PATCH", body });
  },

  delete(path, options = {}) {
    return request(path, { ...options, method: "DELETE" });
  },

  upload(path, formData, options = {}) {
    return request(path, {
      ...options,
      method: "POST",
      body: formData
    });
  },

  refresh: refreshAccessToken
};

export default api;
