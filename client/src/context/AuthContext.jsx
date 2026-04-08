import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, firebaseErrorMessage, googleProvider } from "../services/firebase";
import { ALLOWED_EMAIL_RULES } from "../utils/roles";

const AuthContext = createContext(null);
const AUTH_STORAGE_KEY = "learnlift-auth";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) {
      setIsAuthReady(true);
      return;
    }

    try {
      const session = JSON.parse(stored);
      setUser(session.user || null);
    } catch (error) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsAuthReady(true);
    }
  }, []);

  const loginWithGoogle = async (role) => {
    if (!auth || !googleProvider) {
      throw new Error(firebaseErrorMessage || "Firebase is not configured.");
    }

    const result = await signInWithPopup(auth, googleProvider);
    const email = (result.user.email || "").toLowerCase();

    const isAllowed = ALLOWED_EMAIL_RULES[role]?.(email);
    if (!isAllowed) {
      await signOut(auth);
      throw new Error("This email is not permitted for the selected role.");
    }

    const firebaseToken = await result.user.getIdToken();
    const response = await fetch(`${API_BASE_URL}/auth/session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${firebaseToken}`
      },
      body: JSON.stringify({ role, loginProvider: "google" })
    });

    const session = await response.json();
    if (!response.ok) {
      await signOut(auth);
      throw new Error(session.message || "Failed to create session");
    }

    const authUser = {
      id: session.data.user.id,
      name: session.data.user.name,
      email: session.data.user.email,
      role: session.data.user.role
    };

    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token: session.data.token, user: authUser })
    );
    setUser(authUser);
    return authUser;
  };

  const logout = async () => {
    if (!auth) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      setUser(null);
      return;
    }

    await signOut(auth);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthReady,
      isAuthenticated: Boolean(user),
      loginWithGoogle,
      logout
    }),
    [isAuthReady, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
