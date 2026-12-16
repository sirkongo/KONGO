
/* =========================================================
   SIR KONG RIDES
   File: assets/js/auth.js
   Purpose: Backend-managed JWT authentication
   ========================================================= */

import config from "./config.js";
import api, {
  setAccessToken,
  clearAccessToken,
  getAccessToken
} from "./api.js";

let currentUser = null;
let initializationPromise = null;

function normalizeUser(data) {
  if (!data) return null;

  return data.user || data.customer || data.account || data;
}

function extractToken(data) {
  return (
    data?.accessToken ||
    data?.access_token ||
    data?.token ||
    null
  );
}

export const auth = {
  get user() {
    return currentUser;
  },

  get isAuthenticated() {
    return Boolean(currentUser && getAccessToken());
  },

  async initialize({ refreshIfMissing = true } = {}) {
    if (initializationPromise) return initializationPromise;

    initializationPromise = (async () => {
      try {
        // Reuse the access token restored by api.js before attempting a refresh.
        if (!getAccessToken()) {
          if (!refreshIfMissing) {
            currentUser = null;
            return null;
          }

          const refreshed = await api.refresh();
          if (!refreshed) {
            currentUser = null;
            return null;
          }
        }

        const data = await api.get(config.AUTH.ME_PATH);
        currentUser = normalizeUser(data);
        return currentUser;
      } catch (error) {
        // A network error or temporary server failure does not prove that the
        // saved access token is invalid. Keep it so the next page load can
        // verify the session again. Clear it only after an authorization
        // rejection from the backend.
        if (error?.status === 401 || error?.status === 403) {
          clearAccessToken();
        }

        currentUser = null;
        return null;
      }
    })();

    try {
      return await initializationPromise;
    } finally {
      initializationPromise = null;
    }
  },

  async login({ email, password, rememberMe = false }) {
    const data = await api.post(
      config.AUTH.LOGIN_PATH,
      { email, password },
      { auth: false, retryAuth: false }
    );

    const token = extractToken(data);

    if (!token) {
      throw new Error("The server did not return an access token.");
    }

    setAccessToken(token);
    currentUser = normalizeUser(data);

    // Confirm the session against the backend.
    if (!currentUser || !(currentUser.uid || currentUser.id)) {
      const profile = await api.get(config.AUTH.ME_PATH);
      currentUser = normalizeUser(profile);
    }

    return currentUser;
  },

  async register(details) {
    const data = await api.post(
      config.AUTH.REGISTER_PATH,
      details,
      { auth: false, retryAuth: false }
    );

    // Registration creates the account but does not create an authenticated
    // session. The customer signs in through the normal login endpoint.
    clearAccessToken();
    currentUser = null;
    return data;
  },

  async logout({ redirectTo = config.ROUTES.LOGIN } = {}) {
    try {
      await api.post(
        config.AUTH.LOGOUT_PATH,
        {},
        { retryAuth: false }
      );
    } finally {
      clearAccessToken();
      currentUser = null;
    }

    if (redirectTo) {
      window.location.assign(redirectTo);
    }
  },

  async logoutAll() {
    try {
      await api.post(config.AUTH.LOGOUT_ALL_PATH, {});
    } finally {
      clearAccessToken();
      currentUser = null;
    }

    window.location.assign(config.ROUTES.LOGIN);
  },

  async forgotPassword(email) {
    return api.post(
      config.AUTH.FORGOT_PASSWORD_PATH,
      { email },
      { auth: false, retryAuth: false }
    );
  },

  async resetPassword({ token, newPassword, confirmPassword }) {
    return api.post(
      config.AUTH.RESET_PASSWORD_PATH,
      { token, password: newPassword },
      { auth: false, retryAuth: false }
    );
  },

  async getSessions() {
    return api.get(config.AUTH.SESSIONS_PATH);
  },

  async revokeSession(sessionId) {
    if (!sessionId) throw new Error("A session ID is required.");

    return api.delete(
      `${config.AUTH.SESSIONS_PATH}/${encodeURIComponent(sessionId)}`
    );
  },

  updateUser(user) {
    currentUser = user ? { ...user } : null;
    return currentUser;
  },

  clear() {
    clearAccessToken();
    currentUser = null;
  }
};

export default auth;
