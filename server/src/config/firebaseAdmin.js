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

  if (process.env.FIREBASE_PROJECT_ID) {
    // Verifying ID tokens can use public Google certs with project ID in local development.
    return initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID
    });
  }

  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error(
      "Firebase Admin credentials are missing. Set FIREBASE_SERVICE_ACCOUNT_JSON, FIREBASE_PROJECT_ID, or GOOGLE_APPLICATION_CREDENTIALS."
    );
  }

  // Uses Application Default Credentials when GOOGLE_APPLICATION_CREDENTIALS is set.
  return initializeApp();
};

const hasExplicitAdminCredentials = () =>
  Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS);

const isCredentialResolutionError = (error) => {
  const text = `${error?.message || ""} ${error?.stack || ""}`.toLowerCase();
  return (
    text.includes("metadata.google.internal") ||
    text.includes("could not load the default credentials") ||
    text.includes("getaddrinfo enotfound") ||
    text.includes("invalid_grant") ||
    text.includes("failed to determine service account")
  );
};

export const verifyFirebaseIdToken = async (idToken) => {
  const firebaseAuth = getAuth(getFirebaseAdminApp());

  // Revocation check needs privileged credentials. In local/dev setups with only
  // project ID configured, fall back to signature/claims verification.
  if (!hasExplicitAdminCredentials()) {
    return firebaseAuth.verifyIdToken(idToken, false);
  }

  try {
    return await firebaseAuth.verifyIdToken(idToken, true);
  } catch (error) {
    if (isCredentialResolutionError(error)) {
      console.warn(
        "Firebase Admin credentials unavailable for revoked-token check. Falling back to verifyIdToken without revocation check."
      );
      return firebaseAuth.verifyIdToken(idToken, false);
    }

    throw error;
  }
};
