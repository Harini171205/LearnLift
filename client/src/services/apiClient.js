const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const AUTH_STORAGE_KEY = "learnlift-auth";

const buildHeaders = async (authMeta = {}) => {
  const session = JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) || "null");
  const jwtToken = session?.token || "";

  return {
    "Content-Type": "application/json",
    "x-user-role": authMeta.role || "",
    Authorization: jwtToken ? `Bearer ${jwtToken}` : ""
  };
};

export const apiRequest = async (path, method = "GET", body, authMeta = {}) => {
  const headers = await buildHeaders(authMeta);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let data;
  try {
    data = await response.json();
  } catch (error) {
    data = { message: "Invalid server response" };
  }

  if (!response.ok) {
    const details = Array.isArray(data?.errors) ? data.errors.map((item) => item.message).join(", ") : "";
    throw new Error(details || data.message || "API request failed");
  }

  return data;
};
