import { randomId } from "./utils.js";
import { GAS_CONFIG } from "./config.js";

const SESSION_KEY = "gas_session_v1";
const LAST_ACTIVITY_KEY = "gas_last_activity_v1";

export function getSession() {
  const now = Date.now();
  try {
    let sessionId = sessionStorage.getItem(SESSION_KEY);
    const last = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) || 0);
    const isNew = !sessionId || !last || now - last > GAS_CONFIG.sessionTimeoutMs;
    if (isNew) {
      sessionId = randomId("s_");
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    return { sessionId, isNew };
  } catch {
    return { sessionId: randomId("s_"), isNew: true };
  }
}

export function touchSession() {
  try { sessionStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now())); } catch {}
}
