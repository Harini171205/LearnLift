import axios from "axios";

const AUTH_STORAGE_KEY = "learnlift-auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" }
});

// Attach JWT from localStorage on every request
api.interceptors.request.use((config) => {
  try {
    const session = JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) || "null");
    if (session?.token) {
      config.headers.Authorization = `Bearer ${session.token}`;
    }
  } catch (_) {
    // ignore parse error
  }
  return config;
});

// Normalise error messages
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const data = error.response?.data;
    const details = Array.isArray(data?.errors)
      ? data.errors.map((e) => e.message).join(", ")
      : "";
    throw new Error(details || data?.message || error.message || "API request failed");
  }
);

export default api;
