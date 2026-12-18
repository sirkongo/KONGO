import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase, ref, push, set } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { firebaseConfig, GAS_CONFIG } from "./config.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const database = getDatabase(app);
export const auth = getAuth(app);

let authPromise;

export function ensureAnonymousAuth() {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  if (!authPromise) {
    authPromise = new Promise((resolve, reject) => {
      const unsubscribe = onAuthStateChanged(auth, user => {
        if (user) {
          unsubscribe();
          resolve(user);
        }
      }, error => {
        unsubscribe();
        authPromise = null;
        reject(error);
      });
      signInAnonymously(auth).catch(error => {
        unsubscribe();
        authPromise = null;
        reject(error);
      });
    });
  }
  return authPromise;
}

export async function writeEvent(event) {
  await ensureAnonymousAuth();
  const eventsRef = ref(database, `sites/${GAS_CONFIG.siteId}/events`);
  const eventRef = push(eventsRef);
  await set(eventRef, { ...event, eventId: eventRef.key });
  return eventRef.key;
}
