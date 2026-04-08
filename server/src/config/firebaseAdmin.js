import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const parseServiceAccount = () => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (error) {
    // Supports base64 encoded JSON for safer env storage in some deployments.
    const decoded = Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(decoded);
  }
};

const getFirebaseAdminApp = () => {
  if (getApps().length) {
    return getApp();
  }

  const serviceAccount = parseServiceAccount();

  if (serviceAccount) {
    return initializeApp({
      credential: cert(serviceAccount)
    });
  }

  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error(
      "Firebase Admin credentials are missing. Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS."
    );
  }

  // Uses Application Default Credentials when GOOGLE_APPLICATION_CREDENTIALS is set.
  return initializeApp();
};

export const verifyFirebaseIdToken = async (idToken) => {
  const firebaseAuth = getAuth(getFirebaseAdminApp());
  return firebaseAuth.verifyIdToken(idToken, true);
};
