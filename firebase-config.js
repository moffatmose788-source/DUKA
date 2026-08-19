// firebase-config.js
// ---------------------------------------------------------------
// Wired up to the "duka-ae810" Firebase project.
//
// Still needed in the Firebase console before this works end to end:
// 1) Authentication > Sign-in method > enable Email/Password
// 2) Firestore Database > Create database (Production mode)
// 3) Paste firestore.rules into Firestore Database > Rules > Publish
// ---------------------------------------------------------------

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  increment,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCqSmQvZw3HWs6cZ0vgFJFsFu1vQx4HYxg",
  authDomain: "duka-ae810.firebaseapp.com",
  projectId: "duka-ae810",
  storageBucket: "duka-ae810.firebasestorage.app",
  messagingSenderId: "795200399603",
  appId: "1:795200399603:web:6c1c79037b64423c632f86",
  measurementId: "G-4FGJDBDZP4",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Offline-first: cache reads locally so the app keeps working when the
// connection drops, and syncs automatically once it's back (per the
// "Offline-First Capability" requirement).
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({}) }),
});

export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  increment,
};

// ---------------------------------------------------------------
// Shared helpers used by every page
// ---------------------------------------------------------------

export function genShopId() {
  return "shop_" + Math.random().toString(36).slice(2, 10);
}

// The shopId doubles as the "join code" staff type in on the signup page.
export function formatJoinCode(shopId) {
  return shopId.replace(/^shop_/, "").toUpperCase();
}
export function joinCodeToShopId(code) {
  return "shop_" + code.trim().toLowerCase().replace(/^shop_/, "");
}

export function formatKsh(n) {
  const v = Number(n || 0);
  return "KSh " + v.toLocaleString("en-KE", { maximumFractionDigits: 2 });
}

// Loads the logged-in user's profile (and therefore their shopId).
// Redirects to auth.html if not logged in, and to paywall.html if
// their subscription isn't active. Call this at the top of every
// protected page. `page` is used to skip the paywall check on the
// paywall page itself to avoid a redirect loop.
export function requireShop(callback, { skipPaywallCheck = false } = {}) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "auth.html";
      return;
    }
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists()) {
      window.location.href = "auth.html";
      return;
    }
    const userData = userSnap.data();
    const shopSnap = await getDoc(doc(db, "shops", userData.shopId));
    const shopData = shopSnap.exists() ? shopSnap.data() : null;

    if (!skipPaywallCheck && shopData?.subscriptionStatus !== "active") {
      window.location.href = "paywall.html";
      return;
    }
    callback({ user, userData, shopData, shopId: userData.shopId });
  });
}

export function wireLogout(buttonEl) {
  if (!buttonEl) return;
  buttonEl.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "auth.html";
  });
}
