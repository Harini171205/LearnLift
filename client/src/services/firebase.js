import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const REQUIRED_KEYS = [
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId"
];

const looksUnset = (value) => {
  if (typeof value !== "string") return true;
  const normalized = value.trim().toLowerCase();
  return !normalized || normalized.startsWith("your_") || normalized === "undefined";
};

const missingKeys = REQUIRED_KEYS.filter((key) => looksUnset(firebaseConfig[key]));

export const firebaseSetupError =
  missingKeys.length > 0
    ? `Firebase is not configured. Missing/invalid keys: ${missingKeys.join(", ")}. Add VITE_FIREBASE_* values in client/.env and restart Vite.`
    : null;

let runtimeFirebaseError = null;
let app = null;
let auth = null;
let googleProvider = null;

if (!firebaseSetupError) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
  } catch (error) {
    runtimeFirebaseError =
      "Firebase initialization failed. Check VITE_FIREBASE_API_KEY and other VITE_FIREBASE_* values, then restart Vite.";
    console.error(runtimeFirebaseError, error);
  }
} else {
  console.error(firebaseSetupError);
}

export const firebaseErrorMessage = firebaseSetupError || runtimeFirebaseError;

export { auth, googleProvider };
